import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { getAvatarColor } from "@/src/data/seed";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { AppAvatar } from "@/components/AppAvatar";
import { FloatingPreferencesMenu } from "@/components/FloatingPreferencesMenu";
import { pickProfileImage } from "@/lib/pickProfileImage";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { AccentColorSelector } from "@/components/AccentColorSelector";
import { useAlert } from "@/src/context/AlertContext";

export default function ClientProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, updateProfile } = useAuth();
  const { getClientBookings, favorites } = useBookings();
  const { colors: C } = useAppTheme();
  const { isRTL, t } = useI18n();
  const { showAlert, showConfirm } = useAlert();

  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(user?.name || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");
  const [editAvatar, setEditAvatar] = useState<string | undefined>(user?.avatar);
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  const bookings = user ? getClientBookings(user.id) : [];
  const completedBookings = bookings.filter((b) => b.status === "completed").length;
  const upcomingBookings = bookings.filter((b) => b.status === "confirmed" || b.status === "pending").length;

  function openEdit() {
    setEditName(user?.name || "");
    setEditPhone(user?.phone || "");
    setEditAvatar(user?.avatar);
    setShowEditModal(true);
  }

  async function handlePickAvatar() {
    setPickingAvatar(true);
    try {
      const nextAvatar = await pickProfileImage();
      if (nextAvatar) {
        await Haptics.selectionAsync();
        setEditAvatar(nextAvatar);
      }
    } catch (error) {
      if (error instanceof Error && error.message === "permission-denied") {
        showAlert({
          title: t("Permission Required"),
          message: t("Please allow photo library access to change your profile photo."),
          type: "warning",
        });
      } else {
        showAlert({ title: t("Photo Error"), message: t("Could not select a photo. Please try again."), type: "error" });
      }
    } finally {
      setPickingAvatar(false);
    }
  }

  async function handleSaveProfile() {
    if (!editName.trim() || editName.trim().length < 2) {
      showAlert({ title: t("Invalid Name"), message: t("Please enter your full name."), type: "error" });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: editName.trim(),
        phone: editPhone.trim() || undefined,
        avatar: editAvatar,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowEditModal(false);
    } catch {
      showAlert({ title: t("Error"), message: t("Could not save changes. Please try again."), type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function performSignOut() {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
    }
    await signOut();
  }

  function handleSignOut() {
    showConfirm(t("Sign Out"), t("Are you sure you want to sign out?"), () => {
      performSignOut().catch(() => {
        showAlert({ title: t("Error"), message: t("Could not sign out. Please try again."), type: "error" });
      });
    }, undefined, { confirmText: t("Sign Out"), confirmStyle: "destructive", cancelText: t("Cancel") });
  }

  const MENU_ITEMS = [
    {
      icon: "bell",
      label: t("Notifications"),
      description: t("Manage your alerts"),
      onPress: () => router.push("/settings/notifications"),
    },
    {
      icon: "lock",
      label: t("Privacy & Security"),
      description: t("Manage your account security"),
      onPress: () => showAlert({ title: t("Privacy & Security"), message: t("Security settings will be available soon."), type: "info" }),
    },
    {
      icon: "help-circle",
      label: t("Help & Support"),
      description: t("Get help or contact us"),
      onPress: () => showAlert({ title: t("Help & Support"), message: t("Contact us at support@halaq.ma"), type: "info" }),
    },
    {
      icon: "info",
      label: t("About HALAQ"),
      description: t("App version 1.0.0"),
      onPress: () => showAlert({ title: t("HALAQ v1.0.0"), message: t("Made with love in Morocco.\nYour trusted barber booking app."), type: "info" }),
    },
  ];

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: C.background }]}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[
            styles.headerTitle,
            {
              color: C.text,
              marginLeft: isRTL ? 0 : 52,
              marginRight: isRTL ? 52 : 0,
            },
          ]}
        >
          {t("Profile")}
        </Text>

        <View style={[styles.profileCard, { backgroundColor: C.surface }]}>
          <AppAvatar
            name={user?.name || "User"}
            avatarUri={user?.avatar}
            size={60}
            borderRadius={20}
            backgroundColor={user ? getAvatarColor(user.id) : C.accent}
            fontSize={22}
          />
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: C.text }]}>{user?.name}</Text>
            <Text style={[styles.profileEmail, { color: C.textSecondary }]}>{user?.email}</Text>
            {user?.phone ? (
              <Text style={[styles.profilePhone, { color: C.textSecondary }]}>{user.phone}</Text>
            ) : null}
            <View style={[styles.roleBadge, { backgroundColor: C.accent + "15" }]}>
              <Text style={[styles.roleText, { color: C.accent }]}>{t("Client")}</Text>
            </View>
          </View>
          <Pressable
            onPress={openEdit}
            style={({ pressed }) => [styles.editBtn, { backgroundColor: C.borderLight, opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="edit-2" size={16} color={C.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <StatCard label={t("Bookings")} value={completedBookings} icon="calendar" C={C} />
          <StatCard label={t("Upcoming")} value={upcomingBookings} icon="clock" C={C} accent />
          <StatCard label={t("Saved")} value={favorites.length} icon="heart" C={C} />
        </View>

        <View style={[styles.menuCard, { backgroundColor: C.surface }]}>
          {MENU_ITEMS.map((item, i) => (
            <React.Fragment key={item.label}>
              <Pressable
                onPress={item.onPress}
                style={({ pressed }) => [styles.menuItem, { opacity: pressed ? 0.7 : 1 }]}
              >
                <View style={[styles.menuIcon, { backgroundColor: C.accent + "15" }]}>
                  <Feather name={item.icon as any} size={16} color={C.accent} />
                </View>
                <View style={styles.menuText}>
                  <Text style={[styles.menuLabel, { color: C.text }]}>{item.label}</Text>
                  <Text style={[styles.menuDesc, { color: C.textSecondary }]}>{item.description}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={C.textTertiary} />
              </Pressable>
              {i < MENU_ITEMS.length - 1 && (
                <View style={[styles.menuDivider, { backgroundColor: C.borderLight }]} />
              )}
            </React.Fragment>
          ))}
        </View>

        <View style={[styles.menuCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Feather name="droplet" size={16} color={C.accent} />
            <Text style={[styles.menuLabel, { color: C.text }]}>{t("Accent Color")}</Text>
          </View>
          <AccentColorSelector />
        </View>

        <Pressable
          onPress={handleSignOut}
          style={({ pressed }) => [styles.signOutBtn, { opacity: pressed ? 0.8 : 1, borderColor: "#EF4444" }]}
        >
          <Feather name="log-out" size={18} color="#EF4444" />
          <Text style={styles.signOutText}>{t("Sign Out")}</Text>
        </Pressable>

        <Text style={[styles.version, { color: C.textTertiary }]}>HALAQ v1.0.0 · Made in Morocco</Text>
      </ScrollView>

      <FloatingPreferencesMenu top={insets.top + (Platform.OS === "web" ? 67 : 0) + 8} />

      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowEditModal(false)} />
          <View style={[styles.modalSheet, { backgroundColor: C.surface, paddingBottom: insets.bottom + 24 }]}>
            <View style={[styles.modalHandle, { backgroundColor: C.border }]} />

            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: C.text }]}>{t("Edit Profile")}</Text>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Feather name="x" size={22} color={C.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.modalAvatar}>
              <AppAvatar
                name={editName || user?.name || "User"}
                avatarUri={editAvatar}
                size={72}
                borderRadius={24}
                backgroundColor={user ? getAvatarColor(user.id) : C.accent}
                fontSize={26}
              />
              <Pressable
                onPress={handlePickAvatar}
                disabled={pickingAvatar}
                style={({ pressed }) => [
                  styles.photoActionButton,
                  {
                    backgroundColor: C.background,
                    borderColor: C.border,
                    opacity: pickingAvatar || pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Feather name="camera" size={14} color={C.accent} />
                <Text style={[styles.photoActionText, { color: C.text }]}>
                  {pickingAvatar ? t("Picking...") : t("Change Photo")}
                </Text>
              </Pressable>
              {editAvatar ? (
                <Pressable onPress={() => setEditAvatar(undefined)}>
                  <Text style={styles.removePhotoText}>{t("Remove Photo")}</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.form}>
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: C.textSecondary }]}>{t("Full Name")}</Text>
                <View style={[styles.formInput, { backgroundColor: C.background, borderColor: C.border }]}>
                  <Feather name="user" size={16} color={C.textTertiary} style={{ marginRight: 10 }} />
                  <TextInput
                    style={[styles.formInputText, { color: C.text }]}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder={t("Full Name")}
                    placeholderTextColor={C.textTertiary}
                    selectionColor={C.accent}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: C.textSecondary }]}>{t("Phone Number")}</Text>
                <View style={[styles.formInput, { backgroundColor: C.background, borderColor: C.border }]}>
                  <Feather name="phone" size={16} color={C.textTertiary} style={{ marginRight: 10 }} />
                  <TextInput
                    style={[styles.formInputText, { color: C.text }]}
                    value={editPhone}
                    onChangeText={setEditPhone}
                    placeholder="+212 6XX XXX XXX"
                    placeholderTextColor={C.textTertiary}
                    selectionColor={C.accent}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: C.textSecondary }]}>{t("Email")}</Text>
                <View style={[styles.formInput, { backgroundColor: C.borderLight, borderColor: C.borderLight }]}>
                  <Feather name="mail" size={16} color={C.textTertiary} style={{ marginRight: 10 }} />
                  <Text style={[styles.formInputText, { color: C.textTertiary }]}>{user?.email}</Text>
                </View>
                <Text style={[styles.formHint, { color: C.textTertiary }]}>{t("Email cannot be changed")}</Text>
              </View>
            </View>

            <Pressable
              onPress={handleSaveProfile}
              disabled={saving}
              style={({ pressed }) => [styles.saveBtn, { backgroundColor: C.accent, opacity: saving || pressed ? 0.8 : 1 }]}
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.saveBtnText}>{t("Save Changes")}</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function StatCard({
  label,
  value,
  icon,
  C,
  accent,
}: {
  label: string;
  value: number;
  icon: string;
  C: (typeof Colors)["light"];
  accent?: boolean;
}) {
  return (
    <View style={[styles.statCard, { backgroundColor: accent ? C.accent : C.surface }]}>
      <Feather name={icon as any} size={14} color={accent ? "#fff" : C.accent} />
      <Text style={[styles.statValue, { color: accent ? "#fff" : C.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: accent ? "#ffffff90" : C.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: { width: 60, height: 60, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 22 },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17, fontFamily: "Inter_700Bold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  profilePhone: { fontSize: 13, fontFamily: "Inter_400Regular" },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: "flex-start", marginTop: 3 },
  roleText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  editBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", gap: 8 },
  statCard: {
    flex: 1,
    alignItems: "center",
    gap: 1,
    paddingVertical: 1,
    paddingHorizontal: 16,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  menuCard: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuText: { flex: 1 },
  menuLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  menuDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  menuDivider: { height: 1, marginLeft: 66 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  signOutText: { color: "#EF4444", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular" },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)" },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 24,
    gap: 20,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalAvatar: { alignItems: "center", gap: 12 },
  photoActionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  photoActionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  removePhotoText: { fontSize: 12, color: "#EF4444", fontFamily: "Inter_500Medium" },
  form: { gap: 16 },
  formGroup: { gap: 6 },
  formLabel: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.4 },
  formInput: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
  },
  formInputText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  formHint: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  saveBtn: {
    
    borderRadius: 14,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
