import { z } from "zod";

export const REMINDER_KIND_OPTIONS = [
  ["follow_up", "Seguimiento"],
  ["call", "Llamada"],
  ["email", "Correo"],
  ["meeting", "Reunión"],
] as const;

export const reminderKindSchema = z.enum(REMINDER_KIND_OPTIONS.map(([value]) => value));

export const reminderInputSchema = z.object({
  title: z.string().trim().min(2).max(200),
  dueAt: z.string().trim().min(4),
  kind: reminderKindSchema.default("follow_up"),
});

export interface PipelineClientLike {
  id: string;
  status: string | null;
  estimated_value?: number | null;
}

export interface PipelineReminderLike {
  client_id: string;
  due_at: string;
  completed: boolean;
}

const OPEN_STAGES = new Set(["prospecto", "tibia", "caliente"]);

/** Computes open pipeline COP, overdue reminders and open clients lacking a next action. */
export function summarizePipeline(
  clients: PipelineClientLike[],
  reminders: PipelineReminderLike[],
  now: Date = new Date(),
) {
  const pendingByClient = new Map<string, PipelineReminderLike[]>();
  for (const reminder of reminders) {
    if (reminder.completed) continue;
    const list = pendingByClient.get(reminder.client_id) ?? [];
    list.push(reminder);
    pendingByClient.set(reminder.client_id, list);
  }

  let openPipelineCop = 0;
  let attentionCount = 0;
  let withoutNextActionCount = 0;
  const nowMs = now.getTime();

  for (const client of clients) {
    const status = client.status || "prospecto";
    if (!OPEN_STAGES.has(status)) continue;
    openPipelineCop += Number(client.estimated_value || 0);

    const clientReminders = pendingByClient.get(client.id) ?? [];
    if (clientReminders.length === 0) {
      withoutNextActionCount += 1;
      continue;
    }

    const hasOverdue = clientReminders.some((r) => new Date(r.due_at).getTime() <= nowMs);
    if (hasOverdue) attentionCount += 1;
  }

  return {
    openPipelineCop,
    attentionCount,
    withoutNextActionCount,
  };
}
