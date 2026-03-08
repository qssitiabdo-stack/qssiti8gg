import {
  AppNotification,
  Booking,
  BookingPaymentMethod,
  BookingPaymentStatus,
  BookingStatus,
  Review,
  Service,
  UserProfile,
} from "@/src/types";
import {
  getSupabaseAuthHeaders,
  getSupabaseRestUrl,
  hasSupabaseConfig,
} from "@/src/lib/supabase";

const USERS_TABLE = "app_users";
const BOOKINGS_TABLE = "app_bookings";
const NOTIFICATIONS_TABLE = "app_notifications";
const FAVORITES_TABLE = "app_favorites";
const REVIEWS_TABLE = "app_reviews";
const SERVICES_TABLE = "app_services";

export const REMOTE_USERS_TABLE = USERS_TABLE;
export const REMOTE_BOOKINGS_TABLE = BOOKINGS_TABLE;
export const REMOTE_NOTIFICATIONS_TABLE = NOTIFICATIONS_TABLE;
export const REMOTE_REVIEWS_TABLE = REVIEWS_TABLE;
export const REMOTE_SERVICES_TABLE = SERVICES_TABLE;

type DBUserRow = {
  id: string;
  name: string;
  email: string;
  password?: string | null;
  phone?: string | null;
  avatar?: string | null;
  role: "client" | "barber";
  is_online?: boolean | null;
  city?: string | null;
  district?: string | null;
  bio?: string | null;
  location_latitude?: number | null;
  location_longitude?: number | null;
  location_accuracy?: number | null;
  location_captured_at?: string | null;
  location_permission_status?: "granted" | "denied" | "undetermined" | null;
  notifications_enabled?: boolean | null;
  notify_booking_updates?: boolean | null;
  notify_reminders?: boolean | null;
  notify_messages?: boolean | null;
  notify_promotions?: boolean | null;
  years_experience?: number | null;
  rating_avg?: number | null;
  review_count?: number | null;
  created_at: string;
};

type DBBookingRow = {
  id: string;
  client_id: string;
  barber_id: string;
  service_id: string;
  date: string;
  time: string;
  status: BookingStatus;
  notes?: string | null;
  total_price: number;
  duration: number;
  created_at: string;
  barber_name: string;
  barber_avatar?: string | null;
  client_name: string;
  client_avatar?: string | null;
  service_name: string;
  barber_location: string;
  payment_method?: BookingPaymentMethod | null;
  payment_status?: BookingPaymentStatus | null;
  payment_card_brand?: string | null;
  payment_card_last4?: string | null;
  payment_paid_at?: string | null;
};

type DBNotificationRow = {
  id: string;
  user_id: string;
  kind: AppNotification["kind"];
  title: string;
  body: string;
  created_at: string;
  is_read: boolean;
  booking_id?: string | null;
};

type DBReviewRow = {
  id: string;
  booking_id: string;
  barber_id: string;
  client_id: string;
  client_name: string;
  client_avatar?: string | null;
  rating: number;
  comment?: string | null;
  created_at: string;
};

type DBServiceRow = {
  id: string;
  barber_id: string;
  name: string;
  description?: string | null;
  duration: number;
  price: number;
  created_at?: string;
  updated_at?: string | null;
};

function toUserProfile(row: DBUserRow): UserProfile {
  const yearsExperience = Number(row.years_experience);
  const rating = Number(row.rating_avg);
  const reviewCount = Number(row.review_count);

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? undefined,
    avatar: row.avatar ?? undefined,
    role: row.role,
    isOnline: row.is_online ?? undefined,
    city: row.city ?? undefined,
    district: row.district ?? undefined,
    bio: row.bio ?? undefined,
    locationLatitude: row.location_latitude ?? undefined,
    locationLongitude: row.location_longitude ?? undefined,
    locationAccuracy: row.location_accuracy ?? undefined,
    locationCapturedAt: row.location_captured_at ?? undefined,
    locationPermissionStatus: row.location_permission_status ?? undefined,
    notificationsEnabled: row.notifications_enabled ?? undefined,
    notifyBookingUpdates: row.notify_booking_updates ?? undefined,
    notifyReminders: row.notify_reminders ?? undefined,
    notifyMessages: row.notify_messages ?? undefined,
    notifyPromotions: row.notify_promotions ?? undefined,
    yearsExperience: Number.isFinite(yearsExperience) ? yearsExperience : undefined,
    rating: Number.isFinite(rating) ? rating : undefined,
    reviewCount: Number.isFinite(reviewCount) ? reviewCount : undefined,
    createdAt: row.created_at,
  };
}

