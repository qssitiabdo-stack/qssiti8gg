import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
import { useAuth } from "@/src/context/AuthContext";
import { Service } from "@/src/types";
import { generateId } from "@/src/data/seed";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAlert } from "@/src/context/AlertContext";
import {
  canUseRemoteDatabase,
  deleteBarberServiceInDb,
  fetchServicesForBarberFromDb,
  parseServiceRowFromRealtime,
  REMOTE_SERVICES_TABLE,
  upsertBarberServiceInDb,
} from "@/src/services/supabaseDataService";
import { getSupabaseRealtimeClient } from "@/src/lib/supabase";

const DEFAULT_SERVICES: Service[] = [
  { id: "default-1", barberId: "my-barber", name: "Haircut", description: "Classic scissor cut", duration: 30, price: 80 },
  { id: "default-2", barberId: "my-barber", name: "Beard Trim", description: "Shape and clean beard", duration: 20, price: 50 },
  { id: "default-3", barberId: "my-barber", name: "Fade", description: "Skin to desired length", duration: 45, price: 120 },
];

export default function ServicesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { showAlert, showConfirm } = useAlert();

  const [services, setServices] = useState<Service[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editService, setEditService] = useState<Service | null>(null);

  const [form, setForm] = useState({ name: "", description: "", duration: "", price: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    async function loadServices() {
      if (!canUseRemoteDatabase()) {
        setServices(
          DEFAULT_SERVICES.map((service) => ({
            ...service,
            barberId: user.id,
          }))
        );
        return;
      }

      const remoteServices = await fetchServicesForBarberFromDb(user.id);
      if (cancelled) return;
      setServices(remoteServices ?? []);
    }

    loadServices();

    if (!canUseRemoteDatabase()) {
      return () => {
        cancelled = true;
      };
    }

    const client = getSupabaseRealtimeClient();
    if (!client) {
      return () => {
        cancelled = true;
      };
    }

    const channel: RealtimeChannel = client
      .channel(`barber-services-live:${user.id}:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_SERVICES_TABLE,
          filter: `barber_id=eq.${user.id}`,
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === "DELETE") {
            const oldRow = (payload.old ?? {}) as Record<string, unknown>;
            const serviceId = typeof oldRow.id === "string" ? oldRow.id : null;
            if (!serviceId) return;
            setServices((current) => current.filter((service) => service.id !== serviceId));
            return;
          }

          const nextService = parseServiceRowFromRealtime(
            (payload.new ?? {}) as Record<string, unknown>
          );
          if (!nextService) return;
          setServices((current) => {
            const index = current.findIndex((service) => service.id === nextService.id);
            if (index === -1) return [...current, nextService];
            const next = [...current];
            next[index] = nextService;
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      client.removeChannel(channel);
    };
  }, [user?.id]);

  async function handleSave() {
    if (!validate()) return;
    if (!user?.id) {
      showAlert({ title: t("Error"), message: t("Please sign in again."), type: "error" });
      return;
    }
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const barberId = user.id;
    const nextService: Service = editService
      ? {
          ...editService,
          barberId,
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          duration: Number(form.duration),
          price: Number(form.price),
        }
      : {
          id: generateId(),
          barberId,
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          duration: Number(form.duration),
          price: Number(form.price),
        };

    const previousServices = services;
    if (editService) {
      setServices((prev) =>
        prev.map((s) =>
          s.id === editService.id
            ? nextService
            : s
        )
      );
    } else {
      setServices((prev) => [...prev, nextService]);
    }
    setModalVisible(false);

    if (!canUseRemoteDatabase()) return;

    const saved = await upsertBarberServiceInDb(nextService);
    if (!saved) {
      setServices(previousServices);
      showAlert({ title: t("Error"), message: t("Failed to save service. Please try again."), type: "error" });
      return;
    }

    setServices((current) => {
      const index = current.findIndex((service) => service.id === saved.id);
      if (index === -1) return [...current, saved];
      const next = [...current];
      next[index] = saved;
      return next;
    });
  }

  function openAdd() {
    setEditService(null);
    setForm({ name: "", description: "", duration: "", price: "" });
    setFormErrors({});
    setModalVisible(true);
  }

  function openEdit(service: Service) {
    setEditService(service);
    setForm({
      name: service.name,
      description: service.description || "",
      duration: service.duration.toString(),
      price: service.price.toString(),
    });
    setFormErrors({});
    setModalVisible(true);
  }

  function validate() {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = t("Service name is required");
    if (!form.duration || isNaN(Number(form.duration)) || Number(form.duration) <= 0)
      errors.duration = t("Enter a valid duration");
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0)
      errors.price = t("Enter a valid price");
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleDelete(service: Service) {
    showConfirm(
      t("Delete Service"),
      t("Remove \"{serviceName}\" from your services?", { serviceName: service.name }),
      async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const previousServices = services;
        setServices((prev) => prev.filter((s) => s.id !== service.id));

        if (!canUseRemoteDatabase() || !user) return;
        const isDeleted = await deleteBarberServiceInDb({
          serviceId: service.id,
          barberId: user.id,
        });
        if (!isDeleted) {
          setServices(previousServices);
          showAlert({ title: t("Error"), message: t("Failed to delete service. Please try again."), type: "error" });
        }
      },
      undefined,
      { confirmText: t("Delete"), confirmStyle: "destructive", cancelText: t("Cancel") }
    );
  }

  const totalRevenuePotential = services.reduce((sum, s) => sum + s.price, 0);

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
            backgroundColor: C.background,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerTitle, { color: C.text }]}>{t("My Services")}</Text>
            <Text style={[styles.headerSub, { color: C.textSecondary }]}>
              {services.length} service{services.length !== 1 ? "s" : ""} · {totalRevenuePotential} MAD potential
            </Text>
          </View>
          <Pressable
            onPress={openAdd}
            style={({ pressed }) => [styles.addBtn, { opacity: pressed ? 0.8 : 1 }]}
          >
            <LinearGradient colors={[C.accentGradientStart, C.accentGradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtnGradient}>
              <Feather name="plus" size={18} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Pressable
            onPress={openAdd}
            style={[styles.emptyAdd, { backgroundColor: C.surface, borderColor: C.border }]}
          >
            <Feather name="plus-circle" size={40} color={C.accent} />
            <Text style={[styles.emptyAddTitle, { color: C.text }]}>{t("Add your first service")}</Text>
            <Text style={[styles.emptyAddDesc, { color: C.textSecondary }]}>
              {t("Let clients know what you offer")}
            </Text>
          </Pressable>
        }
        renderItem={({ item }) => (
          <ServiceCard
            service={item}
            onEdit={() => openEdit(item)}
            onDelete={() => handleDelete(item)}
            C={C}
          />
        )}
      />

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setModalVisible(false)} />
          <View style={[styles.modalSheet, { backgroundColor: C.surface }]}>
            <View style={styles.modalHandle} />
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: C.text }]}>
                    {editService ? t("Edit Service") : t("New Service")}
                  </Text>
                  <Pressable onPress={() => setModalVisible(false)}>
                    <Feather name="x" size={22} color={C.textSecondary} />
                  </Pressable>
                </View>

                <FormField
                  label={t("Service Name")}
                  value={form.name}
                  onChangeText={(t) => { setForm((f) => ({ ...f, name: t })); setFormErrors((e) => ({ ...e, name: "" })); }}
                  placeholder="e.g. Skin Fade, Beard Trim"
                  error={formErrors.name}
                  C={C}
                />

                <FormField
                  label={t("Description (optional)")}
                  value={form.description}
                  onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
                  placeholder="Brief description of the service"
                  C={C}
                  multiline
                />

                <View style={styles.formRow}>
                  <View style={{ flex: 1 }}>
                    <FormField
                      label={t("Duration (min)")}
                      value={form.duration}
                      onChangeText={(t) => { setForm((f) => ({ ...f, duration: t })); setFormErrors((e) => ({ ...e, duration: "" })); }}
                      placeholder="30"
                      keyboardType="numeric"
                      error={formErrors.duration}
                      C={C}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <FormField
                      label={t("Price (MAD)")}
                      value={form.price}
                      onChangeText={(t) => { setForm((f) => ({ ...f, price: t })); setFormErrors((e) => ({ ...e, price: "" })); }}
                      placeholder="100"
                      keyboardType="numeric"
                      error={formErrors.price}
                      C={C}
                    />
                  </View>
                </View>

                <Pressable
                  onPress={handleSave}
                  style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.9 : 1 }]}
                >
                  <LinearGradient colors={[C.accentGradientStart, C.accentGradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveBtnGradient}>
                    <Text style={styles.saveBtnText}>{editService ? t("Update Service") : t("Add Service")}</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function ServiceCard({
  service,
  onEdit,
  onDelete,
  C,
}: {
  service: Service;
  onEdit: () => void;
  onDelete: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();

  return (
    <View style={[styles.serviceCard, { backgroundColor: C.surface }]}>
      <View style={styles.serviceLeft}>
        <View style={[styles.serviceIconBg, { backgroundColor: C.accent + "15" }]}>
          <Feather name="scissors" size={16} color={C.accent} />
        </View>
        <View style={styles.serviceInfo}>
          <Text style={[styles.serviceName, { color: C.text }]}>{t(service.name)}</Text>
          {service.description && (
            <Text style={[styles.serviceDesc, { color: C.textSecondary }]} numberOfLines={1}>
              {t(service.description)}
            </Text>
          )}
          <View style={styles.serviceMeta}>
            <Ionicons name="time-outline" size={11} color={C.textTertiary} />
            <Text style={[styles.serviceDuration, { color: C.textSecondary }]}>{service.duration} {t("min")}</Text>
          </View>
        </View>
      </View>

      <View style={styles.serviceRight}>
        <Text style={[styles.servicePrice, { color: C.accent }]}>{service.price} MAD</Text>
        <View style={styles.serviceActions}>
          <Pressable
            onPress={onEdit}
            style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.6 : 1, backgroundColor: "#3B82F615" }]}
          >
            <Feather name="edit-2" size={13} color="#3B82F6" />
          </Pressable>
          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.6 : 1, backgroundColor: "#EF444415" }]}
          >
            <Feather name="trash-2" size={13} color="#EF4444" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function FormField({
  label,
  error,
  C,
  multiline,
  ...props
}: {
  label: string;
  error?: string;
  C: (typeof Colors)["light"];
  multiline?: boolean;
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.formField}>
      <Text style={[styles.formLabel, { color: C.textSecondary }]}>{label}</Text>
      <TextInput
        style={[
          styles.formInput,
          { color: C.text, backgroundColor: C.background, borderColor: error ? "#EF4444" : C.border },
          multiline && { height: 72, textAlignVertical: "top" },
        ]}
        placeholderTextColor={C.textTertiary}
        selectionColor={C.accent}
        multiline={multiline}
        {...props}
      />
      {error && <Text style={styles.formError}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  addBtn: { borderRadius: 12, overflow: "hidden" },
  addBtnGradient: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  serviceLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  serviceIconBg: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  serviceInfo: { flex: 1, gap: 2 },
  serviceName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  serviceDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  serviceMeta: { flexDirection: "row", alignItems: "center", gap: 3 },
  serviceDuration: { fontSize: 11, fontFamily: "Inter_400Regular" },
  serviceRight: { alignItems: "flex-end", gap: 8 },
  servicePrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  serviceActions: { flexDirection: "row", gap: 6 },
  actionBtn: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  emptyAdd: {
    alignItems: "center",
    gap: 10,
    padding: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: "dashed",
  },
  emptyAddTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptyAddDesc: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  modalContent: { padding: 20, gap: 16 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  formField: { gap: 6 },
  formLabel: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.4 },
  formInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  formError: { fontSize: 12, color: "#EF4444", fontFamily: "Inter_400Regular" },
  formRow: { flexDirection: "row", gap: 12 },
  saveBtn: { borderRadius: 14, overflow: "hidden", marginTop: 4 },
  saveBtnGradient: { paddingVertical: 16, alignItems: "center" },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
