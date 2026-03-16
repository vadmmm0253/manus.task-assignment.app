import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { startOAuthLogin } from "@/constants/oauth";
import { useAuth } from "@/hooks/use-auth";

export default function LoginScreen() {
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated]);

  if (loading) {
    return (
      <ScreenContainer containerClassName="items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="items-center justify-center px-8">
      {/* Logo */}
      <View style={styles.logoContainer}>
        <View style={styles.logoWrapper}>
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.logo}
            contentFit="cover"
          />
        </View>
        <Text style={styles.title}>TaskAssign</Text>
        <Text style={styles.subtitle}>社内タスク割り振りシステム</Text>
      </View>

      {/* Description */}
      <View style={styles.descriptionCard}>
        <Text style={styles.descriptionText}>
          ログインすることでタスクの割り振り状況を確認できます。{"\n"}
          管理者は編集・割り振り操作が可能です。
        </Text>
      </View>

      {/* Login Button */}
      <Pressable
        style={({ pressed }) => [styles.loginButton, pressed && styles.loginButtonPressed]}
        onPress={startOAuthLogin}
      >
        <Text style={styles.loginButtonText}>ログイン</Text>
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  logoContainer: {
    marginBottom: 40,
    alignItems: "center",
  },
  logoWrapper: {
    width: 96,
    height: 96,
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  logo: {
    width: 96,
    height: 96,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    textAlign: "center",
  },
  descriptionCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  descriptionText: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
  },
  loginButton: {
    width: "100%",
    backgroundColor: "#2563EB",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  loginButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
