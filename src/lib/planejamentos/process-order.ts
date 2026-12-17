import type { PlanningProcess } from "./types";

export function placePlanningProcess(items: PlanningProcess[], process: PlanningProcess, requestedPosition: number) {
  const sameScope = (item: PlanningProcess) => item.planningId === process.planningId && item.parentId === process.parentId;
  const siblings = items.filter((item) => sameScope(item) && item.id !== process.id).sort((a, b) => a.order - b.order);
  const index = Math.max(0, Math.min(siblings.length, requestedPosition - 1));
  siblings.splice(index, 0, process);
  const ordered = siblings.map((item, order) => ({ ...item, order }));
  return [...items.filter((item) => !sameScope(item) && item.id !== process.id), ...ordered];
}
