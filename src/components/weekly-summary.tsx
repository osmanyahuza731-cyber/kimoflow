import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Banknote, BriefcaseBusiness, CircleAlert, Loader2, PackageSearch, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ErrorNote, MetricTile, Panel } from "@/components/ui-kit";
import { errMsg } from "@/lib/actions";
import { dateTime, money, number } from "@/lib/format";
import { createWeeklySummary } from "@/lib/weekly-summary.functions";

export function WeeklySummaryCard() {
  const generate = useServerFn(createWeeklySummary);
  const mutation = useMutation({ mutationFn: () => generate() });
  const result = mutation.data;

  return (
    <Panel
      title="AI weekly briefing"
      description="Monday to now · live records, then AI analysis"
      className="border-brand-purple/30"
      actions={
        <Button
          size="sm"
          variant={result ? "outline" : "default"}
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
          {mutation.isPending ? "Writing briefing…" : result ? "Refresh summary" : "Generate summary"}
        </Button>
      }
      bodyClassName="p-0"
    >
      {mutation.isError ? (
        <div className="p-4"><ErrorNote message={errMsg(mutation.error)} /></div>
      ) : null}

      {!result && !mutation.isPending && !mutation.isError ? (
        <div className="grid gap-3 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-brand-purple/10 text-brand-purple">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold">Your week, explained</h3>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Get a concise briefing on new jobs, confirmed and pending payments, stock risks, and unpaid balances. Nothing is sent to customers.
            </p>
          </div>
        </div>
      ) : null}

      {mutation.isPending && !result ? (
        <div className="flex items-center gap-3 px-5 py-8 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-5 animate-spin text-brand-purple" aria-hidden />
          <span>Reading this week’s records and writing your briefing…</span>
        </div>
      ) : null}

      {result ? (
        <>
          <div className="grid grid-cols-2 border-t border-border lg:grid-cols-4">
            <MetricTile label="New jobs" value={number(result.metrics.newJobs)} to="/jobs" />
            <MetricTile
              label="Confirmed payments"
              value={money(result.metrics.confirmedPayments)}
              hint={`${number(result.metrics.pendingPaymentCount)} pending · ${money(result.metrics.pendingPayments)}`}
              to="/payments"
            />
            <MetricTile
              label="Stock alerts"
              value={number(result.metrics.lowStockCount + result.metrics.outOfStockCount)}
              hint={`${number(result.metrics.outOfStockCount)} out · ${number(result.metrics.lowStockCount)} low`}
              tone={result.metrics.outOfStockCount > 0 ? "danger" : result.metrics.lowStockCount > 0 ? "warning" : "neutral"}
              to="/assets"
            />
            <MetricTile
              label="Outstanding balances"
              value={money(result.metrics.outstandingBalance)}
              hint={`${number(result.metrics.openInvoiceCount)} open · ${number(result.metrics.overdueInvoiceCount)} overdue`}
              tone={result.metrics.outstandingBalance > 0 ? "danger" : "neutral"}
              to="/payments"
            />
          </div>

          <div className="border-t border-border p-5">
            {mutation.isPending ? (
              <p className="mb-4 flex items-center gap-2 text-xs text-muted-foreground" role="status">
                <Loader2 className="size-3.5 animate-spin" aria-hidden /> Refreshing with the latest records…
              </p>
            ) : null}

            {result.error ? <ErrorNote message={result.error} /> : null}

            {result.summary ? (
              <div className={mutation.isPending ? "opacity-60" : undefined}>
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 size-5 shrink-0 text-brand-purple" aria-hidden />
                  <h3 className="font-display text-lg font-semibold leading-snug">{result.summary.headline}</h3>
                </div>

                <div className="mt-5 grid gap-x-6 gap-y-5 md:grid-cols-2">
                  <SummaryPoint icon={<BriefcaseBusiness aria-hidden />} title="New jobs" text={result.summary.newJobs} />
                  <SummaryPoint icon={<Banknote aria-hidden />} title="Payments" text={result.summary.payments} />
                  <SummaryPoint icon={<PackageSearch aria-hidden />} title="Stock alerts" text={result.summary.stockAlerts} />
                  <SummaryPoint icon={<CircleAlert aria-hidden />} title="Outstanding balances" text={result.summary.outstandingBalances} />
                </div>

                {result.summary.priorityActions.length > 0 ? (
                  <div className="mt-5 rounded-sm border border-brand-purple/20 bg-brand-purple/5 p-4">
                    <h4 className="font-display text-sm font-semibold">Priority actions</h4>
                    <ul className="mt-2 space-y-2">
                      {result.summary.priorityActions.map((action, index) => (
                        <li key={`${index}-${action}`} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-sm">
                          <span className="font-semibold text-brand-purple">{index + 1}.</span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="mt-5 flex flex-col gap-2 border-t border-border pt-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <span>Generated {dateTime(result.metrics.generatedAt)} · AI analysis can make mistakes; the figures above come directly from your records.</span>
              <Link to="/reports" className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline">
                Open reports <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </Panel>
  );
}

function SummaryPoint({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
      <span className="mt-0.5 text-brand-purple [&_svg]:size-4">{icon}</span>
      <div className="min-w-0">
        <h4 className="font-display text-sm font-semibold">{title}</h4>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
