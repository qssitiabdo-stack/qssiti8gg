import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  TextInput,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useBookings } from "@/src/context/BookingContext";
import { useAuth } from "@/src/context/AuthContext";
import { getInitials, getAvatarColor } from "@/src/data/seed";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAlert } from "@/src/context/AlertContext";
import { useBarberCatalog } from "@/src/hooks/useBarberCatalog";
import { AppAvatar } from "@/components/AppAvatar";
import { Review } from "@/src/types";
import {
  canUseRemoteDatabase,
  deleteBarberReviewInDb,
  submitBarberReviewInDb,
} from "@/src/services/supabaseDataService";
import { emitReviewSync } from "@/src/services/reviewSyncBus";
import { getLocale } from "@/src/lib/localization";

const TABS = ["Services", "Reviews", "About"];

function formatReviewDate(createdAt: string, locale: string) {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default function BarberProfileScreen() {
  const { id, tab, rate } = useLocalSearchParams<{ id: string; tab?: string; rate?: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, getClientBookings } = useBookings();
  const { getBarberById, isLoadingCatalog } = useBarberCatalog();
  const { colors: C } = useAppTheme();
  const { showAlert } = useAlert();
  const { t, language } = useI18n();
  const [activeTab, setActiveTab] = useState(0);
  const [isReviewModalVisible, setIsReviewModalVisible] = useState(false);
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [selectedReviewForOptions, setSelectedReviewForOptions] = useState<Review | null>(null);
  const handledRateIntentRef = useRef(false);

  useEffect(() => {
    if (tab === "reviews") {
      setActiveTab(1);
      return;
    }
    if (tab === "about") {
      setActiveTab(2);
      return;
    }
    if (tab === "services") {
      setActiveTab(0);
    }
  }, [tab]);

  const barber = getBarberById(id);
  const clientCompletedBooking = useMemo(() => {
    if (!barber || user?.role !== "client" || !user?.id) return null;
    return getClientBookings(user.id)
      .filter((booking) => booking.barberId === barber.id && booking.status === "completed")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  }, [barber, getClientBookings, user?.id, user?.role]);
  const clientExistingReview = useMemo(() => {
    if (!barber || user?.role !== "client" || !user?.id) return null;
    return barber.reviews.find((review) => review.clientId === user.id) ?? null;
  }, [barber, user?.id, user?.role]);
  const reviewLocale = useMemo(() => getLocale(language), [language]);

  const openReviewComposer = useCallback(() => {
    if (user?.role !== "client") return;
    if (!clientCompletedBooking) {
      showAlert({ title: t("Rate Barber"), message: t("You can rate this barber after a completed booking."), type: "info" });
      return;
    }
    setActiveTab(1);
    setReviewBookingId(clientCompletedBooking.id);
    setSelectedRating(clientExistingReview?.rating ?? 0);
    setReviewComment(clientExistingReview?.comment ?? "");
    setIsReviewModalVisible(true);
  }, [clientCompletedBooking, clientExistingReview?.comment, clientExistingReview?.rating, showAlert, t, user?.role]);

  useEffect(() => {
    handledRateIntentRef.current = false;
  }, [id, rate]);

  useEffect(() => {
    if (handledRateIntentRef.current) return;
    if (rate !== "1") return;
    if (!barber || user?.role !== "client") return;

    handledRateIntentRef.current = true;
    openReviewComposer();
  }, [barber, openReviewComposer, rate, user?.role]);

  async function handleSubmitReview() {
    if (user?.role !== "client" || !user?.id || !barber || !reviewBookingId) return;
    if (selectedRating < 1 || selectedRating > 5) {
      showAlert({ title: t("Invalid Rating"), message: t("Please choose a rating from 1 to 5 stars."), type: "warning" });
      return;
    }
    if (!canUseRemoteDatabase()) {
      showAlert({ title: t("Error"), message: t("Could not submit your review. Please try again."), type: "error" });
      return;
    }

    setIsSubmittingReview(true);
    try {
      const savedReview = await submitBarberReviewInDb({
        bookingId: reviewBookingId,
        barberId: barber.id,
        clientId: user.id,
        clientName: user.name,
        clientAvatar: user.avatar,
        rating: selectedRating,
        comment: reviewComment.trim(),
      });

      if (!savedReview) {
        throw new Error("review_submit_failed");
      }

      emitReviewSync(savedReview);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setIsReviewModalVisible(false);
    } catch {
      showAlert({ title: t("Error"), message: t("Could not submit your review. Please try again."), type: "error" });
    } finally {
      setIsSubmittingReview(false);
    }
  }

  const handleDeleteReview = useCallback(
    async (review: Review) => {
      if (user?.role !== "client" || !user?.id) return;
      if (!canUseRemoteDatabase()) {
        showAlert({ title: t("Error"), message: t("Could not delete your review. Please try again."), type: "error" });
        return;
      }

      setIsSubmittingReview(true);
      try {
        const deleted = await deleteBarberReviewInDb({
          reviewId: review.id,
          barberId: review.barberId,
          clientId: user.id,
        });

        if (!deleted) {
          throw new Error("review_delete_failed");
        }

        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setSelectedRating(0);
        setReviewComment("");
        setSelectedReviewForOptions(null);
      } catch {
        showAlert({ title: t("Error"), message: t("Could not delete your review. Please try again."), type: "error" });
      } finally {
        setIsSubmittingReview(false);
      }
    },
    [showAlert, t, user?.id, user?.role]
  );

  const openReviewOptions = useCallback(
    (review: Review) => {
      if (user?.role !== "client" || user.id !== review.clientId) return;
      setSelectedReviewForOptions(review);
    },
    [user?.id, user?.role]
  );

  if (!barber && isLoadingCatalog) {
    return (
      <View style={[styles.container, { backgroundColor: C.background, alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={C.accent} />
      </View>
    );
  }

  if (!barber) {
    return (
      <View style={[styles.container, { backgroundColor: C.background }]}>
        <Pressable onPress={() => router.back()} style={{ margin: 24 }}>
          <Feather name="arrow-left" size={22} color={C.text} />
        </Pressable>
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: C.text }]}>{t("Barber not found")}</Text>
        </View>
      </View>
    );
  }

  const isFav = isFavorite(barber.id);
  const minPrice = Math.min(...barber.services.map((s) => s.price));

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <LinearGradient
          colors={[getAvatarColor(barber.id) + "40", C.background]}
          style={[styles.hero, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 12 }]}
        >
          <View style={styles.heroNav}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.navBtn, { backgroundColor: C.surface, opacity: pressed ? 0.7 : 1 }]}
            >
              <Feather name="arrow-left" size={20} color={C.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                toggleFavorite(barber.id);
              }}
              style={({ pressed }) => [styles.navBtn, { backgroundColor: C.surface, opacity: pressed ? 0.7 : 1 }]}
            >
              <Ionicons name={isFav ? "heart" : "heart-outline"} size={20} color={isFav ? C.accent : C.text} />
            </Pressable>
          </View>

          <View style={styles.heroContent}>
            <View style={styles.bigAvatarWrap}>
              <AppAvatar
                name={barber.name}
                avatarUri={barber.avatar}
                size={90}
                borderRadius={28}
                backgroundColor={getAvatarColor(barber.id)}
                style={styles.bigAvatar}
                fontSize={32}
              />
              <View
                style={[
                  styles.bigPresenceDot,
                  barber.isOnline ? styles.bigPresenceOnlineDot : styles.bigPresenceOfflineDot,
                ]}
              />
            </View>

            <View style={styles.barberTitle}>
              <Text style={[styles.barberName, { color: C.cardTitle }]}>{barber.name}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={13} color={C.cardMeta} />
                <Text style={[styles.locationText, { color: C.cardSubtitle }]}>{barber.location}</Text>
                {barber.distance && (
                  <Text style={[styles.distanceText, { color: C.textTertiary }]}>· {barber.distance}km</Text>
                )}
              </View>
            </View>

            <View style={styles.statsRow}>
              <StatItem
                value={barber.rating.toFixed(1)}
                label={t("Rating")}
                icon="star"
                color="#F59E0B"
                C={C}
                onPress={() => setActiveTab(1)}
              />
              <View style={[styles.statDivider, { backgroundColor: C.border }]} />
              <StatItem
                value={barber.reviewCount.toString()}
                label={t("Reviews")}
                icon="message-circle"
                color={C.accent}
                C={C}
                onPress={() => setActiveTab(1)}
              />
              <View style={[styles.statDivider, { backgroundColor: C.border }]} />
              <StatItem value={`${barber.yearsExperience}y`} label={t("Experience")} icon="award" color="#10B981" C={C} />
              <View style={[styles.statDivider, { backgroundColor: C.border }]} />
              <StatItem value={barber.completedCuts.toLocaleString()} label={t("Cuts")} icon="scissors" color="#8B5CF6" C={C} />
            </View>
          </View>
        </LinearGradient>

        <View style={styles.tabs}>
          {TABS.map((tab, i) => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(i)}
              style={[styles.tab, activeTab === i && styles.tabActive]}
            >
              <Text style={[styles.tabText, { color: activeTab === i ? C.accent : C.textSecondary }]}>
                {t(tab)}
              </Text>
              {activeTab === i && <View style={[styles.tabIndicator, { backgroundColor: C.accent }]} />}
            </Pressable>
          ))}
        </View>

        <View style={styles.tabContent}>
          {activeTab === 0 && (
            <View style={{ gap: 10 }}>
              {barber.services.map((service) => (
                <Pressable
                  key={service.id}
                  onPress={() =>
                    router.push({
                      pathname: "/booking/new",
                      params: { barberId: barber.id, serviceId: service.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.serviceCard,
                    { backgroundColor: C.surface, opacity: pressed ? 0.95 : 1 },
                  ]}
                >
                  <View style={styles.serviceInfo}>
                    <Text style={[styles.serviceName, { color: C.cardTitle }]}>{service.name}</Text>
                    {service.description && (
                      <Text style={[styles.serviceDesc, { color: C.cardSubtitle }]}>
                        {t(service.description)}
                      </Text>
                    )}
                    <View style={styles.serviceMeta}>
                      <Ionicons name="time-outline" size={12} color={C.cardMeta} />
                      <Text style={[styles.serviceDuration, { color: C.cardMeta }]}>
                        {service.duration} {t("min")}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.serviceRight}>
                    <Text style={[styles.servicePrice, { color: C.cardPrice }]}>{service.price} MAD</Text>
                    <View
                      style={[
                        styles.bookNowBtn,
                        { backgroundColor: C.cardSoftBadge, borderColor: C.cardSoftBorder },
                      ]}
                    >
                      <Text style={[styles.bookNowText, { color: C.cardPrice }]}>{t("Book")}</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {activeTab === 1 && (
            <View style={{ gap: 12 }}>
              {user?.role === "client" && (
                <Pressable
                  onPress={openReviewComposer}
                  style={({ pressed }) => [
                    styles.reviewComposerTrigger,
                    {
                      backgroundColor: C.cardSoftBadge,
                      borderColor: C.cardSoftBorder,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Ionicons name="star" size={11} color="#F59E0B" />
                  <Text style={[styles.reviewComposerTriggerText, { color: C.cardPrice }]}>
                    {t("Rate Barber")}
                  </Text>
                </Pressable>
              )}

              {barber.reviews.length === 0 ? (
                <View style={styles.emptyState}>
                  <Feather name="message-circle" size={36} color={C.textTertiary} />
                  <Text style={[styles.emptyText, { color: C.textSecondary }]}>{t("No reviews yet")}</Text>
                </View>
              ) : (
                barber.reviews.map((review) => (
                  <View key={review.id} style={[styles.reviewCard, { backgroundColor: C.surface }]}>
                    <View style={styles.reviewHeader}>
                      <View style={styles.reviewIdentity}>
                        <View style={[styles.reviewAvatar, { backgroundColor: getAvatarColor(review.clientId) }]}>
                          <Text style={styles.reviewAvatarText}>{getInitials(review.clientName)}</Text>
                        </View>
                        <View style={styles.reviewInfo}>
                          <Text style={[styles.reviewName, { color: C.cardTitle }]}>{review.clientName}</Text>
                          <View style={styles.stars}>
                            {[...Array(5)].map((_, i) => (
                              <Ionicons
                                key={i}
                                name="star"
                                size={12}
                                color={i < review.rating ? "#F59E0B" : C.border}
                              />
                            ))}
                          </View>
                          <Text style={[styles.reviewDate, { color: C.cardMeta }]}>
                            {formatReviewDate(review.createdAt, reviewLocale)}
                          </Text>
                        </View>
                      </View>
                      {user?.role === "client" && user.id === review.clientId ? (
                        <Pressable
                          onPress={() => openReviewOptions(review)}
                          disabled={isSubmittingReview}
                          style={({ pressed }) => [
                            styles.reviewMenuButton,
                            {
                              backgroundColor: C.cardSoftBadge,
                              opacity: pressed || isSubmittingReview ? 0.75 : 1,
                            },
                          ]}
                        >
                          <Ionicons name="ellipsis-horizontal" size={15} color={C.cardMeta} />
                        </Pressable>
                      ) : null}
                    </View>
                    <Text style={[styles.reviewComment, { color: C.cardSubtitle }]}>{review.comment}</Text>
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 2 && (
            <View style={{ gap: 14 }}>
              <View style={[styles.bioCard, { backgroundColor: C.surface }]}>
                <Text style={[styles.bioLabel, { color: C.textSecondary }]}>{t("About")}</Text>
                <Text style={[styles.bioText, { color: C.text }]}>{barber.bio}</Text>
              </View>

              <View style={[styles.bioCard, { backgroundColor: C.surface }]}>
                <Text style={[styles.bioLabel, { color: C.textSecondary }]}>{t("Specialties")}</Text>
                <View style={styles.specialtiesList}>
                  {barber.specialties.map((s) => (
                    <View key={s} style={[styles.specialtyTag, { backgroundColor: C.accent + "15" }]}>
                      <Feather name="check" size={11} color={C.accent} />
                      <Text style={[styles.specialtyTagText, { color: C.accent }]}>{t(s)}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={[styles.bioCard, { backgroundColor: C.surface }]}>
                <Text style={[styles.bioLabel, { color: C.textSecondary }]}>{t("Availability")}</Text>
                <View style={styles.availabilityRow}>
                  <View style={[styles.availDot, { backgroundColor: barber.isOnline ? "#10B981" : "#6B7280" }]} />
                  <Text style={[styles.availText, { color: C.text }]}>
                    {barber.isOnline ? t("Available for bookings") : t("Not available right now")}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(selectedReviewForOptions)}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedReviewForOptions(null)}
      >
        <Pressable
          style={styles.reviewOptionsOverlay}
          onPress={() => setSelectedReviewForOptions(null)}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={[styles.reviewOptionsSheet, { backgroundColor: C.surface, borderColor: C.border }]}
          >
            <Text style={[styles.reviewOptionsTitle, { color: C.text }]}>
              {t("Review options")}
            </Text>

            <Pressable
              onPress={() => {
                setSelectedReviewForOptions(null);
                openReviewComposer();
              }}
              style={({ pressed }) => [
                styles.reviewOptionBtn,
                { backgroundColor: C.background, borderColor: C.border, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Ionicons name="create-outline" size={14} color={C.text} />
              <Text style={[styles.reviewOptionText, { color: C.text }]}>{t("Edit")}</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (!selectedReviewForOptions) return;
                const targetReview = selectedReviewForOptions;
                setSelectedReviewForOptions(null);
                void handleDeleteReview(targetReview);
              }}
              disabled={isSubmittingReview}
              style={({ pressed }) => [
                styles.reviewOptionBtn,
                {
                  backgroundColor: "#EF444415",
                  borderColor: "#EF444430",
                  opacity: pressed || isSubmittingReview ? 0.85 : 1,
                },
              ]}
            >
              <Ionicons name="trash-outline" size={14} color="#EF4444" />
              <Text style={[styles.reviewOptionText, { color: "#EF4444" }]}>{t("Delete")}</Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedReviewForOptions(null)}
              style={({ pressed }) => [
                styles.reviewOptionBtn,
                { backgroundColor: C.background, borderColor: C.border, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Ionicons name="close-outline" size={14} color={C.textSecondary} />
              <Text style={[styles.reviewOptionText, { color: C.textSecondary }]}>{t("Cancel")}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={isReviewModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setIsReviewModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.select({ ios: "padding", default: undefined })}
          style={styles.reviewModalOverlay}
        >
          <Pressable style={styles.reviewModalBackdrop} onPress={() => setIsReviewModalVisible(false)} />
          <View style={[styles.reviewModalSheet, { backgroundColor: C.surface }]}>
            <View style={[styles.reviewModalHandle, { backgroundColor: C.border }]} />
            <Text style={[styles.reviewModalTitle, { color: C.text }]}>
              {t("Rate Barber")}
            </Text>
            <Text style={[styles.reviewModalSubtitle, { color: C.textSecondary }]}>
              {t("How was your experience with {barberName}?", { barberName: barber.name })}
            </Text>

            <View style={styles.reviewStarsRow}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setSelectedRating(value)}
                  style={({ pressed }) => [
                    styles.reviewStarButton,
                    {
                      backgroundColor: value <= selectedRating ? "#F59E0B20" : C.borderLight,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Ionicons name="star" size={24} color={value <= selectedRating ? "#F59E0B" : C.textTertiary} />
                </Pressable>
              ))}
            </View>

            <View
              style={[
                styles.reviewCommentWrap,
                { backgroundColor: C.background, borderColor: C.border },
              ]}
            >
              <TextInput
                style={[styles.reviewCommentInput, { color: C.text }]}
                placeholder={t("Write a short comment (optional)")}
                placeholderTextColor={C.textTertiary}
                value={reviewComment}
                onChangeText={setReviewComment}
                multiline
                maxLength={280}
              />
            </View>

            <View style={styles.reviewActionsRow}>
              <Pressable
                onPress={() => setIsReviewModalVisible(false)}
                style={({ pressed }) => [
                  styles.reviewActionSecondary,
                  {
                    borderColor: C.border,
                    backgroundColor: C.background,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.reviewActionSecondaryText, { color: C.text }]}>
                  {t("Cancel")}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSubmitReview}
                disabled={isSubmittingReview}
                style={({ pressed }) => [
                  styles.reviewActionPrimary, { backgroundColor: C.accent },
                  { opacity: pressed || isSubmittingReview ? 0.85 : 1 },
                ]}
              >
                {isSubmittingReview ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.reviewActionPrimaryText}>{t("Submit Review")}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <View
        style={[
          styles.bookingBar,
          {
            backgroundColor: C.surface,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8,
            borderTopColor: C.border,
          },
        ]}
      >
        <View>
          <Text style={[styles.bookingBarLabel, { color: C.textSecondary }]}>{t("Starting from")}</Text>
          <Text style={[styles.bookingBarPrice, { color: C.text }]}>{minPrice} MAD</Text>
        </View>
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/booking/new",
              params: { barberId: barber.id },
            })
          }
          style={({ pressed }) => [styles.bookNowLargeBtn, { opacity: pressed ? 0.9 : 1 }]}
        >
          <LinearGradient colors={[C.accentGradientStart, C.accentGradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.bookNowGradient}>
            <Text style={styles.bookNowLargeText}>{t("Book Now")}</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

function StatItem({
  value,
  label,
  icon,
  color,
  C,
  onPress,
}: {
  value: string;
  label: string;
  icon: string;
  color: string;
  C: (typeof Colors)["light"];
  onPress?: () => void;
}) {
  const content = (
    <View style={styles.statItem}>
      <Feather name={icon as any} size={14} color={color} />
      <Text style={[styles.statValue, { color: C.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: C.textSecondary }]}>{label}</Text>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.75 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundText: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  hero: { paddingHorizontal: 20, paddingBottom: 20 },
  heroNav: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  heroContent: { gap: 16 },
  bigAvatarWrap: {
    width: 90,
    height: 90,
    position: "relative",
  },
  bigAvatar: {
    width: 90,
    height: 90,
    borderRadius: 28,
  },
  bigPresenceDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: "#FCE7CC",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 4,
  },
  bigPresenceOnlineDot: { backgroundColor: "#10B981" },
  bigPresenceOfflineDot: { backgroundColor: "#9CA3AF" },
  barberTitle: { gap: 5 },
  barberName: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  locationText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  distanceText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    overflow: "hidden",
  },
  statItem: { flex: 1, alignItems: "center", gap: 3, paddingVertical: 14 },
  statValue: { fontSize: 15, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1, height: 36 },
  tabs: { flexDirection: "row", paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  tab: { flex: 1, alignItems: "center", paddingVertical: 14, position: "relative" },
  tabActive: {},
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    left: "20%",
    right: "20%",
    height: 2.5,
    
    borderRadius: 2,
  },
  tabContent: { padding: 20 },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  serviceInfo: { flex: 1, gap: 4 },
  serviceName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  serviceDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  serviceMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  serviceDuration: { fontSize: 12, fontFamily: "Inter_400Regular" },
  serviceRight: { alignItems: "flex-end", gap: 8 },
  servicePrice: { fontSize: 16, fontFamily: "Inter_700Bold" },
  bookNowBtn: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bookNowText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  reviewCard: {
    padding: 16,
    borderRadius: 16,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  reviewHeader: { flexDirection: "row", gap: 10, alignItems: "flex-start", justifyContent: "space-between" },
  reviewIdentity: { flexDirection: "row", gap: 10, alignItems: "center", flex: 1 },
  reviewAvatar: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  reviewAvatarText: { color: "#FFEFD5", fontFamily: "Inter_700Bold", fontSize: 13 },
  reviewInfo: { gap: 3 },
  reviewName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  stars: { flexDirection: "row", gap: 2 },
  reviewDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  reviewMenuButton: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewOptionsOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  reviewOptionsSheet: {
    marginHorizontal: 24,
    marginBottom: 10,
    borderRadius: 14,
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 8,
  },
  reviewOptionsTitle: { fontSize: 14, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 2 },
  reviewOptionBtn: {
    borderWidth: 1,
    borderRadius: 9,
    minHeight: 34,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  reviewOptionText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  reviewComment: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  reviewComposerTrigger: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  reviewComposerTriggerText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bioCard: { padding: 16, borderRadius: 16, gap: 10 },
  bioLabel: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.5 },
  bioText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  specialtiesList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  specialtyTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  specialtyTagText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  availabilityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  availDot: { width: 10, height: 10, borderRadius: 5 },
  availText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  emptyState: { alignItems: "center", gap: 10, paddingVertical: 30 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  reviewModalOverlay: { flex: 1, justifyContent: "flex-end" },
  reviewModalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
  reviewModalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    gap: 14,
  },
  reviewModalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 2 },
  reviewModalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  reviewModalSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  reviewStarsRow: { flexDirection: "row", justifyContent: "center", gap: 8 },
  reviewStarButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewCommentWrap: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 110,
  },
  reviewCommentInput: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlignVertical: "top",
    minHeight: 90,
  },
  reviewActionsRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  reviewActionSecondary: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  reviewActionSecondaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reviewActionPrimary: {
    flex: 1.2,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    
    paddingVertical: 12,
  },
  reviewActionPrimaryText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  bookingBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 10,
  },
  bookingBarLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  bookingBarPrice: { fontSize: 20, fontFamily: "Inter_700Bold" },
  bookNowLargeBtn: { flex: 1, maxWidth: 200, borderRadius: 14, overflow: "hidden", marginLeft: 16 },
  bookNowGradient: { paddingVertical: 14, alignItems: "center" },
  bookNowLargeText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
