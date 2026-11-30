"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type PromoCode = {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  minimum_subtotal: number;
  maximum_discount: number | null;
  starts_at: string;
  ends_at: string | null;
  usage_limit: number | null;
  uses_count: number;
  active: boolean;
};

type PromotionForm = {
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  minimum_subtotal: string;
  maximum_discount: string;
  usage_limit: string;
  starts_at: string;
  ends_at: string;
};

const initialForm: PromotionForm = {
  code: "",
  discount_type: "percentage",
  discount_value: "10",
  minimum_subtotal: "0",
  maximum_discount: "",
  usage_limit: "",
  starts_at: "",
  ends_at: "",
};

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<PromoCode[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadPromotions = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const { data, error } = await client
      .from("promo_codes")
      .select("id,code,discount_type,discount_value,minimum_subtotal,maximum_discount,starts_at,ends_at,usage_limit,uses_count,active")
      .order("created_at", { ascending: false });
    if (error) setMessage(`Impossible de charger les codes : ${error.message}`);
    else setPromotions(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadPromotions(), 0);
    return () => window.clearTimeout(timer);
  }, [loadPromotions]);

  async function createPromotion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const value = Number(form.discount_value);
    const minimum = Number(form.minimum_subtotal);
    const maximum = form.maximum_discount.trim() ? Number(form.maximum_discount) : null;
    const limit = form.usage_limit.trim() ? Number(form.usage_limit) : null;
    if (
      !/^[A-Z0-9-]{3,30}$/.test(form.code.trim().toUpperCase()) ||
      !Number.isSafeInteger(value) ||
      value <= 0 ||
      (form.discount_type === "percentage" && value > 100) ||
      !Number.isSafeInteger(minimum) ||
      minimum < 0 ||
      (maximum !== null && (!Number.isSafeInteger(maximum) || maximum < 0)) ||
      (limit !== null && (!Number.isSafeInteger(limit) || limit < 1))
    ) {
      setMessage("Vérifiez le code, la remise, le minimum et les limites d’utilisation.");
      return;
    }

    const startsAt = form.starts_at ? new Date(form.starts_at) : null;
    const endsAt = form.ends_at ? new Date(form.ends_at) : null;
    if ((startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime())) || (startsAt && endsAt && endsAt <= startsAt)) {
      setMessage("La date de fin doit être postérieure à la date de début.");
      return;
    }

    setSaving(true);
    setMessage("");
    const { data, error } = await supabase
      .from("promo_codes")
      .insert({
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: value,
        minimum_subtotal: minimum,
        maximum_discount: maximum,
        usage_limit: limit,
        starts_at: startsAt?.toISOString(),
        ends_at: endsAt?.toISOString() ?? null,
      })
      .select("id,code,discount_type,discount_value,minimum_subtotal,maximum_discount,starts_at,ends_at,usage_limit,uses_count,active")
      .single();
    setSaving(false);
    if (error) {
      setMessage(`Le code promotionnel n’a pas été créé : ${error.message}`);
      return;
    }
    setPromotions((current) => [data, ...current]);
    setForm(initialForm);
    setMessage("Code promotionnel créé.");
  }

  async function togglePromotion(promotion: PromoCode) {
    if (!supabase) return;
    const { error } = await supabase.from("promo_codes").update({ active: !promotion.active }).eq("id", promotion.id);
    if (error) {
      setMessage(`Le code n’a pas été modifié : ${error.message}`);
      return;
    }
    setPromotions((current) => current.map((item) => item.id === promotion.id ? { ...item, active: !promotion.active } : item));
  }

  if (!supabase) return <main className="admin-operations-page"><p className="admin-form-error">Supabase n’est pas configuré.</p></main>;

  return (
    <main className="admin-operations-page">
      <header className="admin-operations-header"><Link href="/admin/dashboard">← Tableau de bord</Link><h1>Promotions</h1></header>
      {message && <p className="admin-action-status" role="status">{message}</p>}
      <section className="zone-admin-section">
        <h2>Créer un code</h2>
        <form className="zone-form" onSubmit={(event) => void createPromotion(event)}>
          <label>Code (lettres, chiffres, tirets)<input required minLength={3} maxLength={30} pattern="[A-Za-z0-9-]+" value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} /></label>
          <label>Type de remise<select value={form.discount_type} onChange={(event) => setForm((current) => ({ ...current, discount_type: event.target.value as "percentage" | "fixed" }))}><option value="percentage">Pourcentage (%)</option><option value="fixed">Montant fixe (FCFA)</option></select></label>
          <label>Valeur<input type="number" min="1" max={form.discount_type === "percentage" ? 100 : undefined} step="1" required value={form.discount_value} onChange={(event) => setForm((current) => ({ ...current, discount_value: event.target.value }))} /></label>
          <label>Minimum d’achat (FCFA)<input type="number" min="0" step="1" value={form.minimum_subtotal} onChange={(event) => setForm((current) => ({ ...current, minimum_subtotal: event.target.value }))} /></label>
          <label>Remise maximale (optionnel)<input type="number" min="0" step="1" value={form.maximum_discount} onChange={(event) => setForm((current) => ({ ...current, maximum_discount: event.target.value }))} /></label>
          <label>Nombre maximum d’utilisations<input type="number" min="1" step="1" value={form.usage_limit} onChange={(event) => setForm((current) => ({ ...current, usage_limit: event.target.value }))} /></label>
          <label>Début (optionnel)<input type="datetime-local" value={form.starts_at} onChange={(event) => setForm((current) => ({ ...current, starts_at: event.target.value }))} /></label>
          <label>Fin (optionnel)<input type="datetime-local" value={form.ends_at} onChange={(event) => setForm((current) => ({ ...current, ends_at: event.target.value }))} /></label>
          <button type="submit" className="primary-button" disabled={saving}>{saving ? "Création..." : "Créer le code"}</button>
        </form>
      </section>
      <section className="zone-admin-section">
        <h2>Codes enregistrés</h2>
        {loading ? <p role="status">Chargement...</p> : promotions.length === 0 ? <p>Aucun code promotionnel.</p> : (
          <div className="zone-list">
            {promotions.map((promo) => (
              <article className="zone-row" key={promo.id}>
                <div>
                  <h3>{promo.code} — {promo.discount_type === "percentage" ? `${promo.discount_value}%` : formatXof(promo.discount_value)}</h3>
                  <p>Minimum {formatXof(promo.minimum_subtotal)} · Utilisé {promo.uses_count}{promo.usage_limit === null ? "" : ` / ${promo.usage_limit}`}</p>
                  <p>{promo.starts_at ? new Date(promo.starts_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" }) : ""}{promo.ends_at ? ` – ${new Date(promo.ends_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" })}` : ""}</p>
                </div>
                <span className={promo.active ? "zone-active" : "zone-inactive"}>{promo.active ? "Actif" : "Désactivé"}</span>
                <button className="photo-action" type="button" onClick={() => void togglePromotion(promo)}>{promo.active ? "Désactiver" : "Réactiver"}</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
