import { router } from "expo-router";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

function getInitials(name: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const isAdmin = user?.role === "admin";

  // Admin: list all users for role management
  const { data: allUsers, refetch: refetchUsers } = trpc.users.list.useQuery(undefined, {
    enabled: isAdmin,
  });
  const updateRoleMutation = trpc.users.updateRole.useMutation({ onSuccess: () => refetchUsers() });

  const handleLogout = () => {
    Alert.alert("ログアウト", "ログアウトしますか？", [
      { text: "キャンセル", style: "cancel" },
      {
        text: "ログアウト",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const handleRoleChange = (userId: number, currentRole: string, userName: string | null) => {
    const newRole = currentRole === "admin" ? "user" : "admin";
    const roleLabel = newRole === "admin" ? "管理者" : "一般ユーザー";
    Alert.alert(
      "ロール変更",
      `「${userName ?? "ユーザー"}」を${roleLabel}に変更しますか？`,
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "変更",
          onPress: () => updateRoleMutation.mutate({ id: userId, role: newRole }),
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>プロフィール</Text>
      </View>

      {/* User Card */}
      <View style={styles.userCard}>
        <View style={[styles.avatar, isAdmin ? styles.avatarAdmin : styles.avatarUser]}>
          <Text style={styles.avatarText}>{getInitials(user?.name ?? null)}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user?.name ?? "ユーザー"}</Text>
          {user?.email ? <Text style={styles.userEmail}>{user.email}</Text> : null}
          <View style={[styles.roleBadge, isAdmin ? styles.roleBadgeAdmin : styles.roleBadgeUser]}>
            <Text style={[styles.roleText, isAdmin ? styles.roleTextAdmin : styles.roleTextUser]}>
              {isAdmin ? "管理者" : "一般ユーザー"}
            </Text>
          </View>
        </View>
      </View>

      {/* Admin Section: User Role Management */}
      {isAdmin && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ユーザーロール管理</Text>
          {(allUsers ?? []).map((u) => (
            <View key={u.id} style={styles.userRow}>
              <View style={styles.userRowLeft}>
                <Text style={styles.userRowName}>{u.name ?? "名前なし"}</Text>
                <View
                  style={[
                    styles.roleBadgeSmall,
                    u.role === "admin" ? styles.roleBadgeAdmin : styles.roleBadgeUser,
                  ]}
                >
                  <Text
                    style={[
                      styles.roleTextSmall,
                      u.role === "admin" ? styles.roleTextAdmin : styles.roleTextUser,
                    ]}
                  >
                    {u.role === "admin" ? "管理者" : "一般"}
                  </Text>
                </View>
              </View>
              {u.id !== user?.id && (
                <TouchableOpacity
                  style={styles.roleChangeBtn}
                  onPress={() => handleRoleChange(u.id, u.role, u.name)}
                >
                  <Text style={styles.roleChangeBtnText}>変更</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Logout */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <IconSymbol name="xmark" size={18} color="#EF4444" />
          <Text style={styles.logoutText}>ログアウト</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0F172A",
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarAdmin: {
    backgroundColor: "#7C3AED",
  },
  avatarUser: {
    backgroundColor: "#2563EB",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
  },
  userEmail: {
    fontSize: 13,
    color: "#64748B",
  },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 4,
  },
  roleBadgeAdmin: {
    backgroundColor: "#EDE9FE",
  },
  roleBadgeUser: {
    backgroundColor: "#DBEAFE",
  },
  roleText: {
    fontSize: 13,
    fontWeight: "600",
  },
  roleTextAdmin: {
    color: "#7C3AED",
  },
  roleTextUser: {
    color: "#2563EB",
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F1F5F9",
  },
  userRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  userRowName: {
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "500",
  },
  roleBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleTextSmall: {
    fontSize: 11,
    fontWeight: "600",
  },
  roleChangeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
  },
  roleChangeBtnText: {
    fontSize: 13,
    color: "#2563EB",
    fontWeight: "600",
  },
  footer: {
    marginTop: "auto",
    padding: 20,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#FCA5A5",
    backgroundColor: "#FFF5F5",
  },
  logoutText: {
    fontSize: 16,
    color: "#EF4444",
    fontWeight: "600",
  },
});
