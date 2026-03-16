import { describe, it, expect } from "vitest";

// Test the auto-assign shuffle logic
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
) {
  if (memberIds.length === 0 || taskIds.length === 0) return [];
  const shuffledTasks = shuffleArray(taskIds);
  return memberIds.map((memberId, idx) => {
    const taskId = shuffledTasks[idx % shuffledTasks.length];
    return {
      memberId,
      memberName: memberMap[memberId] ?? "不明",
      taskId,
      taskName: taskMap[taskId]?.name ?? "不明",
      taskCategory: taskMap[taskId]?.category ?? null,
    };
  });
}

describe("autoAssign", () => {
  const memberMap = { 1: "山田太郎", 2: "鈴木花子", 3: "田中一郎" };
  const taskMap = {
    10: { name: "清掃", category: "清掃" },
    20: { name: "受付", category: "受付" },
    30: { name: "配送", category: "配送" },
  };

  it("assigns one task per member", () => {
    const result = autoAssign([1, 2, 3], [10, 20, 30], memberMap, taskMap);
    expect(result).toHaveLength(3);
    result.forEach((r) => {
      expect(r.memberId).toBeDefined();
      expect(r.taskId).toBeDefined();
      expect(r.memberName).not.toBe("不明");
      expect(r.taskName).not.toBe("不明");
    });
  });

  it("handles more members than tasks (wraps tasks)", () => {
    const result = autoAssign([1, 2, 3], [10, 20], memberMap, taskMap);
    expect(result).toHaveLength(3);
    // All tasks should be from the available set
    result.forEach((r) => {
      expect([10, 20]).toContain(r.taskId);
    });
  });

  it("returns empty array when no members", () => {
    const result = autoAssign([], [10, 20], memberMap, taskMap);
    expect(result).toHaveLength(0);
  });

  it("returns empty array when no tasks", () => {
    const result = autoAssign([1, 2], [], memberMap, taskMap);
    expect(result).toHaveLength(0);
  });

  it("each member gets exactly one assignment", () => {
    const result = autoAssign([1, 2, 3], [10, 20, 30], memberMap, taskMap);
    const memberIds = result.map((r) => r.memberId);
    expect(new Set(memberIds).size).toBe(3);
  });
});

describe("date formatting", () => {
  it("formats YYYY-MM-DD correctly", () => {
    // Use UTC to avoid timezone issues
    const date = new Date("2026-03-15T12:00:00Z");
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    const formatted = `${y}-${m}-${d}`;
    expect(formatted).toBe("2026-03-15");
  });
});
