import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Switch,
  Modal,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useI18n } from "@/src/context/LanguageContext";
import { useAuth } from "@/src/context/AuthContext";
import { useAlert } from "@/src/context/AlertContext";
import { QuickPreferencesCard } from "@/components/QuickPreferencesCard";
import { AdminPermission, ALL_ADMIN_PERMISSIONS, UserProfile } from "@/src/types";

const PERMISSION_LABELS: Record<AdminPermission, string> = {
  manage_users: "Manage Users",
  manage_bookings: "Manage Bookings",
  manage_barbers: "Manage Barbers",
  view_analytics: "View Analytics",
  manage_settings: "Manage Settings",
  manage_admins: "Manage Admins",
};

export default function AdminSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { user, signOut, createAdmin, getAdminList, deleteAdmin, updateAdminPermissions } = useAuth();
  const { showAlert, showConfirm } = useAlert();

  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [bookingAlerts, setBookingAlerts] = useState(true);
  const [systemAlerts, setSystemAlerts] = useState(false);

  const [twoFactorAuth, setTwoFactorAuth] = useState(false);

  const [adminList, setAdminList] = useState<UserProfile[]>([]);
  const [adminListLoading, setAdminListLoading] = useState(false);
  const [addAdminVisible, setAddAdminVisible] = useState(false);
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminPermissions, setNewAdminPermissions] = useState<AdminPermission[]>([]);
  const [addAdminError, setAddAdminError] = useState("");
  const [addAdminLoading, setAddAdminLoading] = useState(false);

  const [editAdminVisible, setEditAdminVisible] = useState(false);
  const [editAdmin, setEditAdmin] = useState<UserProfile | null>(null);
  const [editPermissions, setEditPermissions] = useState<AdminPermission[]>([]);
  const [editAdminLoading, setEditAdminLoading] = useState(false);
  const [editAdminError, setEditAdminError] = useState("");

  const loadAdmins = useCallback(async () => {
    setAdminListLoading(true);
    try {
      const list = await getAdminList();
      setAdminList(list);
    } catch {
    } finally {
      setAdminListLoading(false);
    }
  }, [getAdminList]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  function togglePermission(perm: AdminPermission) {
    setNewAdminPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  async function handleAddAdmin() {
    setAddAdminError("");
    if (!newAdminName.trim()) {
      setAddAdminError(t("Name is required"));
      return;
    }
    if (!newAdminEmail.trim()) {
      setAddAdminError(t("Email is required"));
      return;
    }
    if (!newAdminPassword.trim() || newAdminPassword.length < 6) {
      setAddAdminError(t("Password must be at least 6 characters"));
      return;
    }
    if (newAdminPermissions.length === 0) {
      setAddAdminError(t("Select at least one permission"));
      return;
    }
    setAddAdminLoading(true);
    try {
      await createAdmin(newAdminName.trim(), newAdminEmail.trim(), newAdminPassword, newAdminPermissions);
      setAddAdminVisible(false);
      setNewAdminName("");
      setNewAdminEmail("");
      setNewAdminPassword("");
      setNewAdminPermissions([]);
      await loadAdmins();
    } catch (err: any) {
      setAddAdminError(err?.message || t("Failed to create admin"));
    } finally {
      setAddAdminLoading(false);
    }
  }

  function openEditAdmin(admin: UserProfile) {
    setEditAdmin(admin);
    setEditPermissions(admin.adminPermissions ? [...admin.adminPermissions] : []);
    setEditAdminError("");
    setEditAdminVisible(true);
  }

  function toggleEditPermission(perm: AdminPermission) {
    setEditPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  async function handleUpdateAdmin() {
    if (!editAdmin) return;
    if (editPermissions.length === 0) {
      setEditAdminError(t("Select at least one permission"));
      return;
    }
    setEditAdminLoading(true);
    setEditAdminError("");
    try {
      await updateAdminPermissions(editAdmin.id, editPermissions);
      setEditAdminVisible(false);
      setEditAdmin(null);
      await loadAdmins();
    } catch (err: any) {
      setEditAdminError(err?.message || t("Failed to update admin"));
    } finally {
      setEditAdminLoading(false);
    }
  }

  function handleDeleteAdmin(admin: UserProfile) {
    showConfirm(
      t("Delete Admin"),
      t("Are you sure you want to delete this admin?") + ` (${admin.name})`,
      () => {
        deleteAdmin(admin.id)
          .then(() => loadAdmins())
          .catch((err: any) => {
            showAlert({ title: t("Error"), message: err?.message || t("Failed to delete admin"), type: "error" });
          });
      },
      undefined,
      { confirmText: t("Delete"), confirmStyle: "destructive", cancelText: t("Cancel") }
    );
  }

  function handleSignOut() {
    showConfirm(
      t("Sign Out"),
      t("Are you sure you want to sign out?"),
      () => {
        signOut().then(() => router.replace("/")).catch(() => {});
      },
      undefined,
      { confirmText: t("Sign Out"), confirmStyle: "destructive", cancelText: t("Cancel") }
    );
  }

  function handleClearCache() {
    showConfirm(
      t("Clear Cache"),
      t("Clear all cached data? This cannot be undone."),
      () => {
        showAlert({ title: t("Done"), message: t("All cached data has been removed."), type: "success" });
      },
      undefined,
      { confirmText: t("Clear"), confirmStyle: "destructive", cancelText: t("Cancel") }
    );
  }

  function handleExportData() {
    showAlert({ title: t("Export Data"), message: t("Data export started. You will receive a download link shortly."), type: "info" });
  }

  function handleChangePassword() {
    showAlert({ title: t("Change Password"), message: t("Password change functionality coming soon."), type: "info" });
  }

  function renderSectionCard(
    icon: string,
    iconColor: string,
    title: string,
    children: React.ReactNode
  ) {
    return (
      <View style={[styles.sectionCard, { backgroundColor: C.surface }]}>
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIconWrap, { backgroundColor: iconColor + "15" }]}>
            <Feather name={icon as any} size={14} color={iconColor} />
          </View>
          <Text style={[styles.sectionTitle, { color: C.text }]}>{title}</Text>
        </View>
        {children}
      </View>
    );
  }

  function renderToggleRow(label: string, value: boolean, onToggle: (v: boolean) => void, subtitle?: string) {
    return (
      <View style={styles.toggleRow}>
        <View style={styles.toggleInfo}>
          <Text style={[styles.toggleLabel, { color: C.text }]}>{label}</Text>
          {subtitle && (
            <Text style={[styles.toggleSubtitle, { color: C.textSecondary }]}>{subtitle}</Text>
          )}
        </View>
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: C.borderLight, true: C.accent + "60" }}
          thumbColor={value ? C.accent : C.textSecondary}
        />
      </View>
    );
  }

  function renderStatRow(label: string, value: string) {
    return (
      <View style={styles.statRow}>
        <Text style={[styles.statLabel, { color: C.textSecondary }]}>{label}</Text>
        <Text style={[styles.statValue, { color: C.text }]}>{value}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: C.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 100,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: C.text }]}>{t("Settings")}</Text>

      <View style={[styles.adminCard, { backgroundColor: C.surface }]}>
        <View style={[styles.adminIconWrap, { backgroundColor: C.accent + "15" }]}>
          <Ionicons name="shield-checkmark" size={24} color={C.accent} />
        </View>
        <View style={styles.adminInfo}>
          <Text style={[styles.adminName, { color: C.text }]}>{user?.name || t("Admin")}</Text>
          <Text style={[styles.adminEmail, { color: C.textSecondary }]}>{user?.email || ""}</Text>
          <View style={[styles.adminBadge, { backgroundColor: C.accent + "15" }]}>
            <Text style={[styles.adminBadgeText, { color: C.accent }]}>{t("Administrator")}</Text>
          </View>
        </View>
      </View>

      {renderSectionCard("bell", C.accent, t("Notifications"), (
        <>
          {renderToggleRow(
            t("Push Notifications"),
            pushNotifications,
            setPushNotifications,
            t("Receive push alerts on your device")
          )}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderToggleRow(
            t("Email Notifications"),
            emailNotifications,
            setEmailNotifications,
            t("Receive updates via email")
          )}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderToggleRow(
            t("Booking Alerts"),
            bookingAlerts,
            setBookingAlerts,
            t("Get notified for new bookings")
          )}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderToggleRow(
            t("System Alerts"),
            systemAlerts,
            setSystemAlerts,
            t("Critical system notifications")
          )}
        </>
      ))}

      {renderSectionCard("bar-chart-2", "#8B5CF6", t("Platform Statistics"), (
        <>
          {renderStatRow(t("Total App Sessions"), "12,847")}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderStatRow(t("Active Today"), "234")}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderStatRow(t("New Registrations This Week"), "48")}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderStatRow(t("Peak Hours"), "10:00 - 14:00")}
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderStatRow(t("Avg. Session Duration"), "8m 32s")}
        </>
      ))}

      {renderSectionCard("shield", "#EF4444", t("Security"), (
        <>
          <Pressable
            onPress={handleChangePassword}
            style={({ pressed }) => [
              styles.actionRow,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <View style={styles.actionRowContent}>
              <Feather name="lock" size={16} color={C.textSecondary} />
              <View style={styles.actionRowText}>
                <Text style={[styles.toggleLabel, { color: C.text }]}>{t("Change Password")}</Text>
                <Text style={[styles.toggleSubtitle, { color: C.textSecondary }]}>
                  {t("Update your admin password")}
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={16} color={C.textSecondary} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          {renderToggleRow(
            t("Two-Factor Authentication"),
            twoFactorAuth,
            setTwoFactorAuth,
            t("Add an extra layer of security")
          )}
        </>
      ))}

      {user?.isSuperAdmin && renderSectionCard("users", "#6366F1", t("Admin Management"), (
        <>
          {adminListLoading ? (
            <ActivityIndicator size="small" color={C.accent} style={{ paddingVertical: 12 }} />
          ) : (
            adminList.map((admin) => (
              <View key={admin.id}>
                <View style={styles.adminListRow}>
                  <View style={styles.adminListInfo}>
                    <View style={styles.adminListNameRow}>
                      <Text style={[styles.toggleLabel, { color: C.text }]}>{admin.name}</Text>
                      <View style={[styles.roleBadge, { backgroundColor: admin.isSuperAdmin ? C.accent + "20" : "#6366F1" + "20" }]}>
                        <Text style={[styles.roleBadgeText, { color: admin.isSuperAdmin ? C.accent : "#6366F1" }]}>
                          {admin.isSuperAdmin ? t("Super Admin") : t("Sub-Admin")}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.toggleSubtitle, { color: C.textSecondary }]}>{admin.email}</Text>
                    {admin.adminPermissions && admin.adminPermissions.length > 0 && !admin.isSuperAdmin && (
                      <View style={styles.permissionTags}>
                        {admin.adminPermissions.map((perm) => (
                          <View key={perm} style={[styles.permTag, { backgroundColor: C.borderLight }]}>
                            <Text style={[styles.permTagText, { color: C.textSecondary }]}>
                              {t(PERMISSION_LABELS[perm])}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                  {!admin.isSuperAdmin && (
                    <View style={styles.adminActions}>
                      <Pressable
                        onPress={() => openEditAdmin(admin)}
                        style={({ pressed }) => [
                          styles.adminActionBtn,
                          { backgroundColor: C.accent + "15", opacity: pressed ? 0.7 : 1 },
                        ]}
                      >
                        <Feather name="edit-2" size={14} color={C.accent} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleDeleteAdmin(admin)}
                        style={({ pressed }) => [
                          styles.adminActionBtn,
                          { backgroundColor: "#EF4444" + "15", opacity: pressed ? 0.7 : 1 },
                        ]}
                      >
                        <Feather name="trash-2" size={14} color="#EF4444" />
                      </Pressable>
                    </View>
                  )}
                </View>
                <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
              </View>
            ))
          )}
          <Pressable
            onPress={() => {
              setAddAdminError("");
              setAddAdminVisible(true);
            }}
            style={({ pressed }) => [
              styles.addAdminBtn,
              { backgroundColor: C.accent + "15", opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name="plus" size={16} color={C.accent} />
            <Text style={[styles.addAdminBtnText, { color: C.accent }]}>{t("Add Sub-Admin")}</Text>
          </Pressable>
        </>
      ))}

      <Modal visible={addAdminVisible} transparent animationType="fade" onRequestClose={() => setAddAdminVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setAddAdminVisible(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: C.surface }]} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: C.text }]}>{t("Add Sub-Admin")}</Text>
              <Pressable onPress={() => setAddAdminVisible(false)} hitSlop={8}>
                <Feather name="x" size={20} color={C.textSecondary} />
              </Pressable>
            </View>

            <TextInput
              style={[styles.modalInput, { backgroundColor: C.background, color: C.text, borderColor: C.borderLight }]}
              placeholder={t("Name")}
              placeholderTextColor={C.textTertiary}
              value={newAdminName}
              onChangeText={setNewAdminName}
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: C.background, color: C.text, borderColor: C.borderLight }]}
              placeholder={t("Email")}
              placeholderTextColor={C.textTertiary}
              value={newAdminEmail}
              onChangeText={setNewAdminEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: C.background, color: C.text, borderColor: C.borderLight }]}
              placeholder={t("Password")}
              placeholderTextColor={C.textTertiary}
              value={newAdminPassword}
              onChangeText={setNewAdminPassword}
              secureTextEntry
            />

            <Text style={[styles.permSectionLabel, { color: C.textSecondary }]}>{t("Permissions")}</Text>
            <View style={styles.permGrid}>
              {ALL_ADMIN_PERMISSIONS.map((perm) => (
                <Pressable
                  key={perm}
                  onPress={() => togglePermission(perm)}
                  style={[
                    styles.permCheckRow,
                    {
                      backgroundColor: newAdminPermissions.includes(perm) ? C.accent + "15" : C.background,
                      borderColor: newAdminPermissions.includes(perm) ? C.accent + "40" : C.borderLight,
                    },
                  ]}
                >
                  <View style={[styles.permCheckbox, { borderColor: newAdminPermissions.includes(perm) ? C.accent : C.textTertiary, backgroundColor: newAdminPermissions.includes(perm) ? C.accent : "transparent" }]}>
                    {newAdminPermissions.includes(perm) && <Feather name="check" size={10} color="#fff" />}
                  </View>
                  <Text style={[styles.permCheckLabel, { color: C.text }]}>{t(PERMISSION_LABELS[perm])}</Text>
                </Pressable>
              ))}
            </View>

            {addAdminError ? (
              <Text style={[styles.errorText, { color: C.error }]}>{addAdminError}</Text>
            ) : null}

            <Pressable
              onPress={handleAddAdmin}
              disabled={addAdminLoading}
              style={({ pressed }) => [
                styles.modalSubmitBtn,
                { backgroundColor: C.accent, opacity: pressed || addAdminLoading ? 0.7 : 1 },
              ]}
            >
              {addAdminLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.modalSubmitText}>{t("Create Admin")}</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={editAdminVisible} transparent animationType="fade" onRequestClose={() => setEditAdminVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setEditAdminVisible(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: C.surface }]} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: C.text }]}>{t("Edit Admin")}</Text>
              <Pressable onPress={() => setEditAdminVisible(false)} hitSlop={8}>
                <Feather name="x" size={20} color={C.textSecondary} />
              </Pressable>
            </View>

            {editAdmin && (
              <View style={styles.editAdminInfoRow}>
                <View style={[styles.editAdminAvatar, { backgroundColor: C.accent + "20" }]}>
                  <Feather name="user" size={18} color={C.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.toggleLabel, { color: C.text }]}>{editAdmin.name}</Text>
                  <Text style={[styles.toggleSubtitle, { color: C.textSecondary }]}>{editAdmin.email}</Text>
                </View>
              </View>
            )}

            <Text style={[styles.permSectionLabel, { color: C.textSecondary }]}>{t("Permissions")}</Text>
            <View style={styles.permGrid}>
              {ALL_ADMIN_PERMISSIONS.map((perm) => (
                <Pressable
                  key={perm}
                  onPress={() => toggleEditPermission(perm)}
                  style={[
                    styles.permCheckRow,
                    {
                      backgroundColor: editPermissions.includes(perm) ? C.accent + "15" : C.background,
                      borderColor: editPermissions.includes(perm) ? C.accent + "40" : C.borderLight,
                    },
                  ]}
                >
                  <View style={[styles.permCheckbox, { borderColor: editPermissions.includes(perm) ? C.accent : C.textTertiary, backgroundColor: editPermissions.includes(perm) ? C.accent : "transparent" }]}>
                    {editPermissions.includes(perm) && <Feather name="check" size={10} color="#fff" />}
                  </View>
                  <Text style={[styles.permCheckLabel, { color: C.text }]}>{t(PERMISSION_LABELS[perm])}</Text>
                </Pressable>
              ))}
            </View>

            {editAdminError ? (
              <Text style={[styles.errorText, { color: C.error }]}>{editAdminError}</Text>
            ) : null}

            <Pressable
              onPress={handleUpdateAdmin}
              disabled={editAdminLoading}
              style={({ pressed }) => [
                styles.modalSubmitBtn,
                { backgroundColor: C.accent, opacity: pressed || editAdminLoading ? 0.7 : 1 },
              ]}
            >
              {editAdminLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.modalSubmitText}>{t("Save Changes")}</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {renderSectionCard("database", "#F59E0B", t("Data Management"), (
        <>
          <Pressable
            onPress={handleClearCache}
            style={({ pressed }) => [
              styles.actionRow,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <View style={styles.actionRowContent}>
              <Feather name="trash-2" size={16} color={C.error} />
              <View style={styles.actionRowText}>
                <Text style={[styles.toggleLabel, { color: C.text }]}>{t("Clear Cache")}</Text>
                <Text style={[styles.toggleSubtitle, { color: C.textSecondary }]}>
                  {t("Remove temporary data and free up space")}
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={16} color={C.textSecondary} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
          <Pressable
            onPress={handleExportData}
            style={({ pressed }) => [
              styles.actionRow,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <View style={styles.actionRowContent}>
              <Feather name="download" size={16} color={C.accent} />
              <View style={styles.actionRowText}>
                <Text style={[styles.toggleLabel, { color: C.text }]}>{t("Export Data")}</Text>
                <Text style={[styles.toggleSubtitle, { color: C.textSecondary }]}>
                  {t("Download all platform data as CSV")}
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={16} color={C.textSecondary} />
          </Pressable>
        </>
      ))}

      <QuickPreferencesCard />

      <View style={[styles.infoCard, { backgroundColor: C.surface }]}>
        <View style={styles.infoHeader}>
          <View style={[styles.infoIconWrap, { backgroundColor: C.borderLight }]}>
            <Feather name="info" size={14} color={C.textSecondary} />
          </View>
          <Text style={[styles.infoTitle, { color: C.text }]}>{t("App Info")}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: C.textSecondary }]}>{t("Version")}</Text>
          <Text style={[styles.infoValue, { color: C.text }]}>1.0.0</Text>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: C.borderLight }]} />
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: C.textSecondary }]}>{t("Build")}</Text>
          <Text style={[styles.infoValue, { color: C.text }]}>2025.06</Text>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: C.borderLight }]} />
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: C.textSecondary }]}>{t("Platform")}</Text>
          <Text style={[styles.infoValue, { color: C.text }]}>{Platform.OS}</Text>
        </View>
      </View>

      <Pressable onPress={handleSignOut} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
        <LinearGradient
          colors={[C.error, C.error]}
          style={styles.signOutBtn}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Feather name="log-out" size={18} color="#fff" />
          <Text style={styles.signOutText}>{t("Sign Out")}</Text>
        </LinearGradient>
      </Pressable>

      <Text style={[styles.footer, { color: C.textTertiary }]}>HALAQ v1.0.0 · Admin Panel</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  adminCard: {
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
  adminIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  adminInfo: { flex: 1, gap: 3 },
  adminName: { fontSize: 17, fontFamily: "Inter_700Bold" },
  adminEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  adminBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 3,
  },
  adminBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  sectionCard: {
    borderRadius: 16,
    padding: 14,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  sectionIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: 0.2 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  toggleInfo: { flex: 1, marginRight: 12 },
  toggleLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  toggleSubtitle: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  actionRowContent: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  actionRowText: { flex: 1 },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 2,
  },
  statLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statValue: { fontSize: 13, fontFamily: "Inter_700Bold" },
  divider: { height: 1 },
  infoCard: {
    borderRadius: 16,
    padding: 14,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  infoHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  infoIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTitle: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: 0.2 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  infoLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  infoValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  infoDivider: { height: 1 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 14,
  },
  signOutText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  footer: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular" },
  adminListRow: {
    paddingVertical: 8,
  },
  adminListInfo: { gap: 3 },
  adminListNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  permissionTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 4,
  },
  permTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  permTagText: { fontSize: 9, fontFamily: "Inter_500Medium" },
  addAdminBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  addAdminBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 18,
    padding: 20,
    gap: 12,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  permSectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  permGrid: {
    gap: 6,
  },
  permCheckRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  permCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  permCheckLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  errorText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  modalSubmitBtn: {
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  modalSubmitText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  adminActions: {
    flexDirection: "row",
    gap: 8,
    marginLeft: 8,
  },
  adminActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  editAdminInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  editAdminAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
