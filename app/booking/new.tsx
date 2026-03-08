import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  Modal,
  Animated,
  Dimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { getDatesForNextDays, formatTime, getRelativeDate, getAvatarColor, TIME_SLOTS } from "@/src/data/seed";
import { BookingPaymentMethod, Service } from "@/src/types";
import * as Haptics from "expo-haptics";
import { useI18n } from "@/src/context/LanguageContext";
import { getLocale } from "@/src/lib/localization";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAlert } from "@/src/context/AlertContext";
import { useBarberCatalog } from "@/src/hooks/useBarberCatalog";
import { AppAvatar } from "@/components/AppAvatar";
import type { AppColors } from "@/constants/colors";

const STEPS = ["Service", "Date & Time", "Confirm"];
const SCREEN_WIDTH = Dimensions.get("window").width;

function getPaymentsApiBaseUrl() {
  const explicit = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (explicit) {
    const normalized = explicit.replace(/\/$/, "");
    const localhostLike =
      normalized.includes("://localhost") || normalized.includes("://127.0.0.1");

    if (localhostLike && Platform.OS !== "web") {
      const hostUri =
        Constants.expoConfig?.hostUri ??
        (Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost ??
        ((Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
          .manifest2?.extra?.expoClient?.hostUri ??
          null);

      const lanHost = typeof hostUri === "string" ? hostUri.split(":")[0] : null;
      const replacementHost =
        lanHost && lanHost !== "localhost" && lanHost !== "127.0.0.1"
          ? lanHost
          : Platform.OS === "android"
            ? "10.0.2.2"
            : null;

      if (replacementHost) {
        return normalized
          .replace("://localhost", `://${replacementHost}`)
          .replace("://127.0.0.1", `://${replacementHost}`);
      }
    }

    return normalized;
  }

  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) return `https://${domain.replace(/\/$/, "")}`;

  if (Platform.OS === "web" && typeof window !== "undefined") {
    return window.location.origin;
  }

  return null;
}

function useStepAnimation(step: number) {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const prevStep = useRef(step);

  useEffect(() => {
    if (prevStep.current === step) return;
    const direction = step > prevStep.current ? 1 : -1;
    prevStep.current = step;

    fadeAnim.setValue(0);
    slideAnim.setValue(direction * 40);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [step, fadeAnim, slideAnim]);

  return { fadeAnim, slideAnim };
}

export default function NewBookingScreen() {
  const { barberId, serviceId } = useLocalSearchParams<{ barberId: string; serviceId?: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { createBooking, cancelBooking } = useBookings();
  const { getBarberById, isLoadingCatalog } = useBarberCatalog();
  const { colors: C } = useAppTheme();
  const { showAlert } = useAlert();
  const { language, t } = useI18n();

  const barber = getBarberById(barberId);
  const [step, setStep] = useState(serviceId ? 1 : 0);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [isBooking, setIsBooking] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<BookingPaymentMethod | null>(null);

  const { fadeAnim, slideAnim } = useStepAnimation(step);
  const successScale = useRef(new Animated.Value(0.8)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  const dates = getDatesForNextDays(14);

  useEffect(() => {
    if (!barber || !serviceId) return;
    const service = barber.services.find((item) => item.id === serviceId) ?? null;
    if (service) setSelectedService(service);
  }, [barber, serviceId]);

  useEffect(() => {
    if (confirmationMessage) {
      successScale.setValue(0.8);
      successOpacity.setValue(0);
      Animated.parallel([
        Animated.spring(successScale, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(successOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [confirmationMessage, successScale, successOpacity]);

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
        <Text style={[{ color: C.text, textAlign: "center" }]}>{t("Barber not found")}</Text>
      </View>
    );
  }

  function goNext() {
    if (step === 0 && !selectedService) return;
    if (step === 1 && (!selectedDate || !selectedTime)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep(step + 1);
  }

  function goBack() {
    if (step === 0) {
      router.back();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setStep(step - 1);
    }
  }

  async function createSecureCheckoutSession(params: {
    bookingId: string;
    amountMAD: number;
    serviceName: string;
    barberName: string;
    clientId: string;
    barberId: string;
    customerEmail?: string;
  }) {
    const apiBaseUrl = getPaymentsApiBaseUrl();
    if (!apiBaseUrl) {
      throw new Error("Missing API base URL");
    }

    const response = await fetch(`${apiBaseUrl}/api/payments/checkout-session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      let message = `Failed to create checkout session (${response.status})`;
      try {
        const payload = (await response.json()) as { message?: string };
        if (payload?.message) message = payload.message;
      } catch {
      }
      throw new Error(message);
    }

    const payload = (await response.json()) as { checkoutUrl?: string };
    if (!payload.checkoutUrl) {
      throw new Error("Invalid checkout response");
    }

    return payload.checkoutUrl;
  }

  async function handleConfirm() {
    if (!user || !selectedService || !selectedDate || !selectedTime || !barber) return;
    if (!paymentMethod) {
      showAlert({ title: t("Payment Method"), message: t("Please choose a payment method."), type: "warning" });
      return;
    }
    const paymentStatus = "pending";

    setIsBooking(true);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const createdBooking = await createBooking({
        clientId: user.id,
        barberId: barber.id,
        serviceId: selectedService.id,
        date: selectedDate,
        time: selectedTime,
        totalPrice: selectedService.price,
        duration: selectedService.duration,
        barberName: barber.name,
        barberAvatar: barber.avatar,
        clientName: user.name,
        clientAvatar: user.avatar,
        serviceName: selectedService.name,
        barberLocation: barber.location,
        paymentMethod,
        paymentStatus,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      let paymentMessage = t("You will pay in cash at appointment time.");
      if (paymentMethod === "card") {
        try {
          const checkoutUrl = await createSecureCheckoutSession({
            bookingId: createdBooking.id,
            amountMAD: selectedService.price,
            serviceName: selectedService.name,
            barberName: barber.name,
            clientId: user.id,
            barberId: barber.id,
            customerEmail: user.email,
          });

          if (Platform.OS === "web" && typeof window !== "undefined") {
            window.location.href = checkoutUrl;
            return;
          }

          await WebBrowser.openBrowserAsync(checkoutUrl, {
            presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
          });
          paymentMessage = t("Complete payment in secure checkout. Booking payment status updates automatically.");
        } catch (checkoutError) {
          await cancelBooking(createdBooking.id);
          const details =
            checkoutError instanceof Error && checkoutError.message
              ? checkoutError.message
              : "Checkout initialization failed";
          throw new Error(`CHECKOUT_INIT_FAILED:${details}`);
        }
      }

      setConfirmationMessage(
        `${t("Your {serviceName} request with {barberName} was sent for {date} at {time}.", {
          serviceName: selectedService.name,
          barberName: barber.name,
          date: getRelativeDate(selectedDate),
          time: formatTime(selectedTime),
        })} ${paymentMessage}`
      );
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("CHECKOUT_INIT_FAILED")) {
        const details = error.message.split(":").slice(1).join(":").trim();
        showAlert({
          title: t("Secure Payment"),
          message: details
            ? `${t("Could not start secure payment. The booking was canceled. Please try again.")}\n\n${details}`
            : t("Could not start secure payment. The booking was canceled. Please try again."),
          type: "error",
        });
      } else {
        showAlert({ title: t("Error"), message: t("Failed to create booking. Please try again."), type: "error" });
      }
    } finally {
      setIsBooking(false);
    }
  }

  const canNext =
    (step === 0 && !!selectedService) ||
    (step === 1 && !!selectedDate && !!selectedTime) ||
    step === 2;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 12,
            backgroundColor: C.surface,
            borderBottomColor: C.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Feather name="arrow-left" size={20} color={C.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: C.text }]}>{t("Book Appointment")}</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.stepper}>
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <View style={styles.stepItem}>
                <View style={[styles.stepDot, i <= step && { backgroundColor: C.accent }]}>
                  {i < step ? (
                    <Feather name="check" size={12} color="#fff" />
                  ) : (
                    <Text style={[styles.stepNum, { color: i === step ? "#fff" : "#9CA3AF" }]}>
                      {i + 1}
                    </Text>
                  )}
                </View>
                <Text style={[styles.stepLabel, { color: i === step ? C.accent : C.textTertiary }]}>
                  {t(s)}
                </Text>
              </View>
              {i < STEPS.length - 1 && (
                <View style={[styles.stepLine, { backgroundColor: i < step ? C.accent : C.border }]} />
              )}
            </React.Fragment>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateX: slideAnim }] }}>
          {step === 0 && (
            <View style={{ gap: 12 }}>
              <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Choose a Service")}</Text>
              <View
                style={[
                  styles.barberStatusBadge,
                  barber.isOnline ? styles.barberStatusBadgeOnline : styles.barberStatusBadgeOffline,
                ]}
              >
                <View
                  style={[
                    styles.barberStatusDot,
                    barber.isOnline ? styles.barberStatusDotOnline : styles.barberStatusDotOffline,
                  ]}
                />
                <Text
                  style={[
                    styles.barberStatusText,
                    { color: barber.isOnline ? "#10B981" : "#6B7280" },
                  ]}
                >
                  {barber.isOnline ? t("Available") : t("Offline")}
                </Text>
              </View>
              {barber.services.map((service, idx) => (
                <Animated.View key={service.id}>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedService(service);
                    }}
                    style={[
                      styles.serviceCard,
                      {
                        backgroundColor: C.surface,
                        borderColor: selectedService?.id === service.id ? C.accent : C.border,
                        borderWidth: selectedService?.id === service.id ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={styles.serviceInfo}>
                      <Text style={[styles.serviceName, { color: C.cardTitle }]}>{service.name}</Text>
                      {service.description && (
                        <Text style={[styles.serviceDesc, { color: C.cardSubtitle }]}>{t(service.description)}</Text>
                      )}
                      <View style={styles.serviceMeta}>
                        <Ionicons name="time-outline" size={12} color={C.cardMeta} />
                        <Text style={[styles.serviceDuration, { color: C.cardMeta }]}>{service.duration} {t("min")}</Text>
                      </View>
                    </View>
                    <View style={styles.servicePriceCol}>
                      <Text style={[styles.servicePrice, { color: C.cardPrice }]}>{service.price} MAD</Text>
                      {selectedService?.id === service.id && (
                        <View style={[styles.selectedCheck, { backgroundColor: C.accent }]}>
                          <Feather name="check" size={12} color="#fff" />
                        </View>
                      )}
                    </View>
                  </Pressable>
                </Animated.View>
              ))}
            </View>
          )}

          {step === 1 && (
            <View style={{ gap: 20 }}>
              <View style={{ gap: 12 }}>
                <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Pick a Date")}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {dates.map((date) => {
                    const d = new Date(date);
                    const dayName = d.toLocaleDateString(getLocale(language), { weekday: "short" });
                    const dayNum = d.getDate();
                    const isSelected = selectedDate === date;
                    return (
                      <Pressable
                        key={date}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedDate(date);
                          setSelectedTime("");
                        }}
                        style={[
                          styles.dateCard,
                          {
                            backgroundColor: isSelected ? C.accent : C.surface,
                            borderColor: isSelected ? C.accent : C.border,
                          },
                        ]}
                      >
                        <Text style={[styles.dateDayName, { color: isSelected ? "#ffffff90" : C.textSecondary }]}>
                          {dayName}
                        </Text>
                        <Text style={[styles.dateDayNum, { color: isSelected ? "#fff" : C.text }]}>
                          {dayNum}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {selectedDate && (
                <View style={{ gap: 12 }}>
                  <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Pick a Time")}</Text>
                  <View style={styles.timeGrid}>
                    {TIME_SLOTS.map((time) => {
                      const isSelected = selectedTime === time;
                      return (
                        <Pressable
                          key={time}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setSelectedTime(time);
                          }}
                          style={[
                            styles.timeChip,
                            {
                              backgroundColor: isSelected ? C.accent : C.surface,
                              borderColor: isSelected ? C.accent : C.border,
                            },
                          ]}
                        >
                          <Text style={[styles.timeText, { color: isSelected ? "#fff" : C.textSecondary }]}>
                            {formatTime(time)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          )}

          {step === 2 && selectedService && selectedDate && selectedTime && (
            <View style={{ gap: 16 }}>
              <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Review Your Booking")}</Text>

              <View style={[styles.confirmCard, { backgroundColor: C.surface }]}>
                <View style={styles.confirmBarber}>
                  <View style={styles.confirmAvatarWrap}>
                    <AppAvatar
                      name={barber.name}
                      avatarUri={barber.avatar}
                      size={48}
                      borderRadius={14}
                      backgroundColor={getAvatarColor(barber.id)}
                      style={styles.confirmAvatar}
                      fontSize={16}
                    />
                    <View
                      style={[
                        styles.confirmPresenceDot,
                        barber.isOnline ? styles.confirmPresenceOnlineDot : styles.confirmPresenceOfflineDot,
                      ]}
                    />
                  </View>
                  <View>
                    <Text style={[styles.confirmBarberName, { color: C.cardTitle }]}>{barber.name}</Text>
                    <Text style={[styles.confirmBarberLoc, { color: C.cardSubtitle }]}>{barber.location}</Text>
                  </View>
                </View>

                <View style={[styles.confirmDivider, { backgroundColor: C.borderLight }]} />

                <View style={styles.confirmRows}>
                  <ConfirmRow icon="scissors" label={t("Service")} value={t(selectedService.name)} C={C} />
                  <ConfirmRow icon="calendar" label={t("Date")} value={getRelativeDate(selectedDate)} C={C} />
                  <ConfirmRow icon="clock" label={t("Time")} value={formatTime(selectedTime)} C={C} />
                  <ConfirmRow icon="clock" label={t("Duration")} value={`${selectedService.duration} ${t("min")}`} C={C} />
                  <ConfirmRow
                    icon="credit-card"
                    label={t("Payment")}
                    value={
                      paymentMethod === "card"
                        ? t("Card (Secure Checkout)")
                        : paymentMethod === "cash"
                          ? t("Cash on Arrival")
                          : t("Select payment method")
                    }
                    C={C}
                  />
                </View>

                <View style={[styles.confirmDivider, { backgroundColor: C.borderLight }]} />

                <View style={styles.confirmTotal}>
                  <Text style={[styles.confirmTotalLabel, { color: C.cardMeta }]}>{t("Total")}</Text>
                  <Text style={[styles.confirmTotalPrice, { color: C.cardPrice }]}>{selectedService.price} MAD</Text>
                </View>
              </View>

              <View
                style={[
                  styles.paymentCard,
                  { backgroundColor: C.surface, borderColor: C.border },
                ]}
              >
                <Text style={[styles.paymentTitle, { color: C.text }]}>{t("Payment Method")}</Text>
                <View style={styles.paymentMethodsRow}>
                  <Pressable
                    onPress={() => setPaymentMethod("cash")}
                    style={[
                      styles.paymentMethodBtn,
                      {
                        borderColor: paymentMethod === "cash" ? "#10B981" : C.border,
                        backgroundColor: paymentMethod === "cash" ? "#10B98114" : C.background,
                      },
                    ]}
                  >
                    <Ionicons
                      name="cash-outline"
                      size={15}
                      color={paymentMethod === "cash" ? "#10B981" : C.textSecondary}
                    />
                    <Text
                      style={[
                        styles.paymentMethodText,
                        { color: paymentMethod === "cash" ? "#10B981" : C.textSecondary },
                      ]}
                    >
                      {t("Cash")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setPaymentMethod("card")}
                    style={[
                      styles.paymentMethodBtn,
                      {
                        borderColor: paymentMethod === "card" ? "#2563EB" : C.border,
                        backgroundColor: paymentMethod === "card" ? "#2563EB14" : C.background,
                      },
                    ]}
                  >
                    <Ionicons
                      name="card-outline"
                      size={15}
                      color={paymentMethod === "card" ? "#2563EB" : C.textSecondary}
                    />
                    <Text
                      style={[
                        styles.paymentMethodText,
                        { color: paymentMethod === "card" ? "#2563EB" : C.textSecondary },
                      ]}
                    >
                      {t("Card")}
                    </Text>
                  </Pressable>
                </View>

                {paymentMethod === "card" && (
                  <View style={styles.cardForm}>
                    <View style={styles.cardBrandHintRow}>
                      <Ionicons name="shield-checkmark-outline" size={14} color="#2563EB" />
                      <Text style={styles.cardBrandHintText}>
                        {t("Your card details are handled by Stripe secure checkout (3D Secure supported).")}
                      </Text>
                    </View>
                  </View>
                )}

                {!paymentMethod && (
                  <View style={[styles.paymentRequiredRow, { backgroundColor: C.error + "14" }]}>
                    <Ionicons name="alert-circle-outline" size={14} color={C.error} />
                    <Text style={[styles.paymentRequiredText, { color: C.error }]}>
                      {t("Please choose a payment method before confirming.")}
                    </Text>
                  </View>
                )}
              </View>

              <View style={[styles.noteBox, { backgroundColor: C.warning + "10", borderColor: C.warning + "30" }]}>
                <Ionicons name="information-circle-outline" size={16} color={C.warning} />
                <Text style={[styles.noteText, { color: C.warning }]}>
                  {t("Cancellation is free up to 2 hours before the appointment.")}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <View
        style={[
          styles.actionBar,
          {
            backgroundColor: C.surface,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8,
            borderTopColor: C.border,
          },
        ]}
      >
        {step === 2 ? (
          <Pressable
            onPress={handleConfirm}
            disabled={isBooking}
            style={({ pressed }) => [
              styles.confirmBtn,
              { opacity: isBooking ? 0.7 : pressed ? 0.9 : 1 },
            ]}
          >
            <LinearGradient colors={[C.accentGradientStart, C.accentGradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.confirmGradient}>
              {isBooking ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Feather
                    name={
                      paymentMethod === "card"
                        ? "lock"
                        : paymentMethod === "cash"
                          ? "check"
                          : "credit-card"
                    }
                    size={18}
                    color="#fff"
                  />
                  <Text style={styles.confirmBtnText}>
                    {paymentMethod === "card"
                      ? t("Continue to Secure Payment")
                      : paymentMethod === "cash"
                        ? t("Confirm Booking")
                        : t("Select payment method")}
                  </Text>
                </>
              )}
            </LinearGradient>
          </Pressable>
        ) : (
          <Pressable
            onPress={goNext}
            disabled={!canNext}
            style={({ pressed }) => [
              styles.confirmBtn,
              { opacity: !canNext ? 0.4 : pressed ? 0.9 : 1 },
            ]}
          >
            <LinearGradient colors={[C.accentGradientStart, C.accentGradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.confirmGradient}>
              <Text style={styles.confirmBtnText}>{t("Continue")}</Text>
              <Feather name="arrow-right" size={18} color="#fff" />
            </LinearGradient>
          </Pressable>
        )}
      </View>

      <Modal visible={!!confirmationMessage} transparent animationType="none" onRequestClose={() => {}}>
        <View style={styles.successOverlay}>
          <Animated.View
            style={[
              styles.successCard,
              {
                backgroundColor: C.surface,
                borderColor: C.border,
                opacity: successOpacity,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            <View style={styles.successIconWrap}>
              <LinearGradient
                colors={["#16A34A", "#0D8F47"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.successIconGradient}
              >
                <Feather name="check" size={22} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={[styles.successTitle, { color: C.text }]}>{t("Booking Pending")}</Text>
            <Text style={[styles.successDesc, { color: C.textSecondary }]}>
              {confirmationMessage}
            </Text>

            <Pressable
              onPress={() => {
                setConfirmationMessage(null);
                router.replace("/(client)/bookings");
              }}
              style={({ pressed }) => [styles.successBtn, { opacity: pressed ? 0.92 : 1 }]}
            >
              <LinearGradient
                colors={[C.accentGradientStart, C.accentGradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.successBtnGradient}
              >
                <Text style={styles.successBtnText}>{t("Go to bookings")}</Text>
                <Feather name="arrow-right" size={16} color="#fff" />
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

function ConfirmRow({
  icon,
  label,
  value,
  C,
}: {
  icon: string;
  label: string;
  value: string;
  C: AppColors;
}) {
  return (
    <View style={styles.confirmRow}>
      <Feather name={icon as any} size={14} color={C.textTertiary} />
      <Text style={[styles.confirmRowLabel, { color: C.textSecondary }]}>{label}</Text>
      <Text style={[styles.confirmRowValue, { color: C.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
    borderBottomWidth: 1,
  },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  stepper: { flexDirection: "row", alignItems: "center" },
  stepItem: { alignItems: "center", gap: 4 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  stepLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  stepLine: { flex: 1, height: 2, marginTop: -10, marginHorizontal: 4 },
  content: { padding: 20, gap: 20 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
  },
  serviceInfo: { flex: 1, gap: 4 },
  serviceName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  serviceDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  serviceMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  serviceDuration: { fontSize: 12, fontFamily: "Inter_400Regular" },
  barberStatusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  barberStatusBadgeOnline: { backgroundColor: "#10B98114" },
  barberStatusBadgeOffline: { backgroundColor: "#6B728014" },
  barberStatusDot: { width: 7, height: 7, borderRadius: 3.5 },
  barberStatusDotOnline: { backgroundColor: "#10B981" },
  barberStatusDotOffline: { backgroundColor: "#6B7280" },
  barberStatusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  servicePriceCol: { alignItems: "flex-end", gap: 6 },
  servicePrice: { fontSize: 16, fontFamily: "Inter_700Bold" },
  selectedCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  dateCard: {
    width: 52,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  dateDayName: { fontSize: 11, fontFamily: "Inter_500Medium" },
  dateDayNum: { fontSize: 20, fontFamily: "Inter_700Bold" },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  timeChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  timeText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  confirmCard: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  confirmBarber: { flexDirection: "row", gap: 12, alignItems: "center", padding: 16 },
  confirmAvatarWrap: { width: 48, height: 48, position: "relative" },
  confirmAvatar: { width: 48, height: 48, borderRadius: 14 },
  confirmPresenceDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#FCE7CC",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 4,
  },
  confirmPresenceOnlineDot: { backgroundColor: "#10B981" },
  confirmPresenceOfflineDot: { backgroundColor: "#9CA3AF" },
  confirmBarberName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  confirmBarberLoc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  confirmDivider: { height: 1 },
  confirmRows: { padding: 16, gap: 12 },
  confirmRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  confirmRowLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  confirmRowValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  confirmTotal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16 },
  confirmTotalLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  confirmTotalPrice: { fontSize: 22, fontFamily: "Inter_700Bold" },
  paymentCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  paymentTitle: { fontSize: 14, fontFamily: "Inter_700Bold" },
  paymentMethodsRow: { flexDirection: "row", gap: 10 },
  paymentMethodBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  paymentMethodText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  cardForm: { gap: 10 },
  cardBrandHintRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardBrandHintText: { color: "#2563EB", fontSize: 12, fontFamily: "Inter_500Medium" },
  paymentRequiredRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  paymentRequiredText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  noteBox: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  noteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  actionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  confirmBtn: { borderRadius: 14, overflow: "hidden" },
  confirmGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  confirmBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  successOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  successCard: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 18,
    alignItems: "center",
  },
  successIconWrap: {
    marginBottom: 12,
  },
  successIconGradient: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
    textAlign: "center",
  },
  successDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 16,
  },
  successBtn: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
  },
  successBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
  },
  successBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