function toBooking(row: DBBookingRow): Booking {
  const paymentMethod = isBookingPaymentMethod(row.payment_method) ? row.payment_method : "cash";
  const paymentStatus = isBookingPaymentStatus(row.payment_status)
    ? row.payment_status
    : "pending";

  return {
    id: row.id,
    clientId: row.client_id,
    barberId: row.barber_id,
    serviceId: row.service_id,
    date: row.date,
    time: row.time,
    status: row.status,
    notes: row.notes ?? undefined,
    totalPrice: row.total_price,
    duration: row.duration,
    createdAt: row.created_at,
    barberName: row.barber_name,
    barberAvatar: row.barber_avatar ?? undefined,
    clientName: row.client_name,
    clientAvatar: row.client_avatar ?? undefined,
    serviceName: row.service_name,
    barberLocation: row.barber_location,
    paymentMethod,
    paymentStatus,
    paymentCardBrand: row.payment_card_brand ?? undefined,
    paymentCardLast4: row.payment_card_last4 ?? undefined,
    paymentPaidAt: row.payment_paid_at ?? undefined,
  };
}

function toNotification(row: DBNotificationRow): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    createdAt: row.created_at,
    isRead: row.is_read,
    bookingId: row.booking_id ?? undefined,
  };
}

function toReview(row: DBReviewRow): Review {
  return {
    id: row.id,
    bookingId: row.booking_id,
    clientId: row.client_id,
    clientName: row.client_name,
    clientAvatar: row.client_avatar ?? undefined,
    barberId: row.barber_id,
    rating: row.rating,
    comment: row.comment ?? "",
    createdAt: row.created_at,
  };
}

function toService(row: DBServiceRow): Service {
  return {
    id: row.id,
    barberId: row.barber_id,
    name: row.name,
    description: row.description ?? undefined,
    duration: Number(row.duration),
    price: Number(row.price),
  };
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return value === "pending" || value === "confirmed" || value === "completed" || value === "canceled";
}

function isBookingPaymentMethod(value: unknown): value is BookingPaymentMethod {
  return value === "cash" || value === "card";
}

function isBookingPaymentStatus(value: unknown): value is BookingPaymentStatus {
  return value === "pending" || value === "paid" || value === "failed";
}

export function parseBookingRowFromRealtime(
  row: Record<string, unknown> | null | undefined
): Booking | null {
  if (!row) return null;

  const id = typeof row.id === "string" ? row.id : null;
  const clientId = typeof row.client_id === "string" ? row.client_id : null;
  const barberId = typeof row.barber_id === "string" ? row.barber_id : null;
  const serviceId = typeof row.service_id === "string" ? row.service_id : null;
  const date = typeof row.date === "string" ? row.date : null;
  const time = typeof row.time === "string" ? row.time : null;
  const status = row.status;
  const totalPrice = Number(row.total_price);
  const duration = Number(row.duration);
  const createdAt = typeof row.created_at === "string" ? row.created_at : null;
  const barberName = typeof row.barber_name === "string" ? row.barber_name : null;
  const clientName = typeof row.client_name === "string" ? row.client_name : null;
  const serviceName = typeof row.service_name === "string" ? row.service_name : null;
  const barberLocation = typeof row.barber_location === "string" ? row.barber_location : null;

  if (!id || !clientId || !barberId || !serviceId || !date || !time || !createdAt) return null;
  if (!barberName || !clientName || !serviceName || !barberLocation) return null;
  if (!isBookingStatus(status)) return null;
  if (!Number.isFinite(totalPrice) || !Number.isFinite(duration)) return null;
  const paymentMethod = isBookingPaymentMethod(row.payment_method) ? row.payment_method : "cash";
  const paymentStatus = isBookingPaymentStatus(row.payment_status)
    ? row.payment_status
    : "pending";

  return {
    id,
    clientId,
    barberId,
    serviceId,
    date,
    time,
    status,
    notes: typeof row.notes === "string" ? row.notes : undefined,
    totalPrice,
    duration,
    createdAt,
    barberName,
    barberAvatar: typeof row.barber_avatar === "string" ? row.barber_avatar : undefined,
    clientName,
    clientAvatar: typeof row.client_avatar === "string" ? row.client_avatar : undefined,
    serviceName,
    barberLocation,
    paymentMethod,
    paymentStatus,
    paymentCardBrand:
      typeof row.payment_card_brand === "string" ? row.payment_card_brand : undefined,
    paymentCardLast4:
      typeof row.payment_card_last4 === "string" ? row.payment_card_last4 : undefined,
    paymentPaidAt:
      typeof row.payment_paid_at === "string" ? row.payment_paid_at : undefined,
  };
}

