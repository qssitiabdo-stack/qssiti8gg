import React, { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
import { AppNotification } from "@/src/types";
import { generateId } from "@/src/data/seed";
import { getSupabaseRealtimeClient } from "@/src/lib/supabase";
import {
  canUseRemoteDatabase,
  createNotificationInDb,
  fetchAllNotificationsFromDb,
  markAllNotificationsReadInDb,
  markNotificationReadInDb,
  parseNotificationRowFromRealtime,
  REMOTE_NOTIFICATIONS_TABLE,
} from "@/src/services/supabaseDataService";

const NOTIFICATIONS_KEY = "@halaq_notifications";

function upsertNotification(current: AppNotification[], incoming: AppNotification) {
  const index = current.findIndex((item) => item.id === incoming.id);
  if (index === -1) {
    return [incoming, ...current].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const next = [...current];
  next[index] = { ...next[index], ...incoming };
  return next.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function removeNotification(current: AppNotification[], notificationId: string) {
  return current.filter((item) => item.id !== notificationId);
}

interface NotificationContextValue {
  notifications: AppNotification[];
  isLoading: boolean;
  addNotification: (notification: Omit<AppNotification, "id" | "createdAt" | "isRead">) => Promise<void>;
  getUserNotifications: (userId: string) => AppNotification[];
  getUnreadCount: (userId: string) => number;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: (userId: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const notificationsRef = useRef<AppNotification[]>([]);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (!canUseRemoteDatabase()) return;
    const client = getSupabaseRealtimeClient();
    if (!client) return;

    const channel: RealtimeChannel = client
      .channel(`notifications-live:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_NOTIFICATIONS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === "DELETE") {
            const oldRow = (payload.old ?? {}) as Record<string, unknown>;
            const notificationId = typeof oldRow.id === "string" ? oldRow.id : null;
            if (!notificationId) return;

            const next = removeNotification(notificationsRef.current, notificationId);
            notificationsRef.current = next;
            setNotifications(next);
            return;
          }

          const nextNotification = parseNotificationRowFromRealtime(
            (payload.new ?? {}) as Record<string, unknown>
          );
          if (!nextNotification) return;

          const next = upsertNotification(notificationsRef.current, nextNotification);
          notificationsRef.current = next;
          setNotifications(next);
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, []);

  async function loadNotifications() {
    try {
      if (canUseRemoteDatabase()) {
        const remoteNotifications = await fetchAllNotificationsFromDb();
        if (remoteNotifications) {
          const sorted = [...remoteNotifications].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
          setNotifications(sorted);
          notificationsRef.current = sorted;
        }
        return;
      }

      const raw = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppNotification[];
        setNotifications(parsed);
        notificationsRef.current = parsed;
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }

  const persist = useCallback(async (next: AppNotification[]) => {
    notificationsRef.current = next;
    setNotifications(next);
    if (canUseRemoteDatabase()) return;
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(next));
  }, []);

  const addNotification = useCallback(
    async (notification: Omit<AppNotification, "id" | "createdAt" | "isRead">) => {
      const nextItem: AppNotification = {
        ...notification,
        id: generateId(),
        createdAt: new Date().toISOString(),
        isRead: false,
      };
      if (canUseRemoteDatabase()) {
        const created = await createNotificationInDb(nextItem);
        const payload = created ?? nextItem;
        const next = upsertNotification(notificationsRef.current, payload).slice(0, 300);
        notificationsRef.current = next;
        setNotifications(next);
        return;
      }

      const next = upsertNotification(notificationsRef.current, nextItem).slice(0, 300);
      await persist(next);
    },
    [persist]
  );

  const getUserNotifications = useCallback((userId: string) => {
    return notifications.filter((n) => n.userId === userId);
  }, [notifications]);

  const getUnreadCount = useCallback(
    (userId: string) => notifications.filter((n) => n.userId === userId && !n.isRead).length,
    [notifications]
  );

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (canUseRemoteDatabase()) {
        await markNotificationReadInDb(notificationId);
      }
      const next = notificationsRef.current.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n
      );
      await persist(next);
    },
    [persist]
  );

  const markAllAsRead = useCallback(
    async (userId: string) => {
      if (canUseRemoteDatabase()) {
        await markAllNotificationsReadInDb(userId);
      }
      const next = notificationsRef.current.map((n) =>
        n.userId === userId ? { ...n, isRead: true } : n
      );
      await persist(next);
    },
    [persist]
  );

  const value = useMemo(
    () => ({
      notifications,
      isLoading,
      addNotification,
      getUserNotifications,
      getUnreadCount,
      markAsRead,
      markAllAsRead,
    }),
    [notifications, isLoading, addNotification, getUserNotifications, getUnreadCount, markAsRead, markAllAsRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}
