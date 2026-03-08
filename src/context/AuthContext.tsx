import React, { createContext, useContext, useState, useEffect, ReactNode, useRef, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as Location from "expo-location";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
import { UserProfile, UserRole, AdminPermission, ALL_ADMIN_PERMISSIONS } from "@/src/types";
import { generateId } from "@/src/data/seed";
import {
  canUseRemoteDatabase,
  createUserProfileInDb,
  fetchUserAuthByEmail,
  fetchUserById,
  parseUserProfileRowFromRealtime,
  REMOTE_USERS_TABLE,
  updateUserProfileInDb,
} from "@/src/services/supabaseDataService";
import { getSupabaseRealtimeClient } from "@/src/lib/supabase";

const PROFILE_KEY = "@halaq_profile";
const SESSION_USER_ID_KEY = "@halaq_session_user_id";
const USERS_KEY = "@halaq_users";

type StoredAccount = {
  profile: UserProfile;
  password: string;
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeUserProfile(value: unknown): UserProfile | null {
  if (!isObjectRecord(value)) return null;
  const id = typeof value.id === "string" ? value.id : null;
  const name = typeof value.name === "string" ? value.name : null;
  const email = typeof value.email === "string" ? value.email.toLowerCase() : null;
  const role = value.role === "client" || value.role === "barber" || value.role === "admin" ? value.role : null;
  if (!id || !name || !email || !role) return null;

  return {
    id,
    name,
    email,
    role,
    createdAt:
      typeof value.createdAt === "string"
        ? value.createdAt
        : new Date().toISOString(),
    phone: typeof value.phone === "string" ? value.phone : undefined,
    avatar: typeof value.avatar === "string" ? value.avatar : undefined,
    isOnline: typeof value.isOnline === "boolean" ? value.isOnline : undefined,
    city: typeof value.city === "string" ? value.city : undefined,
    district: typeof value.district === "string" ? value.district : undefined,
    bio: typeof value.bio === "string" ? value.bio : undefined,
    locationLatitude: typeof value.locationLatitude === "number" ? value.locationLatitude : undefined,
    locationLongitude: typeof value.locationLongitude === "number" ? value.locationLongitude : undefined,
    locationAccuracy: typeof value.locationAccuracy === "number" ? value.locationAccuracy : undefined,
    locationCapturedAt:
      typeof value.locationCapturedAt === "string" ? value.locationCapturedAt : undefined,
    locationPermissionStatus:
      value.locationPermissionStatus === "granted" ||
      value.locationPermissionStatus === "denied" ||
      value.locationPermissionStatus === "undetermined"
        ? value.locationPermissionStatus
        : undefined,
    notificationsEnabled:
      typeof value.notificationsEnabled === "boolean" ? value.notificationsEnabled : undefined,
    notifyBookingUpdates:
      typeof value.notifyBookingUpdates === "boolean" ? value.notifyBookingUpdates : undefined,
    notifyReminders:
      typeof value.notifyReminders === "boolean" ? value.notifyReminders : undefined,
    notifyMessages:
      typeof value.notifyMessages === "boolean" ? value.notifyMessages : undefined,
    notifyPromotions:
      typeof value.notifyPromotions === "boolean" ? value.notifyPromotions : undefined,
    yearsExperience:
      typeof value.yearsExperience === "number" ? value.yearsExperience : undefined,
    rating: typeof value.rating === "number" ? value.rating : undefined,
    reviewCount:
      typeof value.reviewCount === "number" ? value.reviewCount : undefined,
    banStatus:
      value.banStatus === "active" || value.banStatus === "banned"
        ? value.banStatus
        : undefined,
    banReason: typeof value.banReason === "string" ? value.banReason : undefined,
    banDuration: typeof value.banDuration === "string" ? value.banDuration : undefined,
    banExpiresAt: typeof value.banExpiresAt === "string" ? value.banExpiresAt : undefined,
    bannedAt: typeof value.bannedAt === "string" ? value.bannedAt : undefined,
    adminPermissions: Array.isArray(value.adminPermissions) ? value.adminPermissions as AdminPermission[] : undefined,
    isSuperAdmin: typeof value.isSuperAdmin === "boolean" ? value.isSuperAdmin : undefined,
  };
}

function normalizeStoredAccount(value: unknown): StoredAccount | null {
  if (!isObjectRecord(value)) return null;

  const profileSource = isObjectRecord(value.profile) ? value.profile : value;
  const profile = normalizeUserProfile(profileSource);
  if (!profile) return null;

  return {
    profile,
    password: typeof value.password === "string" ? value.password : "",
  };
}

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  createAdmin: (name: string, email: string, password: string, permissions: AdminPermission[]) => Promise<void>;
  getAdminList: () => Promise<UserProfile[]>;
  deleteAdmin: (adminId: string) => Promise<void>;
  updateAdminPermissions: (adminId: string, permissions: AdminPermission[]) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastLocationSyncUserId = useRef<string | null>(null);
  const isLocationSyncing = useRef(false);
  const activeUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeUserIdRef.current = user?.id ?? null;
  }, [user]);

  useEffect(() => {
    loadUser();
  }, []);

  const loadStoredAccounts = useCallback(async (): Promise<StoredAccount[]> => {
    try {
      const raw = await AsyncStorage.getItem(USERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];

      const normalized = parsed
        .map(normalizeStoredAccount)
        .filter((account): account is StoredAccount => Boolean(account));

      if (normalized.length !== parsed.length) {
        await AsyncStorage.setItem(USERS_KEY, JSON.stringify(normalized));
      }

      return normalized;
    } catch {
      return [];
    }
  }, []);

  const saveStoredAccounts = useCallback(async (accounts: StoredAccount[]) => {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(accounts));
  }, []);

  const upsertStoredAccount = useCallback(async (profile: UserProfile, password: string) => {
    const accounts = await loadStoredAccounts();
    const next = accounts.some((account) => account.profile.id === profile.id)
      ? accounts.map((account) =>
          account.profile.id === profile.id
            ? { ...account, profile, password: password || account.password }
            : account
        )
      : [...accounts, { profile, password }];
    await saveStoredAccounts(next);
  }, [loadStoredAccounts, saveStoredAccounts]);

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    if (!user) return;
    if (activeUserIdRef.current !== user.id) return;

    const updated = { ...user, ...updates };
    setUser(updated);
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    await upsertStoredAccount(updated, "");

    if (!canUseRemoteDatabase()) return;
    const remote = await updateUserProfileInDb(user.id, updates);
    if (!remote) return;
    if (activeUserIdRef.current !== user.id) return;

    const mergedRemote: UserProfile = {
      ...remote,
      avatar: remote.avatar ?? updated.avatar,
      phone: remote.phone ?? updated.phone,
      city: remote.city ?? updated.city,
      district: remote.district ?? updated.district,
      bio: remote.bio ?? updated.bio,
      isOnline:
        typeof remote.isOnline === "boolean" ? remote.isOnline : updated.isOnline,
      locationLatitude: remote.locationLatitude ?? updated.locationLatitude,
      locationLongitude: remote.locationLongitude ?? updated.locationLongitude,
      locationAccuracy: remote.locationAccuracy ?? updated.locationAccuracy,
      locationCapturedAt: remote.locationCapturedAt ?? updated.locationCapturedAt,
      locationPermissionStatus:
        remote.locationPermissionStatus ?? updated.locationPermissionStatus,
      notificationsEnabled:
        typeof remote.notificationsEnabled === "boolean"
          ? remote.notificationsEnabled
          : updated.notificationsEnabled,
      notifyBookingUpdates:
        typeof remote.notifyBookingUpdates === "boolean"
          ? remote.notifyBookingUpdates
          : updated.notifyBookingUpdates,
      notifyReminders:
        typeof remote.notifyReminders === "boolean"
          ? remote.notifyReminders
          : updated.notifyReminders,
      notifyMessages:
        typeof remote.notifyMessages === "boolean"
          ? remote.notifyMessages
          : updated.notifyMessages,
      notifyPromotions:
        typeof remote.notifyPromotions === "boolean"
          ? remote.notifyPromotions
          : updated.notifyPromotions,
      yearsExperience:
        typeof remote.yearsExperience === "number"
          ? remote.yearsExperience
          : updated.yearsExperience,
      rating:
        typeof remote.rating === "number" ? remote.rating : updated.rating,
      reviewCount:
        typeof remote.reviewCount === "number"
          ? remote.reviewCount
          : updated.reviewCount,
    };

    setUser(mergedRemote);
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(mergedRemote));
    await upsertStoredAccount(mergedRemote, "");
  }, [upsertStoredAccount, user]);

  useEffect(() => {
    if (isLoading || !user || Platform.OS === "web") return;
    if (lastLocationSyncUserId.current === user.id || isLocationSyncing.current) return;
    const currentUserId = user.id;

    let cancelled = false;

    async function syncUserLocation() {
      isLocationSyncing.current = true;
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;

        if (permission.status !== "granted") {
          await updateProfile({
            locationPermissionStatus: permission.status,
            locationCapturedAt: new Date().toISOString(),
          });
          return;
        }

        let position: Location.LocationObject | null = null;
        try {
          position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        } catch {
          position = await Location.getLastKnownPositionAsync({});
        }
        if (cancelled) return;

        if (!position) {
          await updateProfile({
            locationPermissionStatus: permission.status,
            locationCapturedAt: new Date().toISOString(),
          });
          return;
        }

        let city: string | undefined;
        let district: string | undefined;
        try {
          const geocode = await Location.reverseGeocodeAsync({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          const primary = geocode[0];
          city = primary?.city || primary?.subregion || primary?.region || undefined;
          district = primary?.district || undefined;
        } catch {
        }

        const updates: Partial<UserProfile> = {
          locationPermissionStatus: permission.status,
          locationLatitude: position.coords.latitude,
          locationLongitude: position.coords.longitude,
          locationAccuracy: position.coords.accuracy ?? undefined,
          locationCapturedAt: new Date().toISOString(),
        };
        if (city) updates.city = city;
        if (district) updates.district = district;

        await updateProfile(updates);
      } catch {
      } finally {
        isLocationSyncing.current = false;
        if (!cancelled) {
          lastLocationSyncUserId.current = currentUserId;
        }
      }
    }

    syncUserLocation();

    return () => {
      cancelled = true;
    };
  }, [isLoading, updateProfile, user]);

  useEffect(() => {
    if (!user?.id || !canUseRemoteDatabase()) return;
    const client = getSupabaseRealtimeClient();
    if (!client) return;
    const currentUserId = user.id;

    const channel: RealtimeChannel = client
      .channel(`auth-user:${currentUserId}:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_USERS_TABLE,
          filter: `id=eq.${currentUserId}`,
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === "DELETE") return;
          const nextProfile = parseUserProfileRowFromRealtime(
            (payload.new ?? {}) as Record<string, unknown>
          );
          if (!nextProfile || nextProfile.id !== currentUserId) return;
          if (activeUserIdRef.current !== currentUserId) return;

          setUser((prev) => {
            if (!prev || prev.id !== currentUserId) return prev;
            const merged: UserProfile = {
              ...prev,
              ...nextProfile,
              avatar: nextProfile.avatar ?? prev.avatar,
              phone: nextProfile.phone ?? prev.phone,
              city: nextProfile.city ?? prev.city,
              district: nextProfile.district ?? prev.district,
              bio: nextProfile.bio ?? prev.bio,
              isOnline:
                typeof nextProfile.isOnline === "boolean"
                  ? nextProfile.isOnline
                  : prev.isOnline,
              locationLatitude:
                nextProfile.locationLatitude ?? prev.locationLatitude,
              locationLongitude:
                nextProfile.locationLongitude ?? prev.locationLongitude,
              locationAccuracy:
                nextProfile.locationAccuracy ?? prev.locationAccuracy,
              locationCapturedAt:
                nextProfile.locationCapturedAt ?? prev.locationCapturedAt,
              locationPermissionStatus:
                nextProfile.locationPermissionStatus ??
                prev.locationPermissionStatus,
              notificationsEnabled:
                typeof nextProfile.notificationsEnabled === "boolean"
                  ? nextProfile.notificationsEnabled
                  : prev.notificationsEnabled,
              notifyBookingUpdates:
                typeof nextProfile.notifyBookingUpdates === "boolean"
                  ? nextProfile.notifyBookingUpdates
                  : prev.notifyBookingUpdates,
              notifyReminders:
                typeof nextProfile.notifyReminders === "boolean"
                  ? nextProfile.notifyReminders
                  : prev.notifyReminders,
              notifyMessages:
                typeof nextProfile.notifyMessages === "boolean"
                  ? nextProfile.notifyMessages
                  : prev.notifyMessages,
              notifyPromotions:
                typeof nextProfile.notifyPromotions === "boolean"
                  ? nextProfile.notifyPromotions
                  : prev.notifyPromotions,
              yearsExperience:
                typeof nextProfile.yearsExperience === "number"
                  ? nextProfile.yearsExperience
                  : prev.yearsExperience,
              rating:
                typeof nextProfile.rating === "number"
                  ? nextProfile.rating
                  : prev.rating,
              reviewCount:
                typeof nextProfile.reviewCount === "number"
                  ? nextProfile.reviewCount
                  : prev.reviewCount,
            };
            AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(merged)).catch(
              () => {}
            );
            upsertStoredAccount(merged, "").catch(() => {});
            return merged;
          });
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [upsertStoredAccount, user?.id]);

  async function loadUser() {
    try {
      if (canUseRemoteDatabase()) {
        const sessionUserId = await AsyncStorage.getItem(SESSION_USER_ID_KEY);
        if (sessionUserId) {
          const remoteProfile = await fetchUserById(sessionUserId);
          if (remoteProfile) {
            setUser(remoteProfile);
            await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(remoteProfile));
            return;
          }
        }
      }

      const local = await AsyncStorage.getItem(PROFILE_KEY);
      if (local) {
        const parsed = normalizeUserProfile(JSON.parse(local));
        if (parsed) {
          if (parsed.role === "admin" && parsed.email === "admin@halaq.ma") {
            parsed.isSuperAdmin = true;
            parsed.adminPermissions = ALL_ADMIN_PERMISSIONS;
          }
          setUser(parsed);
          await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(parsed));
        }
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }

  async function signIn(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail === "admin@halaq.ma" && password === "admin123") {
      const adminProfile: UserProfile = {
        id: "admin-seed-001",
        name: "Admin",
        email: "admin@halaq.ma",
        role: "admin",
        isSuperAdmin: true,
        adminPermissions: ALL_ADMIN_PERMISSIONS,
        createdAt: "2024-01-01T00:00:00Z",
      };
      setUser(adminProfile);
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(adminProfile));
      await AsyncStorage.setItem(SESSION_USER_ID_KEY, adminProfile.id);
      return;
    }

    if (canUseRemoteDatabase()) {
      try {
        const account = await fetchUserAuthByEmail(normalizedEmail);
        if (account) {
          if (account.password && account.password !== password) {
            throw new Error("Invalid password.");
          }

          setUser(account.profile);
          await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(account.profile));
          await AsyncStorage.setItem(SESSION_USER_ID_KEY, account.profile.id);
          return;
        }
      } catch {
        // If remote auth fails, continue with local fallback accounts.
      }
    }

    const accounts = await loadStoredAccounts();
    const account = accounts.find(
      (item) => item.profile?.email?.toLowerCase() === normalizedEmail
    );
    if (account) {
      if (account.password && account.password !== password) {
        throw new Error("Invalid password.");
      }
      setUser(account.profile);
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(account.profile));
      await AsyncStorage.setItem(SESSION_USER_ID_KEY, account.profile.id);
      return;
    }

    const stored = await AsyncStorage.getItem(PROFILE_KEY);
    if (stored) {
      const profile = normalizeUserProfile(JSON.parse(stored));
      if (profile && profile.email.toLowerCase() === normalizedEmail) {
        setUser(profile);
        await AsyncStorage.setItem(SESSION_USER_ID_KEY, profile.id);
        return;
      }
    }
    throw new Error("No account found. Please sign up first.");
  }

  async function signUp(name: string, email: string, password: string, role: UserRole) {
    const normalizedEmail = email.trim().toLowerCase();
    const localAccounts = await loadStoredAccounts();
    const localExisting = localAccounts.find(
      (account) => account.profile?.email?.toLowerCase() === normalizedEmail
    );
    if (localExisting) {
      throw new Error("An account with this email already exists.");
    }

    if (canUseRemoteDatabase()) {
      const existing = await fetchUserAuthByEmail(normalizedEmail);
      if (existing) {
        throw new Error("An account with this email already exists.");
      }
    }

    const profile: UserProfile = {
      id: generateId(),
      name,
      email: normalizedEmail,
      role,
      isOnline: role === "barber" ? true : undefined,
      notificationsEnabled: true,
      notifyBookingUpdates: true,
      notifyReminders: true,
      notifyMessages: true,
      notifyPromotions: false,
      yearsExperience: role === "barber" ? 5 : undefined,
      rating: role === "barber" ? 4.6 : undefined,
      reviewCount: role === "barber" ? 0 : undefined,
      createdAt: new Date().toISOString(),
    };

    if (canUseRemoteDatabase()) {
      const created = await createUserProfileInDb({
        profile,
        password,
      });
      const effectiveProfile = created ?? profile;
      await upsertStoredAccount(effectiveProfile, password);
      setUser(effectiveProfile);
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(effectiveProfile));
      await AsyncStorage.setItem(SESSION_USER_ID_KEY, effectiveProfile.id);
      return;
    }

    await upsertStoredAccount(profile, password);
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setUser(profile);
    await AsyncStorage.setItem(SESSION_USER_ID_KEY, profile.id);
  }

  async function createAdmin(name: string, email: string, password: string, permissions: AdminPermission[]) {
    if (!user || !user.isSuperAdmin) {
      throw new Error("Only super admins can create admin accounts.");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const localAccounts = await loadStoredAccounts();
    const existing = localAccounts.find(
      (account) => account.profile?.email?.toLowerCase() === normalizedEmail
    );
    if (existing) {
      throw new Error("An account with this email already exists.");
    }
    const profile: UserProfile = {
      id: generateId(),
      name,
      email: normalizedEmail,
      role: "admin",
      isSuperAdmin: false,
      adminPermissions: permissions,
      createdAt: new Date().toISOString(),
    };
    await upsertStoredAccount(profile, password);
  }

  async function deleteAdmin(adminId: string) {
    if (!user || !user.isSuperAdmin) {
      throw new Error("Only super admins can delete admin accounts.");
    }
    if (adminId === "admin-seed-001") {
      throw new Error("Cannot delete the primary super admin.");
    }
    const accounts = await loadStoredAccounts();
    const target = accounts.find((a) => a.profile.id === adminId);
    if (!target || target.profile.role !== "admin") {
      throw new Error("Admin not found.");
    }
    const filtered = accounts.filter((a) => a.profile.id !== adminId);
    await saveStoredAccounts(filtered);
  }

  async function updateAdminPermissions(adminId: string, permissions: AdminPermission[]) {
    if (!user || !user.isSuperAdmin) {
      throw new Error("Only super admins can update admin permissions.");
    }
    if (adminId === "admin-seed-001") {
      throw new Error("Cannot modify the primary super admin.");
    }
    const accounts = await loadStoredAccounts();
    const target = accounts.find((a) => a.profile.id === adminId);
    if (!target || target.profile.role !== "admin") {
      throw new Error("Admin not found.");
    }
    target.profile.adminPermissions = permissions;
    await saveStoredAccounts(accounts);
  }

  async function getAdminList(): Promise<UserProfile[]> {
    const accounts = await loadStoredAccounts();
    const admins = accounts
      .filter((a) => a.profile.role === "admin")
      .map((a) => a.profile);
    const seedAdmin: UserProfile = {
      id: "admin-seed-001",
      name: "Admin",
      email: "admin@halaq.ma",
      role: "admin",
      isSuperAdmin: true,
      adminPermissions: ALL_ADMIN_PERMISSIONS,
      createdAt: "2024-01-01T00:00:00Z",
    };
    if (!admins.some((a) => a.id === seedAdmin.id)) {
      admins.unshift(seedAdmin);
    }
    return admins;
  }

  async function signOut() {
    activeUserIdRef.current = null;
    await AsyncStorage.multiRemove([PROFILE_KEY, SESSION_USER_ID_KEY]);
    setUser(null);
    lastLocationSyncUserId.current = null;
  }

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut,
    updateProfile,
    createAdmin,
    getAdminList,
    deleteAdmin,
    updateAdminPermissions,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
