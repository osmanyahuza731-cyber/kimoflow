import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

const metricsSchema = z.object({
  weekStart: z.string(),
  generatedAt: z.string(),
  newJobs: z.coerce.number().int().nonnegative(),
  confirmedPaymentCount: z.coerce.number().int().nonnegative(),
  confirmedPayments: z.coerce.number().nonnegative(),
  pendingPaymentCount: z.coerce.number().int().nonnegative(),
  pendingPayments: z.coerce.number().nonnegative(),
  lowStockCount: z.coerce.number().int().nonnegative(),
  outOfStockCount: z.coerce.number().int().nonnegative(),
  stockAlerts: z.array(z.object({
    name: z.string(),
    quantity: z.coerce.number(),
    unit: z.string(),
    reorderLevel: z.coerce.number().nonnegative(),
  })),
  openInvoiceCount: z.coerce.number().int().nonnegative(),
  outstandingBalance: z.coerce.number().nonnegative(),
  overdueInvoiceCount: z.coerce.number().int().nonnegative(),
});

const summarySchema = z.object({
  headline: z.string().min(1).max(140),
  newJobs: z.string().min(1).max(320),
  payments: z.string().min(1).max(320),
  stockAlerts: z.string().min(1).max(320),
  outstandingBalances: z.string().min(1).max(320),
  priorityActions: z.array(z.string().min(1).max(220)).max(3),
}).strict();

export type WeeklyMetrics = z.infer<typeof metricsSchema>;
export type WeeklySummary = z.infer<typeof summarySchema>;

const responseJsonSchema = {
  type: "object",
  properties: {
    headline: { type: "string", description: "One specific, plain-language weekly headline" },
    newJobs: { type: "string", description: "Interpret the new-job count without inventing comparisons" },
    payments: { type: "string", description: "Cover confirmed and pending payments separately" },
    stockAlerts: { type: "string", description: "Explain stock risks and name the most urgent items" },
    outstandingBalances: { type: "string", description: "Explain open and overdue balances" },
    priorityActions: {
      type: "array",
      items: { type: "string" },
      minItems: 0,
      maxItems: 3,
      description: "Up to three specific actions grounded only in the supplied figures",
    },
  },
  required: ["headline", "newJobs", "payments", "stockAlerts", "outstandingBalances", "priorityActions"],
  additionalProperties: false,
} as const;

function gatewayFailure(error: GatewayError): string {
  console.error("[Weekly summary] AI Gateway failure", {
    code: error.code,
    httpStatus: error.httpStatus,
    outcome: error.outcome,
    ids: error.ids,
  });

  switch (error.code) {
    case "payment_required":
      return "The AI briefing is paused until AI credits are available. The verified figures are still shown.";
    case "rate_limited":
      return "The AI service is busy right now. Wait a moment before requesting another briefing.";
    case "configuration_error":
    case "authentication_error":
      return "The AI connection needs attention. The verified figures are still shown.";
    case "permission_denied":
      return "AI access is currently unavailable for this workspace. The verified figures are still shown.";
    default:
      return "The AI briefing did not finish. The verified figures are still shown.";
  }
}

async function writeSummary(metrics: WeeklyMetrics): Promise<WeeklySummary> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: [
      "You write concise weekly operating briefings for the administrator of KIMO GRAPHYX, a Ghanaian printing business.",
      "Use only the supplied records. Never invent trends, comparisons, causes, customers, or figures.",
      "Confirmed and pending payments are different: never add pending payments to confirmed income.",
      "Outstanding balances are current open invoices, not payments received this week.",
      "Use plain, decisive business language and Ghana cedis (GHS). No markdown and no generic introduction.",
      "If a category has no activity or risk, say so plainly. Priority actions must follow directly from the data.",
    ].join(" "),
    input: [{
      role: "user",
      content: `Write this week's structured briefing from these verified figures. The week starts on Monday and the figures run to the generation time.\n\n${JSON.stringify(metrics)}`,
    }],
    reasoning: { effort: "low" },
    text: {
      verbosity: "low",
      format: {
        type: "json_schema",
        name: "weekly_admin_briefing",
        schema: responseJsonSchema,
        strict: true,
      },
    },
  });

  let output = "";
  let refusal = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") output += event.delta;
    if (event.type === "response.refusal.delta") refusal += event.delta;
  }

  if (refusal) throw new Error("The AI provider declined to write this briefing.");
  if (!output.trim()) throw new Error("The AI provider returned an empty briefing.");
  return summarySchema.parse(JSON.parse(output));
}

export async function buildWeeklySummary(
  supabase: SupabaseClient<Database>,
  userId: string,
) {
  const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin", { _user_id: userId });
  if (roleError) throw new Error("Could not verify administrator access.");
  if (!isAdmin) throw new Error("Administrator access required.");

  const { data, error } = await supabase.rpc("get_admin_weekly_metrics");
  if (error) throw new Error("The weekly figures could not be loaded. Please try again.");

  let metrics: WeeklyMetrics;
  try {
    metrics = metricsSchema.parse(data);
  } catch {
    throw new Error("The weekly figures were returned in an unexpected format.");
  }

  try {
    return { metrics, summary: await writeSummary(metrics), error: null };
  } catch (caught) {
    if (caught instanceof GatewayError) {
      return { metrics, summary: null, error: gatewayFailure(caught) };
    }
    console.error("[Weekly summary] Invalid AI response", caught instanceof Error ? caught.message : "Unknown error");
    return {
      metrics,
      summary: null,
      error: "The AI briefing could not be read. The verified figures are still shown.",
    };
  }
}