export function parseUserProfileRowFromRealtime(
  row: Record<string, unknown> | null | undefined
): UserProfile | null {
  if (!row) return null;

  const id = typeof row.id === "string" ? row.id : null;
  const name = typeof row.name === "string" ? row.name : null;
  const email = typeof row.email === "string" ? row.email : null;
  const role = row.role === "client" || row.role === "barber" ? row.role : null;
  const createdAt = typeof row.created_at === "string" ? row.created_at : null;

  if (!id || !name || !email || !role || !createdAt) return null;

  const yearsExperience = Number(row.years_experience);
  const rating = Number(row.rating_avg);
  const reviewCount = Number(row.review_count);

  return {
    id,
    name,
    email,
    role,
    createdAt,
    isOnline: typeof row.is_online === "boolean" ? row.is_online : undefined,
    phone: typeof row.phone === "string" ? row.phone : undefined,
    avatar: typeof row.avatar === "string" ? row.avatar : undefined,
    city: typeof row.city === "string" ? row.city : undefined,
    district: typeof row.district === "string" ? row.district : undefined,
    bio: typeof row.bio === "string" ? row.bio : undefined,
    locationLatitude: typeof row.location_latitude === "number" ? row.location_latitude : undefined,
    locationLongitude: typeof row.location_longitude === "number" ? row.location_longitude : undefined,
    locationAccuracy: typeof row.location_accuracy === "number" ? row.location_accuracy : undefined,
    locationCapturedAt:
      typeof row.location_captured_at === "string" ? row.location_captured_at : undefined,
    locationPermissionStatus:
      row.location_permission_status === "granted" ||
      row.location_permission_status === "denied" ||
      row.location_permission_status === "undetermined"
        ? row.location_permission_status
        : undefined,
    notificationsEnabled:
      typeof row.notifications_enabled === "boolean" ? row.notifications_enabled : undefined,
    notifyBookingUpdates:
      typeof row.notify_booking_updates === "boolean" ? row.notify_booking_updates : undefined,
    notifyReminders:
      typeof row.notify_reminders === "boolean" ? row.notify_reminders : undefined,
    notifyMessages:
      typeof row.notify_messages === "boolean" ? row.notify_messages : undefined,
    notifyPromotions:
      typeof row.notify_promotions === "boolean" ? row.notify_promotions : undefined,
    yearsExperience: Number.isFinite(yearsExperience) ? yearsExperience : undefined,
    rating: Number.isFinite(rating) ? rating : undefined,
    reviewCount: Number.isFinite(reviewCount) ? reviewCount : undefined,
  };
}

export function parseNotificationRowFromRealtime(
  row: Record<string, unknown> | null | undefined
): AppNotification | null {
  if (!row) return null;

  const id = typeof row.id === "string" ? row.id : null;
  const userId = typeof row.user_id === "string" ? row.user_id : null;
  const kind = row.kind;
  const title = typeof row.title === "string" ? row.title : null;
  const body = typeof row.body === "string" ? row.body : null;
  const createdAt = typeof row.created_at === "string" ? row.created_at : null;
  const isRead = typeof row.is_read === "boolean" ? row.is_read : null;

  if (!id || !userId || !title || !body || !createdAt || isRead === null) return null;
  if (
    kind !== "booking_confirmed" &&
    kind !== "booking_new" &&
    kind !== "booking_canceled" &&
    kind !== "booking_completed" &&
    kind !== "system"
  ) {
    return null;
  }

  return {
    id,
    userId,
    kind,
    title,
    body,
    createdAt,
    isRead,
    bookingId: typeof row.booking_id === "string" ? row.booking_id : undefined,
  };
}

