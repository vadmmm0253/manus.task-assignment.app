import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

type Member = {
  id: number;
  name: string;
  email: string | null;
  department: string | null;
  isActive: boolean;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const AVATAR_COLORS = [
  "#2563EB", "#7C3AED", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4",
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function UsersScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: members, isLoading, refetch } = trpc.members.list.useQuery();
  const createMutation = trpc.members.create.useMutation({ onSuccess: () => refetch() });
  const updateMutation = trpc.members.update.useMutation({ onSuccess: () => refetch() });
  const deleteMutation = trpc.members.delete.useMutation({ onSuccess: () => refetch() });

  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formDepartment, setFormDepartment] = useState("");

  const openCreateModal = () => {
    setEditingMember(null);
    setFormName("");
    setFormEmail("");
    setFormDepartment("");
    setModalVisible(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setFormName(member.name);
    setFormEmail(member.email ?? "");
    setFormDepartment(member.department ?? "");
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert("エラー", "名前を入力してください");
      return;
    }
    try {
      if (editingMember) {
        await updateMutation.mutateAsync({
          id: editingMember.id,
          name: formName.trim(),
          email: formEmail.trim() || undefined,
          department: formDepartment.trim() || undefined,
        });
      } else {
        await createMutation.mutateAsync({
          name: formName.trim(),
          email: formEmail.trim() || undefined,
          department: formDepartment.trim() || undefined,
        });
      }
      setModalVisible(false);
    } catch (e: any) {
      Alert.alert("エラー", e.message ?? "保存に失敗しました");
    }
  };

  const handleDelete = (member: Member) => {
    Alert.alert("削除確認", `「${member.name}」を削除しますか？`, [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: () => deleteMutation.mutate({ id: member.id }),
      },
    ]);
  };

  const handleToggleActive = (member: Member) => {
    updateMutation.mutate({ id: member.id, isActive: !member.isActive });
  };

  const renderMember = ({ item }: { item: Member }) => {
    const avatarColor = getAvatarColor(item.name);
    return (
      <View style={[styles.memberCard, !item.isActive && styles.memberCardInactive]}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
          <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
        </View>

        {/* Info */}
        <View style={styles.memberInfo}>
          <Text style={[styles.memberName, !item.isActive && styles.textInactive]}>
            {item.name}
          </Text>
          {item.department ? (
            <Text style={styles.memberDept}>{item.department}</Text>
          ) : null}
          {item.email ? (
            <Text style={styles.memberEmail} numberOfLines={1}>{item.email}</Text>
          ) : null}
          {!item.isActive && <Text style={styles.inactiveLabel}>無効</Text>}
        </View>

        {/* Actions */}
        {isAdmin && (
          <View style={styles.memberActions}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleToggleActive(item)}
            >
              <IconSymbol
                name={item.isActive ? "checkmark.circle.fill" : "checkmark.circle"}
                size={20}
                color={item.isActive ? "#10B981" : "#94A3B8"}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => openEditModal(item)}>
              <IconSymbol name="square.and.pencil" size={20} color="#2563EB" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
              <IconSymbol name="trash" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>メンバー管理</Text>
        {isAdmin && (
          <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
            <IconSymbol name="plus" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <FlatList
          data={members ?? []}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMember}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <IconSymbol name="person.2.fill" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>メンバーがいません</Text>
              {isAdmin && (
                <Text style={styles.emptySubText}>右上の「+」ボタンから追加できます</Text>
              )}
            </View>
          }
        />
      )}

      {/* Create/Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.modalCancel}>キャンセル</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingMember ? "メンバーを編集" : "メンバーを追加"}
            </Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.modalSave}>保存</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>名前 *</Text>
            <TextInput
              style={styles.formInput}
              value={formName}
              onChangeText={setFormName}
              placeholder="例：山田 太郎"
              returnKeyType="next"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>部署</Text>
            <TextInput
              style={styles.formInput}
              value={formDepartment}
              onChangeText={setFormDepartment}
              placeholder="例：営業部、総務部"
              returnKeyType="next"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>メールアドレス</Text>
            <TextInput
              style={styles.formInput}
              value={formEmail}
              onChangeText={setFormEmail}
              placeholder="例：yamada@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="done"
            />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  memberCardInactive: {
    opacity: 0.6,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0F172A",
  },
  textInactive: {
    color: "#94A3B8",
  },
  memberDept: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  memberEmail: {
    fontSize: 12,
    color: "#94A3B8",
  },
  inactiveLabel: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "500",
  },
  memberActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  actionBtn: {
    padding: 6,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    color: "#94A3B8",
    fontWeight: "500",
  },
  emptySubText: {
    fontSize: 13,
    color: "#CBD5E1",
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#0F172A",
  },
  modalCancel: {
    fontSize: 16,
    color: "#64748B",
  },
  modalSave: {
    fontSize: 16,
    color: "#2563EB",
    fontWeight: "600",
  },
  formSection: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  formInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#0F172A",
  },
});
