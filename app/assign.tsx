import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

function formatDisplayDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

type AssignmentRow = {
  memberId: number;
  memberName: string;
  taskId: number;
  taskName: string;
  taskCategory: string | null;
};

const AVATAR_COLORS = [
  "#2563EB", "#7C3AED", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4",
];
function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function autoAssign(
  memberIds: number[],
  taskIds: number[],
  memberMap: Record<number, string>,
  taskMap: Record<number, { name: string; category: string | null }>
): AssignmentRow[] {
  if (memberIds.length === 0 || taskIds.length === 0) return [];

  const shuffledTasks = shuffleArray(taskIds);
  const result: AssignmentRow[] = [];

  memberIds.forEach((memberId, idx) => {
    const taskId = shuffledTasks[idx % shuffledTasks.length];
    result.push({
      memberId,
      memberName: memberMap[memberId] ?? "不明",
      taskId,
      taskName: taskMap[taskId]?.name ?? "不明",
      taskCategory: taskMap[taskId]?.category ?? null,
    });
  });

  return result;
}

export default function AssignScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { user } = useAuth();

  const { data: members, isLoading: loadingMembers } = trpc.members.listActive.useQuery();
  const { data: tasks, isLoading: loadingTasks } = trpc.tasks.listActive.useQuery();
  const { data: existingAssignments } = trpc.assignments.byDate.useQuery(
    { date: date ?? "" },
    { enabled: !!date }
  );
  const saveMutation = trpc.assignments.save.useMutation();

  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<number>>(new Set());
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<number>>(new Set());
  const [assignmentRows, setAssignmentRows] = useState<AssignmentRow[]>([]);
  const [step, setStep] = useState<"select" | "preview">("select");
  const [saving, setSaving] = useState(false);

  const memberMap = useMemo(() => {
    const map: Record<number, string> = {};
    (members ?? []).forEach((m) => { map[m.id] = m.name; });
    return map;
  }, [members]);

  const taskMap = useMemo(() => {
    const map: Record<number, { name: string; category: string | null }> = {};
    (tasks ?? []).forEach((t) => { map[t.id] = { name: t.name, category: t.category }; });
    return map;
  }, [tasks]);

  const toggleMember = (id: number) => {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleTask = (id: number) => {
    setSelectedTaskIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAutoAssign = () => {
    if (selectedMemberIds.size === 0) {
      Alert.alert("エラー", "メンバーを1人以上選択してください");
      return;
    }
    if (selectedTaskIds.size === 0) {
      Alert.alert("エラー", "タスクを1つ以上選択してください");
      return;
    }
    const rows = autoAssign(
      Array.from(selectedMemberIds),
      Array.from(selectedTaskIds),
      memberMap,
      taskMap
    );
    setAssignmentRows(rows);
    setStep("preview");
  };

  const handleShuffle = () => {
    const rows = autoAssign(
      Array.from(selectedMemberIds),
      Array.from(selectedTaskIds),
      memberMap,
      taskMap
    );
    setAssignmentRows(rows);
  };

  const handleConfirm = async () => {
    if (!date) return;
    setSaving(true);
    try {
      await saveMutation.mutateAsync({
        date,
        assignments: assignmentRows.map((r) => ({
          memberId: r.memberId,
          taskId: r.taskId,
        })),
      });
      Alert.alert("完了", "割り振りを保存しました", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert("エラー", e.message ?? "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  };

  const isLoading = loadingMembers || loadingTasks;

  if (isLoading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => {
          if (step === "preview") setStep("select");
          else router.back();
        }}>
          <IconSymbol name="chevron.left" size={24} color="#2563EB" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>タスク割り振り</Text>
          <Text style={styles.headerDate}>{date ? formatDisplayDate(date) : ""}</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      {step === "select" ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Member Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              メンバーを選択 ({selectedMemberIds.size}/{(members ?? []).length})
            </Text>
            <TouchableOpacity
              style={styles.selectAllBtn}
              onPress={() => {
                if (selectedMemberIds.size === (members ?? []).length) {
                  setSelectedMemberIds(new Set());
                } else {
                  setSelectedMemberIds(new Set((members ?? []).map((m) => m.id)));
                }
              }}
            >
              <Text style={styles.selectAllText}>
                {selectedMemberIds.size === (members ?? []).length ? "全解除" : "全選択"}
              </Text>
            </TouchableOpacity>
            {(members ?? []).map((member) => {
              const selected = selectedMemberIds.has(member.id);
              const avatarColor = getAvatarColor(member.name);
              return (
                <TouchableOpacity
                  key={member.id}
                  style={[styles.selectRow, selected && styles.selectRowSelected]}
                  onPress={() => toggleMember(member.id)}
                >
                  <View style={[styles.checkBox, selected && styles.checkBoxSelected]}>
                    {selected && <IconSymbol name="checkmark.circle.fill" size={20} color="#FFFFFF" />}
                  </View>
                  <View style={[styles.miniAvatar, { backgroundColor: avatarColor }]}>
                    <Text style={styles.miniAvatarText}>{member.name.slice(0, 2)}</Text>
                  </View>
                  <Text style={styles.selectRowText}>{member.name}</Text>
                  {member.department && (
                    <Text style={styles.selectRowSub}>{member.department}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Task Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              タスクを選択 ({selectedTaskIds.size}/{(tasks ?? []).length})
            </Text>
            <TouchableOpacity
              style={styles.selectAllBtn}
              onPress={() => {
                if (selectedTaskIds.size === (tasks ?? []).length) {
                  setSelectedTaskIds(new Set());
                } else {
                  setSelectedTaskIds(new Set((tasks ?? []).map((t) => t.id)));
                }
              }}
            >
              <Text style={styles.selectAllText}>
                {selectedTaskIds.size === (tasks ?? []).length ? "全解除" : "全選択"}
              </Text>
            </TouchableOpacity>
            {(tasks ?? []).map((task) => {
              const selected = selectedTaskIds.has(task.id);
              return (
                <TouchableOpacity
                  key={task.id}
                  style={[styles.selectRow, selected && styles.selectRowSelected]}
                  onPress={() => toggleTask(task.id)}
                >
                  <View style={[styles.checkBox, selected && styles.checkBoxSelected]}>
                    {selected && <IconSymbol name="checkmark.circle.fill" size={20} color="#FFFFFF" />}
                  </View>
                  <View style={styles.taskRowContent}>
                    <Text style={styles.selectRowText}>{task.name}</Text>
                    {task.category && (
                      <Text style={styles.selectRowSub}>{task.category}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      ) : (
        /* Preview Step */
        <FlatList
          data={assignmentRows}
          keyExtractor={(_, idx) => idx.toString()}
          contentContainerStyle={styles.previewList}
          ListHeaderComponent={
            <Text style={styles.previewHeader}>
              割り振り結果 ({assignmentRows.length}件)
            </Text>
          }
          renderItem={({ item }) => {
            const avatarColor = getAvatarColor(item.memberName);
            return (
              <View style={styles.previewCard}>
                <View style={[styles.previewAvatar, { backgroundColor: avatarColor }]}>
                  <Text style={styles.previewAvatarText}>{item.memberName.slice(0, 2)}</Text>
                </View>
                <View style={styles.previewInfo}>
                  <Text style={styles.previewMember}>{item.memberName}</Text>
                  <View style={styles.arrowRow}>
                    <IconSymbol name="chevron.right" size={14} color="#94A3B8" />
                    <Text style={styles.previewTask}>{item.taskName}</Text>
                    {item.taskCategory && (
                      <Text style={styles.previewCategory}>{item.taskCategory}</Text>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        {step === "select" ? (
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              (selectedMemberIds.size === 0 || selectedTaskIds.size === 0) && styles.primaryBtnDisabled,
            ]}
            onPress={handleAutoAssign}
            disabled={selectedMemberIds.size === 0 || selectedTaskIds.size === 0}
          >
            <IconSymbol name="bolt.fill" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>自動割り振り</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.previewActions}>
            <TouchableOpacity style={styles.shuffleBtn} onPress={handleShuffle}>
              <IconSymbol name="shuffle" size={18} color="#2563EB" />
              <Text style={styles.shuffleBtnText}>シャッフル</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, saving && styles.primaryBtnDisabled]}
              onPress={handleConfirm}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <IconSymbol name="checkmark.circle.fill" size={18} color="#FFFFFF" />
                  <Text style={styles.confirmBtnText}>確定</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  headerCenter: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
  },
  headerDate: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  section: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  selectAllBtn: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  selectAllText: {
    fontSize: 13,
    color: "#2563EB",
    fontWeight: "600",
  },
  selectRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: "#F1F5F9",
    gap: 10,
  },
  selectRowSelected: {
    backgroundColor: "#EFF6FF",
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  checkBoxSelected: {
    borderColor: "#2563EB",
    backgroundColor: "#2563EB",
  },
  miniAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  miniAvatarText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  selectRowText: {
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "500",
    flex: 1,
  },
  selectRowSub: {
    fontSize: 12,
    color: "#94A3B8",
  },
  taskRowContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  // Preview
  previewList: {
    padding: 16,
    gap: 10,
  },
  previewHeader: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 12,
  },
  previewCard: {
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
  previewAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  previewAvatarText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  previewInfo: {
    flex: 1,
    gap: 4,
  },
  previewMember: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0F172A",
  },
  arrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  previewTask: {
    fontSize: 13,
    color: "#64748B",
  },
  previewCategory: {
    fontSize: 11,
    color: "#94A3B8",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  // Bottom bar
  bottomBar: {
    padding: 16,
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#2563EB",
    borderRadius: 14,
    paddingVertical: 16,
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  previewActions: {
    flexDirection: "row",
    gap: 12,
  },
  shuffleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 14,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: "#2563EB",
    backgroundColor: "#EFF6FF",
  },
  shuffleBtnText: {
    color: "#2563EB",
    fontSize: 15,
    fontWeight: "700",
  },
  confirmBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#10B981",
    borderRadius: 14,
    paddingVertical: 16,
  },
  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