export function parseReviewRowFromRealtime(
  row: Record<string, unknown> | null | undefined
): Review | null {
  if (!row) return null;

  const id = typeof row.id === "string" ? row.id : null;
  const bookingId = typeof row.booking_id === "string" ? row.booking_id : null;
  const barberId = typeof row.barber_id === "string" ? row.barber_id : null;
  const clientId = typeof row.client_id === "string" ? row.client_id : null;
  const clientName = typeof row.client_name === "string" ? row.client_name : null;
  const rating = Number(row.rating);
  const createdAt = typeof row.created_at === "string" ? row.created_at : null;

  if (!id || !bookingId || !barberId || !clientId || !clientName || !createdAt) return null;
  if (!Number.isFinite(rating)) return null;

  return {
    id,
    bookingId,
    barberId,
    clientId,
    clientName,
    clientAvatar: typeof row.client_avatar === "string" ? row.client_avatar : undefined,
    rating,
    comment: typeof row.comment === "string" ? row.comment : "",
    createdAt,
  };
}

export function parseServiceRowFromRealtime(
  row: Record<string, unknown> | null | undefined
): Service | null {
  if (!row) return null;

  const id = typeof row.id === "string" ? row.id : null;
  const barberId = typeof row.barber_id === "string" ? row.barber_id : null;
  const name = typeof row.name === "string" ? row.name : null;
  const duration = Number(row.duration);
  const price = Number(row.price);

  if (!id || !barberId || !name) return null;
  if (!Number.isFinite(duration) || !Number.isFinite(price)) return null;

  return {
    id,
    barberId,
    name,
    description: typeof row.description === "string" ? row.description : undefined,
    duration,
    price,
  };
}

