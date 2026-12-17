import { describe, expect, it } from "vitest";
import { placePlanningProcess } from "./process-order";
import type { PlanningProcess } from "./types";

const base = (id: string, order: number): PlanningProcess => ({ id, planningId: "plan", title: id, description: "", status: "pending", order, createdAt: "", updatedAt: "" });

describe("planning process ordering", () => {
  it("inserts a new level between existing levels", () => {
    const result = placePlanningProcess([base("1", 0), base("2", 1), base("3", 2)], base("new", 0), 2);
    expect(result.filter((item) => !item.parentId).sort((a, b) => a.order - b.order).map((item) => item.id)).toEqual(["1", "new", "2", "3"]);
  });

  it("moves an existing level and normalizes the sequence", () => {
    const levels = [base("1", 0), base("2", 1), base("3", 2)];
    const result = placePlanningProcess(levels, { ...levels[0], title: "updated" }, 3).sort((a, b) => a.order - b.order);
    expect(result.map((item) => item.id)).toEqual(["2", "3", "1"]);
    expect(result.map((item) => item.order)).toEqual([0, 1, 2]);
  });

  it("keeps subprocess ordering isolated from the main levels", () => {
    const child = { ...base("child", 0), parentId: "1" };
    const result = placePlanningProcess([base("1", 0), child], { ...base("new-child", 0), parentId: "1" }, 1);
    expect(result.filter((item) => item.parentId === "1").sort((a, b) => a.order - b.order).map((item) => item.id)).toEqual(["new-child", "child"]);
  });
});
