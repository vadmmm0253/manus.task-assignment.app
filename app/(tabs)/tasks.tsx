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

type Task = {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  isActive: boolean;
};

const CATEGORY_COLORS: Record<string, string> = {
  "清掃": "#10B981",
  "受付": "#3B82F6",
  "配送": "#F59E0B",
  "点検": "#EF4444",
  "その他": "#8B5CF6",
};

function getCategoryColor(category: string | null) {
  if (!category) return "#94A3B8";
  return CATEGORY_COLORS[category] ?? "#8B5CF6";
}

export default function TasksScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: tasks, isLoading, refetch } = trpc.tasks.list.useQuery();
  const createMutation = trpc.tasks.create.useMutation({ onSuccess: () => refetch() });
  const updateMutation = trpc.tasks.update.useMutation({ onSuccess: () => refetch() });
  const deleteMutation = trpc.tasks.delete.useMutation({ onSuccess: () => refetch() });

  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState("");

  const openCreateModal = () => {
    setEditingTask(null);
    setFormName("");
    setFormDescription("");
    setFormCategory("");
    setModalVisible(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormName(task.name);
    setFormDescription(task.description ?? "");
    setFormCategory(task.category ?? "");
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert("エラー", "タスク名を入力してください");
      return;
    }
    try {
      if (editingTask) {
        await updateMutation.mutateAsync({
          id: editingTask.id,
          name: formName.trim(),
          description: formDescription.trim() || undefined,
          category: formCategory.trim() || undefined,
        });
      } else {
        await createMutation.mutateAsync({
          name: formName.trim(),
          description: formDescription.trim() || undefined,
          category: formCategory.trim() || undefined,
        });
      }
      setModalVisible(false);
    } catch (e: any) {
      Alert.alert("エラー", e.message ?? "保存に失敗しました");
    }
  };

  const handleDelete = (task: Task) => {
    Alert.alert("削除確認", `「${task.name}」を削除しますか？`, [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: () => deleteMutation.mutate({ id: task.id }),
      },
    ]);
  };

  const handleToggleActive = (task: Task) => {
    updateMutation.mutate({ id: task.id, isActive: !task.isActive });
  };

  const renderTask = ({ item }: { item: Task }) => (
    <View style={[styles.taskCard, !item.isActive && styles.taskCardInactive]}>
      <View style={[styles.categoryBar, { backgroundColor: getCategoryColor(item.category) }]} />
      <View style={styles.taskContent}>
        <View style={styles.taskHeader}>
          <Text style={[styles.taskName, !item.isActive && styles.textInactive]}>{item.name}</Text>
          {item.category ? (
            <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) + "20" }]}>
              <Text style={[styles.categoryText, { color: getCategoryColor(item.category) }]}>
                {item.category}
              </Text>
            </View>
          ) : null}
        </View>
        {item.description ? (
          <Text style={styles.taskDescription} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        {!item.isActive && (
          <Text style={styles.inactiveLabel}>無効</Text>
        )}
      </View>
      {isAdmin && (
        <View style={styles.taskActions}>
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

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>タスク管理</Text>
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
          data={tasks ?? []}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderTask}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <IconSymbol name="checklist" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>タスクがありません</Text>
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
              {editingTask ? "タスクを編集" : "タスクを追加"}
            </Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.modalSave}>保存</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>タスク名 *</Text>
            <TextInput
              style={styles.formInput}
              value={formName}
              onChangeText={setFormName}
              placeholder="例：フロア清掃"
              returnKeyType="next"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>カテゴリ</Text>
            <TextInput
              style={styles.formInput}
              value={formCategory}
              onChangeText={setFormCategory}
              placeholder="例：清掃、受付、配送"
              returnKeyType="next"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>説明</Text>
            <TextInput
              style={[styles.formInput, styles.formTextarea]}
              value={formDescription}
              onChangeText={setFormDescription}
              placeholder="タスクの詳細説明（任意）"
              multiline
              numberOfLines={4}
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
    gap: 12,
  },
  taskCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  taskCardInactive: {
    opacity: 0.6,
  },
  categoryBar: {
    width: 4,
  },
  taskContent: {
    flex: 1,
    padding: 14,
  },
  taskHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  taskName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1,
  },
  textInactive: {
    color: "#94A3B8",
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "600",
  },
  taskDescription: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  inactiveLabel: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 4,
    fontWeight: "500",
  },
  taskActions: {
    flexDirection: "column",
    justifyContent: "center",
    paddingRight: 8,
    gap: 4,
  },
  actionBtn: {
    padding: 8,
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
  formTextarea: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: 12,
  },
});