async function restRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T | null> {
  if (!hasSupabaseConfig) return null;
  const url = getSupabaseRestUrl(path);
  const authHeaders = getSupabaseAuthHeaders();
  if (!url || !authHeaders) return null;

  const response = await fetch(url, {
    ...init,
    headers: {
      ...authHeaders,
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) return null;

  if (response.status === 204) return null;
  return (await response.json()) as T;
}

export function canUseRemoteDatabase() {
  return hasSupabaseConfig;
}

export async function fetchUserById(userId: string): Promise<UserProfile | null> {
  const rows = await restRequest<DBUserRow[]>(
    `${USERS_TABLE}?select=*&id=eq.${encodeURIComponent(userId)}&limit=1`
  );
  if (!rows || rows.length === 0) return null;
  return toUserProfile(rows[0]);
}

export async function fetchBarberProfilesFromDb(): Promise<UserProfile[] | null> {
  const rows = await restRequest<DBUserRow[]>(
    `${USERS_TABLE}?select=*&role=eq.barber&order=created_at.desc`
  );
  if (!rows) return null;
  return rows.map(toUserProfile);
}

export async function fetchUserAuthByEmail(
  email: string
): Promise<{ profile: UserProfile; password: string | null } | null> {
  const rows = await restRequest<DBUserRow[]>(
    `${USERS_TABLE}?select=*&email=eq.${encodeURIComponent(email)}&limit=1`
  );
  if (!rows || rows.length === 0) return null;
  return {
    profile: toUserProfile(rows[0]),
    password: rows[0].password ?? null,
  };
}

export async function createUserProfileInDb(input: {
  profile: UserProfile;
  password?: string | null;
}) {
  const row: DBUserRow = {
    id: input.profile.id,
    name: input.profile.name,
    email: input.profile.email,
    password: input.password ?? null,
    phone: input.profile.phone ?? null,
    avatar: input.profile.avatar ?? null,
    role: input.profile.role,
    is_online: input.profile.isOnline ?? true,
    city: input.profile.city ?? null,
    district: input.profile.district ?? null,
    bio: input.profile.bio ?? null,
    location_latitude: input.profile.locationLatitude ?? null,
    location_longitude: input.profile.locationLongitude ?? null,
    location_accuracy: input.profile.locationAccuracy ?? null,
    location_captured_at: input.profile.locationCapturedAt ?? null,
    location_permission_status: input.profile.locationPermissionStatus ?? null,
    notifications_enabled: input.profile.notificationsEnabled ?? true,
    notify_booking_updates: input.profile.notifyBookingUpdates ?? true,
    notify_reminders: input.profile.notifyReminders ?? true,
    notify_messages: input.profile.notifyMessages ?? true,
    notify_promotions: input.profile.notifyPromotions ?? false,
    years_experience:
      input.profile.role === "barber"
        ? (input.profile.yearsExperience ?? 5)
        : null,
    rating_avg:
      input.profile.role === "barber"
        ? (input.profile.rating ?? 4.6)
        : null,
    review_count:
      input.profile.role === "barber"
        ? (input.profile.reviewCount ?? 0)
        : null,
    created_at: input.profile.createdAt,
  };

  const result = await restRequest<DBUserRow[]>(USERS_TABLE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(row),
  });

  if (!result || result.length === 0) return null;
  return toUserProfile(result[0]);
}

export async function updateUserProfileInDb(
  userId: string,
  updates: Partial<UserProfile>
) {
  const patch: Partial<DBUserRow> = {};

  if (updates.name !== undefined) patch.name = updates.name;
  if (updates.email !== undefined) patch.email = updates.email;
  if (updates.phone !== undefined) patch.phone = updates.phone ?? null;
  if (updates.avatar !== undefined) patch.avatar = updates.avatar ?? null;
  if (updates.isOnline !== undefined) patch.is_online = updates.isOnline;
  if (updates.city !== undefined) patch.city = updates.city ?? null;
  if (updates.district !== undefined) patch.district = updates.district ?? null;
  if (updates.bio !== undefined) patch.bio = updates.bio ?? null;
  if (updates.locationLatitude !== undefined) patch.location_latitude = updates.locationLatitude ?? null;
  if (updates.locationLongitude !== undefined) patch.location_longitude = updates.locationLongitude ?? null;
  if (updates.locationAccuracy !== undefined) patch.location_accuracy = updates.locationAccuracy ?? null;
  if (updates.locationCapturedAt !== undefined) patch.location_captured_at = updates.locationCapturedAt ?? null;
  if (updates.locationPermissionStatus !== undefined) {
    patch.location_permission_status = updates.locationPermissionStatus ?? null;
  }
  if (updates.notificationsEnabled !== undefined) patch.notifications_enabled = updates.notificationsEnabled;
  if (updates.notifyBookingUpdates !== undefined) patch.notify_booking_updates = updates.notifyBookingUpdates;
  if (updates.notifyReminders !== undefined) patch.notify_reminders = updates.notifyReminders;
  if (updates.notifyMessages !== undefined) patch.notify_messages = updates.notifyMessages;
  if (updates.notifyPromotions !== undefined) patch.notify_promotions = updates.notifyPromotions;
  if (updates.yearsExperience !== undefined) patch.years_experience = updates.yearsExperience ?? null;
  if (updates.rating !== undefined) patch.rating_avg = updates.rating ?? null;
  if (updates.reviewCount !== undefined) patch.review_count = updates.reviewCount ?? null;

  const result = await restRequest<DBUserRow[]>(
    `${USERS_TABLE}?id=eq.${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(patch),
    }
  );

  if (!result || result.length === 0) return null;
  return toUserProfile(result[0]);
}

export async function fetchAllBookingsFromDb() {
  const rows = await restRequest<DBBookingRow[]>(
    `${BOOKINGS_TABLE}?select=*&order=created_at.desc`
  );
  if (!rows) return null;
  return rows.map(toBooking);
}

export async function createBookingInDb(booking: Booking) {
  const baseRow = {
    id: booking.id,
    client_id: booking.clientId,
    barber_id: booking.barberId,
    service_id: booking.serviceId,
    date: booking.date,
    time: booking.time,
    status: booking.status,
    notes: booking.notes ?? null,
    total_price: booking.totalPrice,
    duration: booking.duration,
    created_at: booking.createdAt,
    barber_name: booking.barberName,
    barber_avatar: booking.barberAvatar ?? null,
    client_name: booking.clientName,
    client_avatar: booking.clientAvatar ?? null,
    service_name: booking.serviceName,
    barber_location: booking.barberLocation,
  };

  const rowWithPayment: DBBookingRow = {
    ...baseRow,
    payment_method: booking.paymentMethod ?? "cash",
    payment_status: booking.paymentStatus ?? "pending",
    payment_card_brand: booking.paymentCardBrand ?? null,
    payment_card_last4: booking.paymentCardLast4 ?? null,
    payment_paid_at: booking.paymentPaidAt ?? null,
  };

  let rows = await restRequest<DBBookingRow[]>(BOOKINGS_TABLE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(rowWithPayment),
  });

  // Backward compatibility: some deployments may still miss payment columns.
  if (!rows || rows.length === 0) {
    rows = await restRequest<DBBookingRow[]>(BOOKINGS_TABLE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(baseRow),
    });
  }

  if (!rows || rows.length === 0) return null;
  return toBooking(rows[0]);
}

export async function updateBookingStatusInDb(
  bookingId: string,
  status: BookingStatus
) {
  const rows = await restRequest<DBBookingRow[]>(
    `${BOOKINGS_TABLE}?id=eq.${encodeURIComponent(bookingId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ status }),
    }
  );
  if (!rows || rows.length === 0) return null;
  return toBooking(rows[0]);
}

