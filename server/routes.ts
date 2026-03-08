import type { Express, Request } from "express";
import { createServer, type Server } from "node:http";
import Stripe from "stripe";

const BOOKINGS_TABLE = "app_bookings";
const STRIPE_CURRENCY = (process.env.STRIPE_CURRENCY ?? "mad").toLowerCase();
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

type PaymentPatch = {
  payment_method?: "cash" | "card";
  payment_status: "pending" | "paid" | "failed";
  payment_paid_at?: string | null;
  payment_card_brand?: string | null;
  payment_card_last4?: string | null;
};

type BookingSnapshot = {
  id: string;
  total_price: number;
  service_name: string;
  barber_name: string;
  client_id: string;
  barber_id: string;
  payment_status?: "pending" | "paid" | "failed" | null;
};

function getSupabaseRestBaseUrl() {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;
  return `${supabaseUrl.replace(/\/$/, "")}/rest/v1`;
}

function getSupabaseAuthHeaders() {
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
    null;
  if (!key) return null;

  const headers: Record<string, string> = {
    apikey: key,
  };

  if (key.includes(".")) {
    headers.Authorization = `Bearer ${key}`;
  }

  return headers;
}

async function updateBookingPaymentState(
  bookingId: string,
  patch: PaymentPatch
) {
  const restBaseUrl = getSupabaseRestBaseUrl();
  const authHeaders = getSupabaseAuthHeaders();
  if (!restBaseUrl || !authHeaders) return false;

  const url =
    `${restBaseUrl}/${BOOKINGS_TABLE}` +
    `?id=eq.${encodeURIComponent(bookingId)}`;

  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(patch),
  });

  return response.ok;
}

async function fetchBookingSnapshot(bookingId: string): Promise<BookingSnapshot | null> {
  const restBaseUrl = getSupabaseRestBaseUrl();
  const authHeaders = getSupabaseAuthHeaders();
  if (!restBaseUrl || !authHeaders) return null;

  const url =
    `${restBaseUrl}/${BOOKINGS_TABLE}` +
    `?select=id,total_price,service_name,barber_name,client_id,barber_id,payment_status` +
    `&id=eq.${encodeURIComponent(bookingId)}` +
    `&limit=1`;

  const response = await fetch(url, {
    method: "GET",
    headers: authHeaders,
  });

  if (!response.ok) return null;
  const rows = (await response.json()) as BookingSnapshot[];
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows[0];
}

function resolveCheckoutUrl(req: Request, kind: "success" | "cancel", bookingId: string) {
  const envUrl =
    kind === "success"
      ? process.env.STRIPE_CHECKOUT_SUCCESS_URL
      : process.env.STRIPE_CHECKOUT_CANCEL_URL;

  if (envUrl) {
    return envUrl
      .replace(/\{BOOKING_ID\}/g, encodeURIComponent(bookingId))
      .replace(/\{CHECKOUT_SESSION_ID\}/g, "{CHECKOUT_SESSION_ID}");
  }

  const origin = req.header("origin");
  if (!origin || (!origin.startsWith("http://") && !origin.startsWith("https://"))) {
    return null;
  }

  if (kind === "success") {
    return `${origin}/?payment=success&bookingId=${encodeURIComponent(bookingId)}&session_id={CHECKOUT_SESSION_ID}`;
  }

  return `${origin}/?payment=cancel&bookingId=${encodeURIComponent(bookingId)}`;
}

