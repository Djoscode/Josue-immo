"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type Summary = {
  revenue_today: number;
  revenue_month: number;
  orders_today: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  customer_count: number;
};

function isSummary(value: unknown): value is Summary {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Summary>;
  return [
    row.revenue_today,
    row.revenue_month,
    row.orders_today,
    row.pending_orders,
    row.completed_orders,
    row.cancelled_orders,
    row.customer_count,
  ].every((item) => typeof item === "number");
}

export default function OrderSummary() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!supabase) {
        setErrorMessage("Les indicateurs de commandes ne sont pas configurés.");
        return;
      }
      void supabase.rpc("get_admin_dashboard_summary").then(({ data, error }) => {
        if (error) {
          setErrorMessage(`Indicateurs indisponibles : ${error.message}`);
          return;
        }
        const row = Array.isArray(data) ? data[0] : null;
        if (!isSummary(row)) {
          setErrorMessage("Le format des indicateurs de commandes est invalide.");
          return;
        }
        setSummary(row);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (errorMessage) return <p className="admin-action-status error" role="alert">{errorMessage}</p>;
  if (!summary) return <p className="admin-summary-loading" role="status">Chargement des ventes...</p>;

  return (
    <section className="sales-summary" aria-label="Résumé des commandes">
      <article><span>Ventes du jour</span><strong>{formatXof(summary.revenue_today)}</strong></article>
      <article><span>Ventes du mois</span><strong>{formatXof(summary.revenue_month)}</strong></article>
      <article><span>Commandes aujourd’hui</span><strong>{summary.orders_today}</strong></article>
      <article><span>À traiter</span><strong>{summary.pending_orders}</strong></article>
      <article><span>Terminées</span><strong>{summary.completed_orders}</strong></article>
      <article><span>Clients</span><strong>{summary.customer_count}</strong></article>
    </section>
  );
}