export async function fetchFavoritesForUserFromDb(userId: string) {
  const rows = await restRequest<{ barber_id: string }[]>(
    `${FAVORITES_TABLE}?select=barber_id&user_id=eq.${encodeURIComponent(userId)}`
  );
  if (!rows) return null;
  return rows.map((row) => row.barber_id);
}

export async function addFavoriteInDb(userId: string, barberId: string) {
  await restRequest(
    FAVORITES_TABLE,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        user_id: userId,
        barber_id: barberId,
        created_at: new Date().toISOString(),
      }),
    }
  );
}

export async function removeFavoriteInDb(userId: string, barberId: string) {
  await restRequest(
    `${FAVORITES_TABLE}?user_id=eq.${encodeURIComponent(userId)}&barber_id=eq.${encodeURIComponent(barberId)}`,
    { method: "DELETE" }
  );
}

export async function fetchAllBarberReviewsFromDb() {
  const rows = await restRequest<DBReviewRow[]>(
    `${REVIEWS_TABLE}?select=*&order=created_at.desc`
  );
  if (!rows) return null;
  return rows.map(toReview);
}

export async function fetchAllServicesFromDb() {
  const rows = await restRequest<DBServiceRow[]>(
    `${SERVICES_TABLE}?select=*&order=created_at.asc`
  );
  if (!rows) return null;
  return rows.map(toService);
}

export async function fetchServicesForBarberFromDb(barberId: string) {
  const rows = await restRequest<DBServiceRow[]>(
    `${SERVICES_TABLE}?select=*&barber_id=eq.${encodeURIComponent(barberId)}&order=created_at.asc`
  );
  if (!rows) return null;
  return rows.map(toService);
}

export async function upsertBarberServiceInDb(service: Service) {
  const sanitizedPayload = {
    barber_id: service.barberId,
    name: service.name.trim(),
    description: service.description?.trim() || null,
    duration: service.duration,
    price: service.price,
    updated_at: new Date().toISOString(),
  };

  // Safe update: constrain by both id and barber_id to avoid cross-barber conflicts.
  const updatedRows = await restRequest<DBServiceRow[]>(
    `${SERVICES_TABLE}?id=eq.${encodeURIComponent(service.id)}&barber_id=eq.${encodeURIComponent(service.barberId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(sanitizedPayload),
    }
  );

  if (updatedRows && updatedRows.length > 0) {
    return toService(updatedRows[0]);
  }

  const createdRows = await restRequest<DBServiceRow[]>(
    SERVICES_TABLE,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        id: service.id,
        ...sanitizedPayload,
        created_at: new Date().toISOString(),
      }),
    }
  );

  if (!createdRows || createdRows.length === 0) return null;
  return toService(createdRows[0]);
}

export async function deleteBarberServiceInDb(input: {
  serviceId: string;
  barberId: string;
}) {
  if (!hasSupabaseConfig) return false;
  const url = getSupabaseRestUrl(
    `${SERVICES_TABLE}?id=eq.${encodeURIComponent(input.serviceId)}&barber_id=eq.${encodeURIComponent(input.barberId)}`
  );
  const authHeaders = getSupabaseAuthHeaders();
  if (!url || !authHeaders) return false;

  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      ...authHeaders,
      Prefer: "return=minimal",
    },
  });

  return response.ok;
}

export async function fetchReviewsForClientFromDb(clientId: string) {
  const rows = await restRequest<DBReviewRow[]>(
    `${REVIEWS_TABLE}?select=*&client_id=eq.${encodeURIComponent(clientId)}&order=created_at.desc`
  );
  if (!rows) return null;
  return rows.map(toReview);
}

async function updateBarberRatingAggregate(barberId: string) {
  const ratingsRows = await restRequest<{ rating: number }[]>(
    `${REVIEWS_TABLE}?select=rating&barber_id=eq.${encodeURIComponent(barberId)}`
  );

  if (!ratingsRows) return;

  const validRatings = ratingsRows
    .map((row) => Number(row.rating))
    .filter((value) => Number.isFinite(value));
  const reviewCount = validRatings.length;
  const rating =
    reviewCount > 0
      ? Number(
          (
            validRatings.reduce((sum, value) => sum + value, 0) / reviewCount
          ).toFixed(1)
        )
      : 0;

  await restRequest<DBUserRow[]>(
    `${USERS_TABLE}?id=eq.${encodeURIComponent(barberId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        rating_avg: rating,
        review_count: reviewCount,
      }),
    }
  );
}

