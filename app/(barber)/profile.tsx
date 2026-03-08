import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { getAvatarColor, FULL_DAYS } from "@/src/data/seed";
import { WeeklyAvailability } from "@/src/types";
import * as Haptics from "expo-haptics";
import { AppAvatar } from "@/components/AppAvatar";
import { FloatingPreferencesMenu } from "@/components/FloatingPreferencesMenu";
import { pickProfileImage } from "@/lib/pickProfileImage";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAlert } from "@/src/context/AlertContext";
import { AccentColorSelector } from "@/components/AccentColorSelector";

const DEFAULT_AVAILABILITY: WeeklyAvailability = {
  Monday: { enabled: true, start: "09:00", end: "18:00" },
  Tuesday: { enabled: true, start: "09:00", end: "18:00" },
  Wednesday: { enabled: true, start: "09:00", end: "18:00" },
  Thursday: { enabled: true, start: "09:00", end: "18:00" },
  Friday: { enabled: true, start: "09:00", end: "18:00" },
  Saturday: { enabled: true, start: "10:00", end: "16:00" },
  Sunday: { enabled: false, start: "10:00", end: "16:00" },
};

export default function BarberProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, updateProfile } = useAuth();
  const { getBarberBookings } = useBookings();
  const { colors: C } = useAppTheme();
  const { isRTL, t } = useI18n();
  const { showAlert, showConfirm } = useAlert();

  const [availability, setAvailability] = useState<WeeklyAvailability>(DEFAULT_AVAILABILITY);
  const [showAvail, setShowAvail] = useState(false);
  const [bio, setBio] = useState(user?.bio || t("Professional barber with years of experience."));
  const [editingBio, setEditingBio] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(user?.name || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");
  const [editCity, setEditCity] = useState(user?.city || "");
  const [editYearsExperience, setEditYearsExperience] = useState(
    String(user?.yearsExperience ?? 5)
  );
  const [editAvatar, setEditAvatar] = useState<string | undefined>(user?.avatar);
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  const bookings = user ? getBarberBookings(user.id) : [];
  const completedBookings = bookings.filter((b) => b.status === "completed").length;
  const totalEarned = bookings.filter((b) => b.status === "completed").reduce((sum, b) => sum + b.totalPrice, 0);
  const menuItems = [
    {
      icon: "bell",
      label: t("Notifications"),
      description: t("Configure push alerts"),
      onPress: () => router.push("/settings/notifications"),
    },
    {
      icon: "shield",
      label: t("Privacy & Security"),
      description: t("Manage your account"),
      onPress: () => showAlert({ title: t("Privacy & Security"), message: t("Security settings coming soon."), type: "info" }),
    },
    {
      icon: "bar-chart-2",
      label: t("Analytics"),
      description: t("View your performance stats"),
      onPress: () => showAlert({ title: t("Analytics"), message: t("Advanced analytics coming soon."), type: "info" }),
    },
    {
      icon: "help-circle",
      label: t("Help & Support"),
      description: t("Get help or contact us"),
      onPress: () => showAlert({ title: t("Help & Support"), message: t("Contact us at support@halaq.ma"), type: "info" }),
    },
    {
      icon: "star",
      label: t("Rate HALAQ"),
      description: t("Leave us a review"),
      onPress: () => showAlert({ title: t("Rate HALAQ"), message: t("Thank you for your support!"), type: "info" }),
    },
  ];

  function toggleDay(day: string) {
    Haptics.selectionAsync();
    setAvailability((prev) => ({
      ...prev,
      [day]: { ...prev[day], enabled: !prev[day].enabled },
    }));
  }

  async function handleSaveBio() {
    await updateProfile({ bio: bio.trim() });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEditingBio(false);
  }

  function openEdit() {
    setEditName(user?.name || "");
    setEditPhone(user?.phone || "");
    setEditCity(user?.city || "");
    setEditYearsExperience(String(user?.yearsExperience ?? 5));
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
    const parsedYearsExperience = Number.parseInt(editYearsExperience.trim(), 10);
    if (!Number.isFinite(parsedYearsExperience) || parsedYearsExperience < 0 || parsedYearsExperience > 60) {
      showAlert({ title: t("Invalid Experience"), message: t("Please enter valid years of experience."), type: "error" });
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: editName.trim(),
        phone: editPhone.trim() || undefined,
        city: editCity.trim() || undefined,
        yearsExperience: parsedYearsExperience,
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
    showConfirm(
      t("Sign Out"),
      t("Are you sure you want to sign out?"),
      () => {
        performSignOut().catch(() => {
          showAlert({ title: t("Error"), message: t("Could not sign out. Please try again."), type: "error" });
        });
      },
      undefined,
      { confirmText: t("Sign Out"), confirmStyle: "destructive", cancelText: t("Cancel") }
    );
  }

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
            styles.pageTitle,
            {
              color: C.text,
              marginLeft: isRTL ? 0 : 52,
              marginRight: isRTL ? 52 : 0,
            },
          ]}
        >
          {t("My Profile")}
        </Text>

        <LinearGradient colors={["#1A1A2E", "#0F0F23"]} style={styles.profileCard}>
          <View style={styles.profileTopRow}>
            <AppAvatar
              name={user?.name || "Barber"}
              avatarUri={user?.avatar}
              size={60}
              borderRadius={20}
              backgroundColor={user ? getAvatarColor(user.id) : C.accent}
              fontSize={22}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              {user?.city ? (
                <View style={styles.cityRow}>
                  <Feather name="map-pin" size={11} color="#9CA3AF" />
                  <Text style={styles.profileCity}>{user.city}</Text>
                </View>
              ) : null}
              <View style={styles.cityRow}>
                <Feather name="award" size={11} color="#9CA3AF" />
                <Text style={styles.profileCity}>
                  {user?.yearsExperience ?? 5}y {t("Experience")}
                </Text>
              </View>
              <View style={styles.roleBadge}>
                <Feather name="scissors" size={10} color={C.accent} />
                <Text style={[styles.roleText, { color: C.accent }]}>{t("Barber")}</Text>
              </View>
            </View>
            <Pressable
              onPress={openEdit}
              style={({ pressed }) => [styles.editProfileBtn, { backgroundColor: "#ffffff15", opacity: pressed ? 0.7 : 1 }]}
            >
              <Feather name="edit-2" size={15} color="#fff" />
            </Pressable>
          </View>

          <View style={styles.profileStats}>
            <ProfileStat value={completedBookings.toString()} label={t("Cuts Done")} />
            <View style={styles.profileStatDivider} />
            <ProfileStat value={`${totalEarned} MAD`} label={t("Total Earned")} />
            <View style={styles.profileStatDivider} />
            <ProfileStat
              value={typeof user?.rating === "number" ? user.rating.toFixed(1) : "0.0"}
              label={t("Avg Rating")}
            />
          </View>
        </LinearGradient>

        <View style={[styles.bioCard, { backgroundColor: C.surface }]}>
          <View style={styles.bioHeader}>
            <Text style={[styles.bioLabel, { color: C.textSecondary }]}>{t("About Me")}</Text>
            <Pressable
              onPress={editingBio ? handleSaveBio : () => setEditingBio(true)}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <View style={styles.bioEditBtn}>
                <Feather name={editingBio ? "check" : "edit-2"} size={14} color={editingBio ? "#22C55E" : C.accent} />
                <Text style={[styles.bioEditText, { color: editingBio ? "#22C55E" : C.accent }]}>
                  {editingBio ? t("Save") : t("Edit")}
                </Text>
              </View>
            </Pressable>
          </View>
          {editingBio ? (
            <TextInput
              style={[styles.bioInput, { color: C.text, borderColor: C.accent }]}
              value={bio}
              onChangeText={setBio}
              multiline
              selectionColor={C.accent}
              autoFocus
            />
          ) : (
            <Text style={[styles.bioText, { color: C.text }]}>{bio}</Text>
          )}
        </View>

        <Pressable
          onPress={() => setShowAvail(!showAvail)}
          style={[styles.availSection, { backgroundColor: C.surface }]}
        >
          <View style={styles.availHeader}>
            <View style={[styles.availIconBg, { backgroundColor: "#3B82F615" }]}>
              <Ionicons name="calendar-outline" size={18} color="#3B82F6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.availTitle, { color: C.text }]}>{t("Weekly Availability")}</Text>
              <Text style={[styles.availSub, { color: C.textSecondary }]}>
                {t("{count} days active", {
                  count: Object.values(availability).filter((d) => d.enabled).length,
                })}
              </Text>
            </View>
            <Feather name={showAvail ? "chevron-up" : "chevron-down"} size={18} color={C.textTertiary} />
          </View>

          {showAvail && (
            <View style={styles.availDays}>
              {FULL_DAYS.map((day) => {
                const avail = availability[day];
                return (
                  <View key={day} style={styles.dayRow}>
                    <Pressable
                      onPress={() => toggleDay(day)}
                      style={[styles.dayToggle, { backgroundColor: avail.enabled ? C.accent : C.borderLight }]}
                    >
                      <View style={[styles.dayToggleDot, { marginLeft: avail.enabled ? "auto" : 2 }]} />
                    </Pressable>
                    <Text style={[styles.dayName, { color: avail.enabled ? C.text : C.textTertiary }]}>
                      {t(day)}
                    </Text>
                    <Text style={[styles.dayHours, { color: avail.enabled ? C.textSecondary : C.textTertiary }]}>
                      {avail.enabled ? `${avail.start} – ${avail.end}` : "Closed"}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </Pressable>

        <View style={[styles.menuCard, { backgroundColor: C.surface }]}>
          {menuItems.map((item, i) => (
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
              {i < menuItems.length - 1 && (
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

            <View style={styles.modalAvatarSection}>
              <AppAvatar
                name={editName || user?.name || "Barber"}
                avatarUri={editAvatar}
                size={76}
                borderRadius={24}
                backgroundColor={user ? getAvatarColor(user.id) : C.accent}
                fontSize={28}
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
                <Text style={[styles.formLabel, { color: C.textSecondary }]}>{t("City")}</Text>
                <View style={[styles.formInput, { backgroundColor: C.background, borderColor: C.border }]}>
                  <Feather name="map-pin" size={16} color={C.textTertiary} style={{ marginRight: 10 }} />
                  <TextInput
                    style={[styles.formInputText, { color: C.text }]}
                    value={editCity}
                    onChangeText={setEditCity}
                    placeholder="Casablanca, Rabat, Marrakech..."
                    placeholderTextColor={C.textTertiary}
                    selectionColor={C.accent}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: C.textSecondary }]}>{t("Experience")}</Text>
                <View style={[styles.formInput, { backgroundColor: C.background, borderColor: C.border }]}>
                  <Feather name="award" size={16} color={C.textTertiary} style={{ marginRight: 10 }} />
                  <TextInput
                    style={[styles.formInputText, { color: C.text }]}
                    value={editYearsExperience}
                    onChangeText={setEditYearsExperience}
                    placeholder="5"
                    placeholderTextColor={C.textTertiary}
                    selectionColor={C.accent}
                    keyboardType="number-pad"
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

function ProfileStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.profileStatItem}>
      <Text style={styles.profileStatValue}>{value}</Text>
      <Text style={styles.profileStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  profileCard: { borderRadius: 20, padding: 20, gap: 18 },
  profileTopRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  profileAvatar: { width: 60, height: 60, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  profileAvatarText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 22 },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17, color: "#F9FAFB", fontFamily: "Inter_700Bold" },
  profileEmail: { fontSize: 12, color: "#9CA3AF", fontFamily: "Inter_400Regular" },
  cityRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 1 },
  profileCity: { fontSize: 11, color: "#9CA3AF", fontFamily: "Inter_400Regular" },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", marginTop: 3 },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  editProfileBtn: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  profileStats: { flexDirection: "row", alignItems: "center" },
  profileStatItem: { flex: 1, alignItems: "center", gap: 3 },
  profileStatValue: { fontSize: 15, color: "#F9FAFB", fontFamily: "Inter_700Bold" },
  profileStatLabel: { fontSize: 11, color: "#9CA3AF", fontFamily: "Inter_400Regular" },
  profileStatDivider: { width: 1, height: 30, backgroundColor: "#374151" },
  bioCard: { padding: 16, borderRadius: 16, gap: 10 },
  bioHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bioLabel: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.5 },
  bioEditBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  bioEditText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  bioText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  bioInput: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 10,
    minHeight: 80,
    textAlignVertical: "top",
  },
  availSection: { borderRadius: 16, overflow: "hidden" },
  availHeader: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  availIconBg: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  availTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  availSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  availDays: { paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  dayRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  dayToggle: {
    width: 40,
    height: 22,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    padding: 2,
  },
  dayToggleDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#fff" },
  dayName: { width: 32, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  dayHours: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  menuCard: { borderRadius: 18, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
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
    gap: 18,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalAvatarSection: { alignItems: "center", gap: 12 },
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
  form: { gap: 14 },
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
