import { z } from "zod";

export const planningProcessSchema = z.object({
  title: z.string().trim().min(2, "Informe um nome com pelo menos 2 caracteres.").max(100, "Use no máximo 100 caracteres."),
  description: z.string().trim().max(500, "Use no máximo 500 caracteres."),
  status: z.enum(["pending", "in_progress", "completed", "blocked"]),
});

export type PlanningProcessDraft = z.infer<typeof planningProcessSchema>;