export async function submitBarberReviewInDb(input: {
  bookingId: string;
  barberId: string;
  clientId: string;
  clientName: string;
  clientAvatar?: string;
  rating: number;
  comment?: string;
}) {
  const reviewId = `review-${input.clientId}-${input.barberId}`;

  // Cleanup legacy duplicates from older versions so only one review remains per client+barber.
  await restRequest(
    `${REVIEWS_TABLE}?client_id=eq.${encodeURIComponent(input.clientId)}&barber_id=eq.${encodeURIComponent(input.barberId)}&id=not.eq.${encodeURIComponent(reviewId)}`,
    { method: "DELETE" }
  );

  const payload = {
    id: reviewId,
    booking_id: input.bookingId,
    barber_id: input.barberId,
    client_id: input.clientId,
    client_name: input.clientName,
    client_avatar: input.clientAvatar ?? null,
    rating: input.rating,
    comment: input.comment?.trim() || null,
    created_at: new Date().toISOString(),
  };

  const rows = await restRequest<DBReviewRow[]>(
    `${REVIEWS_TABLE}?on_conflict=id`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!rows || rows.length === 0) return null;
  const review = toReview(rows[0]);
  await updateBarberRatingAggregate(input.barberId);

  return review;
}

export async function deleteBarberReviewInDb(input: {
  reviewId: string;
  barberId: string;
  clientId: string;
}) {
  if (!hasSupabaseConfig) return false;
  const url = getSupabaseRestUrl(
    `${REVIEWS_TABLE}?id=eq.${encodeURIComponent(input.reviewId)}&barber_id=eq.${encodeURIComponent(input.barberId)}&client_id=eq.${encodeURIComponent(input.clientId)}`
  );
  const authHeaders = getSupabaseAuthHeaders();
  if (!url || !authHeaders) return false;

  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      ...authHeaders,
      Prefer: "return=minimal",
    },
  });
  if (!response.ok) return false;

  await updateBarberRatingAggregate(input.barberId);
  return true;
}

export async function fetchAllNotificationsFromDb() {
  const rows = await restRequest<DBNotificationRow[]>(
    `${NOTIFICATIONS_TABLE}?select=*&order=created_at.desc`
  );
  if (!rows) return null;
  return rows.map(toNotification);
}

export async function createNotificationInDb(notification: AppNotification) {
  const rows = await restRequest<DBNotificationRow[]>(
    NOTIFICATIONS_TABLE,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        id: notification.id,
        user_id: notification.userId,
        kind: notification.kind,
        title: notification.title,
        body: notification.body,
        created_at: notification.createdAt,
        is_read: notification.isRead,
        booking_id: notification.bookingId ?? null,
      }),
    }
  );

  if (!rows || rows.length === 0) return null;
  return toNotification(rows[0]);
}

export async function markNotificationReadInDb(notificationId: string) {
  await restRequest(
    `${NOTIFICATIONS_TABLE}?id=eq.${encodeURIComponent(notificationId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ is_read: true }),
    }
  );
}

export async function markAllNotificationsReadInDb(userId: string) {
  await restRequest(
    `${NOTIFICATIONS_TABLE}?user_id=eq.${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ is_read: true }),
    }
  );
}
