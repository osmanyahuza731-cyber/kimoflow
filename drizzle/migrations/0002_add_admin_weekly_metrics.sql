CREATE OR REPLACE FUNCTION public.get_admin_weekly_metrics()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_week_start timestamptz := date_trunc('week', now());
  v_result jsonb;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT jsonb_build_object(
    'weekStart', v_week_start,
    'generatedAt', now(),
    'newJobs', (
      SELECT count(*) FROM public.jobs
      WHERE created_at >= v_week_start
    ),
    'confirmedPaymentCount', (
      SELECT count(*) FROM public.payments
      WHERE paid_at >= v_week_start AND status = 'confirmed'
    ),
    'confirmedPayments', (
      SELECT round(coalesce(sum(amount), 0), 2) FROM public.payments
      WHERE paid_at >= v_week_start AND status = 'confirmed'
    ),
    'pendingPaymentCount', (
      SELECT count(*) FROM public.payments
      WHERE paid_at >= v_week_start AND status = 'pending'
    ),
    'pendingPayments', (
      SELECT round(coalesce(sum(amount), 0), 2) FROM public.payments
      WHERE paid_at >= v_week_start AND status = 'pending'
    ),
    'lowStockCount', (
      SELECT count(*) FROM public.inventory_items
      WHERE is_active AND quantity > 0 AND quantity <= reorder_level
    ),
    'outOfStockCount', (
      SELECT count(*) FROM public.inventory_items
      WHERE is_active AND quantity <= 0
    ),
    'stockAlerts', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'name', alerts.name,
        'quantity', alerts.quantity,
        'unit', alerts.unit,
        'reorderLevel', alerts.reorder_level
      ) ORDER BY alerts.quantity <= 0 DESC, alerts.quantity ASC, alerts.name), '[]'::jsonb)
      FROM (
        SELECT name, quantity, unit, reorder_level
        FROM public.inventory_items
        WHERE is_active AND quantity <= reorder_level
        ORDER BY quantity <= 0 DESC, quantity ASC, name
        LIMIT 6
      ) AS alerts
    ),
    'openInvoiceCount', (
      SELECT count(*) FROM public.invoices
      WHERE status NOT IN ('paid', 'cancelled') AND total > amount_paid
    ),
    'outstandingBalance', (
      SELECT round(coalesce(sum(total - amount_paid), 0), 2) FROM public.invoices
      WHERE status NOT IN ('paid', 'cancelled') AND total > amount_paid
    ),
    'overdueInvoiceCount', (
      SELECT count(*) FROM public.invoices
      WHERE status NOT IN ('paid', 'cancelled')
        AND total > amount_paid
        AND due_date < current_date
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_weekly_metrics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_weekly_metrics() TO authenticated, service_role;