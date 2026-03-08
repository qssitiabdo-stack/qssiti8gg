import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "./ThemeContext";

type AlertType = "error" | "success" | "warning" | "info" | "confirm";

interface AlertButton {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
}

interface AlertOptions {
  title: string;
  message: string;
  type?: AlertType;
  buttons?: AlertButton[];
}

interface ConfirmOptions {
  cancelText?: string;
  confirmText?: string;
  confirmStyle?: "default" | "destructive";
}

interface AlertContextType {
  showAlert: (options: AlertOptions) => void;
  showConfirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void, options?: ConfirmOptions) => void;
}

const AlertContext = createContext<AlertContextType | null>(null);

export function useAlert() {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error("useAlert must be used within AlertProvider");
  return ctx;
}

const ICON_MAP: Record<AlertType, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  error: { name: "close-circle", color: "#EF4444" },
  success: { name: "checkmark-circle", color: "#10B981" },
  warning: { name: "warning", color: "#F59E0B" },
  info: { name: "information-circle", color: "#3B82F6" },
  confirm: { name: "help-circle", color: "#8B5CF6" },
};

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const { colors: C } = useAppTheme();
  const [visible, setVisible] = useState(false);
  const [alertData, setAlertData] = useState<AlertOptions | null>(null);
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const animateIn = useCallback(() => {
    scaleAnim.setValue(0.85);
    opacityAnim.setValue(0);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        damping: 18,
        stiffness: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, opacityAnim]);

  const animateOut = useCallback(
    (cb?: () => void) => {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.85,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setVisible(false);
        setAlertData(null);
        cb?.();
      });
    },
    [scaleAnim, opacityAnim]
  );

  const showAlert = useCallback(
    (options: AlertOptions) => {
      const defaultButtons: AlertButton[] = [{ text: "OK", style: "default" }];
      setAlertData({ ...options, buttons: options.buttons || defaultButtons });
      setVisible(true);
      setTimeout(animateIn, 10);
    },
    [animateIn]
  );

  const showConfirm = useCallback(
    (title: string, message: string, onConfirm: () => void, onCancel?: () => void, options?: ConfirmOptions) => {
      setAlertData({
        title,
        message,
        type: "confirm",
        buttons: [
          { text: options?.cancelText || "Cancel", style: "cancel", onPress: onCancel },
          { text: options?.confirmText || "Confirm", style: options?.confirmStyle || "default", onPress: onConfirm },
        ],
      });
      setVisible(true);
      setTimeout(animateIn, 10);
    },
    [animateIn]
  );

  const handlePress = useCallback(
    (button: AlertButton) => {
      animateOut(button.onPress);
    },
    [animateOut]
  );

  const alertType = alertData?.type || "info";
  const iconInfo = ICON_MAP[alertType];
  const screenWidth = Dimensions.get("window").width;
  const modalWidth = Math.min(screenWidth - 48, 380);

  return (
    <AlertContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
        <View style={styles.overlay}>
          <Animated.View
            style={[
              styles.container,
              {
                width: modalWidth,
                backgroundColor: C.surface,
                borderColor: C.border,
                transform: [{ scale: scaleAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            <View style={[styles.iconCircle, { backgroundColor: iconInfo.color + "18" }]}>
              <Ionicons name={iconInfo.name} size={32} color={iconInfo.color} />
            </View>

            <Text style={[styles.title, { color: C.text }]}>{alertData?.title}</Text>

            <Text style={[styles.message, { color: C.textSecondary }]}>{alertData?.message}</Text>

            <View style={styles.buttonRow}>
              {alertData?.buttons?.map((btn, i) => {
                const isCancel = btn.style === "cancel";
                const isDestructive = btn.style === "destructive";
                const bgColor = isCancel
                  ? C.background
                  : isDestructive
                  ? "#EF4444"
                  : C.accent;
                const textColor = isCancel ? C.textSecondary : "#FFFFFF";
                const borderColor = isCancel ? C.border : "transparent";

                return (
                  <Pressable
                    key={i}
                    onPress={() => handlePress(btn)}
                    style={({ pressed }) => [
                      styles.button,
                      {
                        backgroundColor: bgColor,
                        borderColor,
                        borderWidth: isCancel ? 1 : 0,
                        flex: 1,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.buttonText, { color: textColor }]}>{btn.text}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </AlertContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  container: {
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  button: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
