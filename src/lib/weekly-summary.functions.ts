import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const createWeeklySummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { buildWeeklySummary } = await import("./weekly-summary.server");
    return buildWeeklySummary(context.supabase, context.userId);
  });
