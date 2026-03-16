import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

// Japanese locale
LocaleConfig.locales["ja"] = {
  monthNames: [
    "1月", "2月", "3月", "4月", "5月", "6月",
    "7月", "8月", "9月", "10月", "11月", "12月",
  ],
  monthNamesShort: [
    "1月", "2月", "3月", "4月", "5月", "6月",
    "7月", "8月", "9月", "10月", "11月", "12月",
  ],
  dayNames: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
  dayNamesShort: ["日", "月", "火", "水", "木", "金", "土"],
  today: "今日",
};
LocaleConfig.defaultLocale = "ja";

function formatDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

const AVATAR_COLORS = [
  "#2563EB", "#7C3AED", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4",
];
function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function CalendarScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const today = formatDate(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  // Get current month range for fetching assignments
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  const startDate = `${currentMonth.year}-${String(currentMonth.month).padStart(2, "0")}-01`;
  const lastDay = new Date(currentMonth.year, currentMonth.month, 0).getDate();
  const endDate = `${currentMonth.year}-${String(currentMonth.month).padStart(2, "0")}-${lastDay}`;

  const { data: monthAssignments, isLoading: loadingMonth, refetch: refetchMonth } =
    trpc.assignments.byDateRange.useQuery({ startDate, endDate });

  const { data: dayAssignments, isLoading: loadingDay, refetch: refetchDay } =
    trpc.assignments.byDate.useQuery(
      { date: selectedDate ?? "" },
      { enabled: !!selectedDate }
    );

  const { data: members } = trpc.members.listActive.useQuery();
  const { data: tasks } = trpc.tasks.listActive.useQuery();

  // Build marked dates for calendar
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    (monthAssignments ?? []).forEach((a) => {
      if (!marks[a.date]) {
        marks[a.date] = { marked: true, dotColor: "#2563EB" };
      }
    });
    if (selectedDate) {
      marks[selectedDate] = {
        ...(marks[selectedDate] ?? {}),
        selected: true,
        selectedColor: "#2563EB",
      };
    }
    return marks;
  }, [monthAssignments, selectedDate]);

  // Build lookup maps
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

  const handleDayPress = (day: { dateString: string }) => {
    setSelectedDate(day.dateString);
    setDetailVisible(true);
  };

  const handleMonthChange = (month: { year: number; month: number }) => {
    setCurrentMonth({ year: month.year, month: month.month });
  };

  const handleAssign = () => {
    if (!selectedDate) return;
    setDetailVisible(false);
    router.push({ pathname: "/assign" as any, params: { date: selectedDate } });
  };

  const assignmentCount = useMemo(() => {
    const counts: Record<string, number> = {};
    (monthAssignments ?? []).forEach((a) => {
      counts[a.date] = (counts[a.date] ?? 0) + 1;
    });
    return counts;
  }, [monthAssignments]);

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>カレンダー</Text>
        {loadingMonth && <ActivityIndicator size="small" color="#2563EB" />}
      </View>

      <ScrollView>
        {/* Calendar */}
        <Calendar
          current={today}
          onDayPress={handleDayPress}
          onMonthChange={handleMonthChange}
          markedDates={markedDates}
          theme={{
            backgroundColor: "#F8FAFC",
            calendarBackground: "#F8FAFC",
            textSectionTitleColor: "#64748B",
            selectedDayBackgroundColor: "#2563EB",
            selectedDayTextColor: "#FFFFFF",
            todayTextColor: "#2563EB",
            dayTextColor: "#0F172A",
            textDisabledColor: "#CBD5E1",
            dotColor: "#2563EB",
            selectedDotColor: "#FFFFFF",
            arrowColor: "#2563EB",
            monthTextColor: "#0F172A",
            indicatorColor: "#2563EB",
            textDayFontWeight: "500",
            textMonthFontWeight: "700",
            textDayHeaderFontWeight: "600",
            textDayFontSize: 15,
            textMonthFontSize: 18,
            textDayHeaderFontSize: 13,
          }}
          style={styles.calendar}
        />

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={styles.legendDot} />
            <Text style={styles.legendText}>割り振りあり</Text>
          </View>
        </View>
      </ScrollView>

      {/* Detail Modal */}
      <Modal
        visible={detailVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDetailVisible(false)}
      >
        <View style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setDetailVisible(false)}>
              <IconSymbol name="xmark" size={20} color="#64748B" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {selectedDate ? formatDisplayDate(selectedDate) : ""}
            </Text>
            {isAdmin ? (
              <TouchableOpacity style={styles.assignButton} onPress={handleAssign}>
                <IconSymbol name="shuffle" size={16} color="#FFFFFF" />
                <Text style={styles.assignButtonText}>割り振り</Text>
              </TouchableOpacity>
            ) : (
              <View style={{ width: 80 }} />
            )}
          </View>

          {/* Assignment List */}
          {loadingDay ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          ) : (dayAssignments ?? []).length === 0 ? (
            <View style={styles.emptyState}>
              <IconSymbol name="calendar" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>この日の割り振りはありません</Text>
              {isAdmin && (
                <TouchableOpacity style={styles.emptyAssignBtn} onPress={handleAssign}>
                  <Text style={styles.emptyAssignBtnText}>割り振りを設定する</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <FlatList
              data={dayAssignments ?? []}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.assignmentList}
              renderItem={({ item }) => {
                const memberName = memberMap[item.memberId] ?? "不明";
                const taskInfo = taskMap[item.taskId];
                const avatarColor = getAvatarColor(memberName);
                return (
                  <View style={styles.assignmentCard}>
                    <View style={[styles.assignAvatar, { backgroundColor: avatarColor }]}>
                      <Text style={styles.assignAvatarText}>
                        {memberName.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.assignInfo}>
                      <Text style={styles.assignMember}>{memberName}</Text>
                      <Text style={styles.assignTask}>{taskInfo?.name ?? "不明なタスク"}</Text>
                      {taskInfo?.category && (
                        <Text style={styles.assignCategory}>{taskInfo.category}</Text>
                      )}
                    </View>
                    <IconSymbol name="chevron.right" size={16} color="#CBD5E1" />
                  </View>
                );
              }}
            />
          )}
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
  calendar: {
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  legend: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#2563EB",
  },
  legendText: {
    fontSize: 12,
    color: "#64748B",
  },
  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#0F172A",
  },
  assignButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#2563EB",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  assignButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingBottom: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#94A3B8",
    fontWeight: "500",
  },
  emptyAssignBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#2563EB",
    borderRadius: 10,
  },
  emptyAssignBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  assignmentList: {
    padding: 16,
    gap: 10,
  },
  assignmentCard: {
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
  assignAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  assignAvatarText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  assignInfo: {
    flex: 1,
    gap: 2,
  },
  assignMember: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0F172A",
  },
  assignTask: {
    fontSize: 13,
    color: "#64748B",
  },
  assignCategory: {
    fontSize: 11,
    color: "#94A3B8",
  },
});