async function extractCardDetailsFromSession(session: Stripe.Checkout.Session) {
  if (!stripe) return { brand: null, last4: null };

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : null;

  if (!paymentIntentId) return { brand: null, last4: null };

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ["payment_method"],
    });

    if (
      !paymentIntent.payment_method ||
      typeof paymentIntent.payment_method === "string" ||
      paymentIntent.payment_method.type !== "card"
    ) {
      return { brand: null, last4: null };
    }

    return {
      brand: paymentIntent.payment_method.card?.brand ?? null,
      last4: paymentIntent.payment_method.card?.last4 ?? null,
    };
  } catch {
    return { brand: null, last4: null };
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // put application routes here
  // prefix all routes with /api
  app.post("/api/payments/checkout-session", async (req, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Stripe is not configured." });
    }

    const bookingId =
      typeof req.body?.bookingId === "string" ? req.body.bookingId.trim() : "";
    const serviceName =
      typeof req.body?.serviceName === "string" ? req.body.serviceName.trim() : "";
    const barberName =
      typeof req.body?.barberName === "string" ? req.body.barberName.trim() : "";
    const clientId =
      typeof req.body?.clientId === "string" ? req.body.clientId.trim() : "";
    const barberId =
      typeof req.body?.barberId === "string" ? req.body.barberId.trim() : "";
    const customerEmail =
      typeof req.body?.customerEmail === "string" ? req.body.customerEmail.trim() : undefined;

    if (!bookingId || !serviceName || !barberName || !clientId || !barberId) {
      return res.status(400).json({ message: "Missing checkout parameters." });
    }

    const bookingSnapshot = await fetchBookingSnapshot(bookingId);
    if (!bookingSnapshot) {
      return res.status(404).json({ message: "Booking not found." });
    }

    if (bookingSnapshot.client_id !== clientId || bookingSnapshot.barber_id !== barberId) {
      return res.status(403).json({ message: "Booking ownership mismatch." });
    }

    if (bookingSnapshot.payment_status === "paid") {
      return res.status(409).json({ message: "Booking is already paid." });
    }

    const successUrl = resolveCheckoutUrl(req, "success", bookingId);
    const cancelUrl = resolveCheckoutUrl(req, "cancel", bookingId);

    if (!successUrl || !cancelUrl) {
      return res.status(500).json({
        message:
          "Checkout return URLs are not configured. Set STRIPE_CHECKOUT_SUCCESS_URL and STRIPE_CHECKOUT_CANCEL_URL.",
      });
    }

    const safeAmountMAD = Number(bookingSnapshot.total_price);
    if (!Number.isFinite(safeAmountMAD) || safeAmountMAD <= 0) {
      return res.status(400).json({ message: "Invalid booking amount in database." });
    }
    const unitAmount = Math.max(1, Math.round(safeAmountMAD * 100));
    const safeServiceName = bookingSnapshot.service_name || serviceName;
    const safeBarberName = bookingSnapshot.barber_name || barberName;

    try {
      await updateBookingPaymentState(bookingId, {
        payment_method: "card",
        payment_status: "pending",
        payment_paid_at: null,
      });

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        locale: "auto",
        customer_email: customerEmail,
        success_url: successUrl,
        cancel_url: cancelUrl,
        payment_method_types: ["card"],
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: STRIPE_CURRENCY,
              unit_amount: unitAmount,
              product_data: {
                name: safeServiceName,
                description: `Barber: ${safeBarberName}`,
              },
            },
          },
        ],
        metadata: {
          bookingId,
          clientId,
          barberId,
        },
      });

      if (!session.url) {
        return res.status(500).json({ message: "Could not create checkout URL." });
      }

      return res.status(200).json({
        checkoutUrl: session.url,
        sessionId: session.id,
      });
    } catch (error) {
      console.error("Stripe checkout session error:", error);
      return res.status(500).json({ message: "Failed to create secure checkout session." });
    }
  });

  app.post("/api/payments/stripe/webhook", async (req, res) => {
    if (!stripe || !stripeWebhookSecret) {
      return res.status(503).json({ message: "Stripe webhook is not configured." });
    }

    const signature = req.header("stripe-signature");
    if (!signature || !Buffer.isBuffer(req.rawBody)) {
      return res.status(400).json({ message: "Missing webhook signature." });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        stripeWebhookSecret
      );
    } catch (error) {
      console.error("Stripe webhook signature error:", error);
      return res.status(400).send("Invalid Stripe signature.");
    }

    try {
      switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded": {
          const session = event.data.object as Stripe.Checkout.Session;
          const bookingId = session.metadata?.bookingId;
          if (!bookingId) break;

          const { brand, last4 } = await extractCardDetailsFromSession(session);

          await updateBookingPaymentState(bookingId, {
            payment_method: "card",
            payment_status: "paid",
            payment_paid_at: new Date().toISOString(),
            payment_card_brand: brand,
            payment_card_last4: last4,
          });
          break;
        }

        case "checkout.session.expired":
        case "checkout.session.async_payment_failed": {
          const session = event.data.object as Stripe.Checkout.Session;
          const bookingId = session.metadata?.bookingId;
          if (!bookingId) break;

          await updateBookingPaymentState(bookingId, {
            payment_method: "card",
            payment_status: "failed",
            payment_paid_at: null,
          });
          break;
        }

        default:
          break;
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      console.error("Stripe webhook processing error:", error);
      return res.status(500).json({ message: "Webhook processing failed." });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
