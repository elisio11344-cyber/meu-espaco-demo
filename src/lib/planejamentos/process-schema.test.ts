import { describe, expect, it } from "vitest";
import { planningProcessSchema } from "./process-schema";

describe("planning process validation", () => {
  it("accepts a valid process", () => {
    expect(planningProcessSchema.safeParse({ title: "Criar portfólio", description: "Selecionar projetos", status: "pending" }).success).toBe(true);
  });

  it("rejects empty titles and unknown statuses", () => {
    expect(planningProcessSchema.safeParse({ title: " ", description: "", status: "pending" }).success).toBe(false);
    expect(planningProcessSchema.safeParse({ title: "Aplicar", description: "", status: "unknown" }).success).toBe(false);
  });
});
