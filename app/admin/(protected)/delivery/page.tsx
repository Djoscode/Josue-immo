"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type DeliveryZone = {
  id: string;
  city: string;
  neighborhood: string;
  delivery_fee: number;
  minimum_order: number;
  estimated_minutes: number;
  active: boolean;
};

const initialForm = { city: "", neighborhood: "", delivery_fee: "0", minimum_order: "0", estimated_minutes: "45" };

export default function DeliveryZonesPage() {
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadZones = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const { data, error } = await client
      .from("delivery_zones")
      .select("id,city,neighborhood,delivery_fee,minimum_order,estimated_minutes,active")
      .order("city")
      .order("neighborhood");
    if (error) setMessage(`Impossible de charger les zones : ${error.message}`);
    else setZones(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadZones(), 0);
    return () => window.clearTimeout(timer);
  }, [loadZones]);

  async function addZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const deliveryFee = Number(form.delivery_fee);
    const minimumOrder = Number(form.minimum_order);
    const estimatedMinutes = Number(form.estimated_minutes);
    if (![deliveryFee, minimumOrder, estimatedMinutes].every(Number.isSafeInteger) || deliveryFee < 0 || minimumOrder < 0 || estimatedMinutes < 1 || estimatedMinutes > 360) {
      setMessage("Vérifiez les frais, le minimum de commande et le délai (1 à 360 minutes).");
      return;
    }
    setSaving(true);
    setMessage("");
    const { data, error } = await supabase
      .from("delivery_zones")
      .insert({
        city: form.city.trim(),
        neighborhood: form.neighborhood.trim(),
        delivery_fee: deliveryFee,
        minimum_order: minimumOrder,
        estimated_minutes: estimatedMinutes,
      })
      .select("id,city,neighborhood,delivery_fee,minimum_order,estimated_minutes,active")
      .single();
    setSaving(false);
    if (error) {
      setMessage(`La zone n’a pas été ajoutée : ${error.message}`);
      return;
    }
    setZones((current) => [...current, data].sort((a, b) => a.city.localeCompare(b.city) || a.neighborhood.localeCompare(b.neighborhood)));
    setForm(initialForm);
    setMessage("Zone ajoutée.");
  }

  async function toggleZone(zone: DeliveryZone) {
    if (!supabase) return;
    const { error } = await supabase.from("delivery_zones").update({ active: !zone.active }).eq("id", zone.id);
    if (error) {
      setMessage(`La zone n’a pas été modifiée : ${error.message}`);
      return;
    }
    setZones((current) => current.map((item) => item.id === zone.id ? { ...item, active: !zone.active } : item));
  }

  if (!supabase) return <main className="admin-operations-page"><p className="admin-form-error">Supabase n’est pas configuré.</p></main>;

  return (
    <main className="admin-operations-page">
      <header className="admin-operations-header"><Link href="/admin/dashboard">← Tableau de bord</Link><h1>Zones de livraison</h1></header>
      {message && <p className="admin-action-status" role="status">{message}</p>}
      <section className="zone-admin-section">
        <h2>Ajouter une zone</h2>
        <form className="zone-form" onSubmit={(event) => void addZone(event)}>
          <label>Ville<input required maxLength={100} value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} /></label>
          <label>Quartier<input required maxLength={120} value={form.neighborhood} onChange={(event) => setForm((current) => ({ ...current, neighborhood: event.target.value }))} /></label>
          <label>Frais (FCFA)<input type="number" min="0" step="1" required value={form.delivery_fee} onChange={(event) => setForm((current) => ({ ...current, delivery_fee: event.target.value }))} /></label>
          <label>Minimum de commande<input type="number" min="0" step="1" required value={form.minimum_order} onChange={(event) => setForm((current) => ({ ...current, minimum_order: event.target.value }))} /></label>
          <label>Délai estimé (min)<input type="number" min="1" max="360" step="1" required value={form.estimated_minutes} onChange={(event) => setForm((current) => ({ ...current, estimated_minutes: event.target.value }))} /></label>
          <button type="submit" className="primary-button" disabled={saving}>{saving ? "Ajout..." : "Ajouter la zone"}</button>
        </form>
      </section>
      <section className="zone-admin-section">
        <h2>Zones configurées</h2>
        {loading ? <p role="status">Chargement...</p> : zones.length === 0 ? <p>Aucune zone de livraison n’est enregistrée.</p> : (
          <div className="zone-list">
            {zones.map((zone) => (
              <article className="zone-row" key={zone.id}>
                <div><h3>{zone.neighborhood}, {zone.city}</h3><p>Livraison {formatXof(zone.delivery_fee)} · Minimum {formatXof(zone.minimum_order)} · environ {zone.estimated_minutes} min</p></div>
                <span className={zone.active ? "zone-active" : "zone-inactive"}>{zone.active ? "Active" : "Désactivée"}</span>
                <button type="button" className="photo-action" onClick={() => void toggleZone(zone)}>{zone.active ? "Désactiver" : "Réactiver"}</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
