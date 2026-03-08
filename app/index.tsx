import { useEffect } from "react";
import { router } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { View, ActivityIndicator } from "react-native";

export default function Index() {
  const { user, isLoading } = useAuth();
  const { colors: C } = useAppTheme();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/(auth)/onboarding");
    } else if (user.role === "admin") {
      router.replace("/(admin)");
    } else if (user.role === "barber") {
      router.replace("/(barber)");
    } else {
      router.replace("/(client)");
    }
  }, [user, isLoading]);

  return (
    <View style={{ flex: 1, backgroundColor: "#1A1A2E", justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator color={C.accent} size="large" />
    </View>
  );
}
