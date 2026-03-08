import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";

type Tone = "danger" | "primary" | "success";

type ActionConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  icon?: React.ComponentProps<typeof Feather>["name"];
  tone?: Tone;
  C: (typeof Colors)["light"];
};

const TONE_STYLES: Record<
  Tone,
  { soft: string; border: string; solid: string; glow: string; gradient: [string, string] }
> = {
  danger: {
    soft: "#EF444418",
    border: "#EF444442",
    solid: "#EF4444",
    glow: "#EF444430",
    gradient: ["#F87171", "#DC2626"],
  },
  primary: {
    soft: "#2563EB1A",
    border: "#2563EB40",
    solid: "#2563EB",
    glow: "#2563EB30",
    gradient: ["#3B82F6", "#1D4ED8"],
  },
  success: {
    soft: "#10B9811A",
    border: "#10B98140",
    solid: "#10B981",
    glow: "#10B98130",
    gradient: ["#34D399", "#059669"],
  },
};

export function ActionConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isSubmitting = false,
  icon = "alert-triangle",
  tone = "danger",
  C,
}: ActionConfirmModalProps) {
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const toneColors = TONE_STYLES[tone];

  useEffect(() => {
    if (!visible) {
      backdropOpacity.setValue(0);
      opacity.setValue(0);
      translateY.setValue(20);
      scale.setValue(0.96);
      return;
    }

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 170,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 14,
        stiffness: 200,
        mass: 0.85,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 13,
        stiffness: 210,
        mass: 0.8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, opacity, scale, translateY, visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        <Pressable
          style={styles.backdropPress}
          onPress={isSubmitting ? undefined : onCancel}
        />
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: C.surface,
              borderColor: C.border,
              opacity,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          <View style={[styles.accentBar, { backgroundColor: toneColors.soft }]} />
          <View style={[styles.iconGlow, { backgroundColor: toneColors.glow }]} />
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: toneColors.soft,
                borderColor: toneColors.border,
              },
            ]}
          >
            <Feather name={icon} size={19} color={toneColors.solid} />
          </View>

          <Text style={[styles.title, { color: C.text }]}>{title}</Text>
          <Text style={[styles.message, { color: C.textSecondary }]}>{message}</Text>

          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.keepBtn,
                {
                  borderColor: C.border,
                  backgroundColor: C.background,
                  opacity: pressed || isSubmitting ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[styles.keepText, { color: C.text }]}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.confirmBtn,
                { opacity: pressed || isSubmitting ? 0.84 : 1 },
              ]}
            >
              <LinearGradient
                colors={toneColors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.confirmGradient}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.confirmText}>{confirmLabel}</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 22, 0.55)",
  },
  backdropPress: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    alignItems: "center",
    gap: 11,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 14,
    overflow: "hidden",
  },
  accentBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 6,
  },
  iconGlow: {
    position: "absolute",
    top: 8,
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  iconWrap: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  title: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  message: {
    fontSize: 13.5,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 2,
  },
  actions: {
    width: "100%",
    flexDirection: "row",
    gap: 11,
    marginTop: 6,
  },
  keepBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  keepText: {
    fontSize: 13.5,
    fontFamily: "Inter_600SemiBold",
  },
  confirmBtn: {
    flex: 1.2,
    borderRadius: 14,
    minHeight: 46,
    overflow: "hidden",
  },
  confirmGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  confirmText: {
    color: "#fff",
    fontSize: 13.5,
    fontFamily: "Inter_700Bold",
  },
});
