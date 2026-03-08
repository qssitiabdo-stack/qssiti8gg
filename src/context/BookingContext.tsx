import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
import { Booking, BookingStatus } from "@/src/types";
import { formatTime, generateId } from "@/src/data/seed";
import { useNotifications } from "@/src/context/NotificationContext";
import { formatLocalizedRelativeDate, translate } from "@/src/lib/localization";
import { clearLiveTrackingForBooking } from "@/src/services/liveTrackingRealtime";
import { getSupabaseRealtimeClient } from "@/src/lib/supabase";
import { useAuth } from "@/src/context/AuthContext";
import {
  addFavoriteInDb,
  canUseRemoteDatabase,
  createBookingInDb,
  fetchAllBookingsFromDb,
  fetchFavoritesForUserFromDb,
  parseBookingRowFromRealtime,
  REMOTE_BOOKINGS_TABLE,
  removeFavoriteInDb,
  updateBookingStatusInDb,
} from "@/src/services/supabaseDataService";

const BOOKINGS_KEY = "@halaq_bookings";
const FAVORITES_KEY = "@halaq_favorites";

function upsertBooking(current: Booking[], incoming: Booking) {
  const index = current.findIndex((item) => item.id === incoming.id);
  if (index === -1) {
    return [incoming, ...current].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const next = [...current];
  next[index] = { ...next[index], ...incoming };
  return next.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function removeBooking(current: Booking[], bookingId: string) {
  return current.filter((item) => item.id !== bookingId);
}

function getBookingCollectionSignature(list: Booking[]) {
  return list
    .map(
      (booking) =>
        `${booking.id}|${booking.status}|${booking.paymentStatus ?? ""}|${booking.paymentMethod ?? ""}|${booking.createdAt}`
    )
    .join(",");
}

interface BookingContextValue {
  bookings: Booking[];
  favorites: string[];
  isLoading: boolean;
  createBooking: (booking: Omit<Booking, "id" | "createdAt" | "status">) => Promise<Booking>;
  cancelBooking: (bookingId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;
  toggleFavorite: (barberId: string) => void;
  isFavorite: (barberId: string) => boolean;
  getClientBookings: (clientId: string) => Booking[];
  getBarberBookings: (barberId: string) => Booking[];
  getBookingById: (bookingId: string) => Booking | undefined;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addNotification } = useNotifications();
  const bookingsRef = useRef<Booking[]>([]);
  const userId = user?.id ?? null;

  useEffect(() => {
    bookingsRef.current = bookings;
  }, [bookings]);

  useEffect(() => {
    loadBookings();
  }, []);

  useEffect(() => {
    if (!canUseRemoteDatabase()) return;
    const client = getSupabaseRealtimeClient();
    if (!client) return;

    const channel: RealtimeChannel = client
      .channel(`bookings-live:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_BOOKINGS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === "DELETE") {
            const oldRow = (payload.old ?? {}) as Record<string, unknown>;
            const bookingId = typeof oldRow.id === "string" ? oldRow.id : null;
            if (!bookingId) return;
            setBookings((current) => {
              const next = removeBooking(current, bookingId);
              bookingsRef.current = next;
              return next;
            });
            return;
          }

          const nextBooking = parseBookingRowFromRealtime(
            (payload.new ?? {}) as Record<string, unknown>
          );
          if (!nextBooking) return;

          setBookings((current) => {
            const next = upsertBooking(current, nextBooking);
            bookingsRef.current = next;
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!canUseRemoteDatabase()) return;
    let cancelled = false;

    async function syncFromRemote() {
      const remoteBookings = await fetchAllBookingsFromDb();
      if (!remoteBookings || cancelled) return;

      setBookings((current) => {
        if (getBookingCollectionSignature(current) === getBookingCollectionSignature(remoteBookings)) {
          return current;
        }
        bookingsRef.current = remoteBookings;
        return remoteBookings;
      });
    }

    const interval = setInterval(syncFromRemote, 2000);
    syncFromRemote();

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      setFavorites([]);
      return;
    }
    loadFavoritesForUser(userId);
  }, [userId]);

  async function loadBookings() {
    try {
      if (canUseRemoteDatabase()) {
        const remoteBookings = await fetchAllBookingsFromDb();
        if (remoteBookings) {
          setBookings(remoteBookings);
          bookingsRef.current = remoteBookings;
          return;
        }
      }

      const bData = await AsyncStorage.getItem(BOOKINGS_KEY);
      if (bData) {
        const parsed = JSON.parse(bData) as Booking[];
        setBookings(parsed);
        bookingsRef.current = parsed;
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }

  async function loadFavoritesForUser(userId: string) {
    try {
      if (canUseRemoteDatabase()) {
        const remoteFavorites = await fetchFavoritesForUserFromDb(userId);
        if (remoteFavorites) {
          setFavorites(remoteFavorites);
          return;
        }
      }

      const fData = await AsyncStorage.getItem(FAVORITES_KEY);
      if (fData) {
        const parsed = JSON.parse(fData) as string[];
        setFavorites(parsed);
      } else {
        setFavorites([]);
      }
    } catch {
      setFavorites([]);
    }
  }

  async function saveBookings(updated: Booking[]) {
    bookingsRef.current = updated;
    setBookings(updated);
    if (canUseRemoteDatabase()) return;
    await AsyncStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
  }

  async function createBooking(data: Omit<Booking, "id" | "createdAt" | "status">): Promise<Booking> {
    const paymentMethod = data.paymentMethod ?? "cash";
    const paymentStatus = data.paymentStatus ?? "pending";
    const booking: Booking = {
      ...data,
      id: generateId(),
      status: "pending",
      createdAt: new Date().toISOString(),
      paymentMethod,
      paymentStatus,
      paymentCardBrand: data.paymentCardBrand,
      paymentCardLast4: data.paymentCardLast4,
      paymentPaidAt: data.paymentPaidAt,
    };
    let createdBooking = booking;
    if (canUseRemoteDatabase()) {
      const remoteBooking = await createBookingInDb(booking);
      if (!remoteBooking) {
        throw new Error("REMOTE_BOOKING_CREATE_FAILED");
      }
      createdBooking = remoteBooking;
    }
    await saveBookings(upsertBooking(bookingsRef.current, createdBooking));
    const dateLabel = formatLocalizedRelativeDate(data.date);
    const timeLabel = formatTime(data.time);

    await addNotification({
      userId: data.clientId,
      kind: "booking_new",
      bookingId: createdBooking.id,
      title: translate("Booking Pending"),
      body: translate("Your {serviceName} request with {barberName} was sent for {date} at {time}.", {
        serviceName: data.serviceName,
        barberName: data.barberName,
        date: dateLabel,
        time: timeLabel,
      }),
    });

    await addNotification({
      userId: data.barberId,
      kind: "booking_new",
      bookingId: createdBooking.id,
      title: translate("New Booking"),
      body: translate("{clientName} booked {serviceName} for {date} at {time}.", {
        clientName: data.clientName,
        serviceName: data.serviceName,
        date: dateLabel,
        time: timeLabel,
      }),
    });

    return createdBooking;
  }

  async function cancelBooking(bookingId: string) {
    await updateBookingStatus(bookingId, "canceled");
  }

  async function updateBookingStatus(bookingId: string, status: BookingStatus) {
    const existing = bookingsRef.current.find((b) => b.id === bookingId);
    if (!existing || existing.status === status) return;

    const updated = bookingsRef.current.map((b) =>
      b.id === bookingId ? { ...b, status } : b
    );
    await saveBookings(updated);

    if (canUseRemoteDatabase()) {
      await updateBookingStatusInDb(bookingId, status);
    }

    const dateLabel = formatLocalizedRelativeDate(existing.date);
    const timeLabel = formatTime(existing.time);

    if (status === "confirmed") {
      await addNotification({
        userId: existing.clientId,
        kind: "booking_confirmed",
        bookingId: existing.id,
        title: translate("Booking Confirmed!"),
        body: translate("Your {serviceName} with {barberName} is booked for {date} at {time}.", {
          serviceName: existing.serviceName,
          barberName: existing.barberName,
          date: dateLabel,
          time: timeLabel,
        }),
      });

      await addNotification({
        userId: existing.barberId,
        kind: "booking_confirmed",
        bookingId: existing.id,
        title: translate("Booking accepted"),
        body: translate("You accepted {serviceName} for {clientName} on {date} at {time}.", {
          serviceName: existing.serviceName,
          clientName: existing.clientName,
          date: dateLabel,
          time: timeLabel,
        }),
      });
    }

    if (status === "canceled") {
      await clearLiveTrackingForBooking(existing.id);

      await addNotification({
        userId: existing.clientId,
        kind: "booking_canceled",
        bookingId: existing.id,
        title: translate("Booking Canceled"),
        body: translate("Your {serviceName} with {barberName} was canceled.", {
          serviceName: existing.serviceName,
          barberName: existing.barberName,
        }),
      });

      await addNotification({
        userId: existing.barberId,
        kind: "booking_canceled",
        bookingId: existing.id,
        title: translate("Booking Canceled"),
        body: translate("{clientName} canceled {serviceName} scheduled for {date} at {time}.", {
          clientName: existing.clientName,
          serviceName: existing.serviceName,
          date: dateLabel,
          time: timeLabel,
        }),
      });
    }

    if (status === "completed") {
      await clearLiveTrackingForBooking(existing.id);

      await addNotification({
        userId: existing.clientId,
        kind: "booking_completed",
        bookingId: existing.id,
        title: translate("Booking Completed"),
        body: translate("Your {serviceName} with {barberName} was marked as completed.", {
          serviceName: existing.serviceName,
          barberName: existing.barberName,
        }),
      });

      await addNotification({
        userId: existing.barberId,
        kind: "booking_completed",
        bookingId: existing.id,
        title: translate("Booking Completed"),
        body: translate("You marked {serviceName} for {clientName} as completed.", {
          serviceName: existing.serviceName,
          clientName: existing.clientName,
        }),
      });
    }
  }

  function toggleFavorite(barberId: string) {
    if (!user) return;
    const isAlreadyFavorite = favorites.includes(barberId);
    const updated = favorites.includes(barberId)
      ? favorites.filter((id) => id !== barberId)
      : [...favorites, barberId];
    setFavorites(updated);
    if (canUseRemoteDatabase()) {
      if (isAlreadyFavorite) {
        removeFavoriteInDb(user.id, barberId).catch(() => {});
      } else {
        addFavoriteInDb(user.id, barberId).catch(() => {});
      }
      return;
    }
    AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  }

  function isFavorite(barberId: string) {
    return favorites.includes(barberId);
  }

  function getClientBookings(clientId: string) {
    return bookings.filter((b) => b.clientId === clientId);
  }

  function getBarberBookings(barberId: string) {
    return bookings.filter((b) => b.barberId === barberId);
  }

  function getBookingById(bookingId: string) {
    return bookings.find((b) => b.id === bookingId);
  }

  const value = {
    bookings,
    favorites,
    isLoading,
    createBooking,
    cancelBooking,
    updateBookingStatus,
    toggleFavorite,
    isFavorite,
    getClientBookings,
    getBarberBookings,
    getBookingById,
  };

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBookings() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBookings must be used within BookingProvider");
  return ctx;
}
