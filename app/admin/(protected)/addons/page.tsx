"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type Dish = { id: string; name: string };
type Addon = { id: string; dish_id: string; name: string; price_extra: number; available: boolean };
type AddonDraft = { name: string; price: string };

export default function AddonManagementPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [selectedDishId, setSelectedDishId] = useState("");
  const [addons, setAddons] = useState<Addon[]>([]);
  const [drafts, setDrafts] = useState<Record<string, AddonDraft>>({});
  const [newAddon, setNewAddon] = useState<AddonDraft>({ name: "", price: "0" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!supabase) {
        setMessage("Supabase n’est pas configuré.");
        setLoading(false);
        return;
      }
      void supabase.from("dishes").select("id,name").order("name").then(({ data, error }) => {
        if (error) setMessage(`Impossible de charger les plats : ${error.message}`);
        else {
          setDishes(data ?? []);
          if (data?.[0]) setSelectedDishId(data[0].id);
        }
        setLoading(false);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const loadAddons = useCallback(async () => {
    if (!supabase || !selectedDishId) {
      setAddons([]);
      return;
    }
    const { data, error } = await supabase
      .from("dish_addons")
      .select("id,dish_id,name,price_extra,available")
      .eq("dish_id", selectedDishId)
      .order("name");
    if (error) {
      setMessage(`Impossible de charger les suppléments : ${error.message}`);
      return;
    }
    setAddons(data ?? []);
    setDrafts(Object.fromEntries((data ?? []).map((addon) => [addon.id, { name: addon.name, price: String(addon.price_extra) }])));
  }, [selectedDishId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAddons(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAddons]);

  async function addAddon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !selectedDishId) return;
    const price = Number(newAddon.price);
    if (!Number.isSafeInteger(price) || price < 0 || newAddon.name.trim().length < 2) {
      setMessage("Le nom doit contenir au moins deux caractères et le supplément un prix entier positif ou nul.");
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from("dish_addons")
      .insert({ dish_id: selectedDishId, name: newAddon.name.trim(), price_extra: price })
      .select("id,dish_id,name,price_extra,available")
      .single();
    setSaving(false);
    if (error) {
      setMessage(`Le supplément n’a pas été ajouté : ${error.message}`);
      return;
    }
    setAddons((current) => [...current, data]);
    setDrafts((current) => ({ ...current, [data.id]: { name: data.name, price: String(data.price_extra) } }));
    setNewAddon({ name: "", price: "0" });
    setMessage("Supplément ajouté.");
  }

  async function saveAddon(addon: Addon) {
    if (!supabase) return;
    const draft = drafts[addon.id];
    const price = Number(draft?.price);
    if (!draft || draft.name.trim().length < 2 || !Number.isSafeInteger(price) || price < 0) {
      setMessage("Vérifiez le nom du supplément et son prix.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("dish_addons").update({ name: draft.name.trim(), price_extra: price }).eq("id", addon.id);
    setSaving(false);
    if (error) {
      setMessage(`Modification impossible : ${error.message}`);
      return;
    }
    setAddons((current) => current.map((item) => item.id === addon.id ? { ...item, name: draft.name.trim(), price_extra: price } : item));
    setMessage("Supplément mis à jour.");
  }

  async function toggleAddon(addon: Addon) {
    if (!supabase) return;
    const { error } = await supabase.from("dish_addons").update({ available: !addon.available }).eq("id", addon.id);
    if (error) {
      setMessage(`Disponibilité non modifiée : ${error.message}`);
      return;
    }
    setAddons((current) => current.map((item) => item.id === addon.id ? { ...item, available: !addon.available } : item));
  }

  if (!supabase) return <main className="admin-operations-page"><p className="admin-form-error">Supabase n’est pas configuré.</p></main>;

  return (
    <main className="admin-operations-page">
      <header className="admin-operations-header"><Link href="/admin/dashboard">← Tableau de bord</Link><h1>Suppléments et options</h1><p>Ajoutez des extras au prix vérifié côté serveur lors de la commande.</p></header>
      {message && <p className="admin-action-status" role="status">{message}</p>}
      {loading ? <p role="status">Chargement des plats...</p> : dishes.length === 0 ? <p>Aucun plat n’est encore enregistré.</p> : (
        <>
          <label className="order-search">Plat
            <select value={selectedDishId} onChange={(event) => setSelectedDishId(event.target.value)}>
              {dishes.map((dish) => <option key={dish.id} value={dish.id}>{dish.name}</option>)}
            </select>
          </label>
          <section className="zone-admin-section">
            <h2>Ajouter un supplément</h2>
            <form className="zone-form" onSubmit={(event) => void addAddon(event)}>
              <label>Nom<input required minLength={2} maxLength={100} value={newAddon.name} onChange={(event) => setNewAddon((current) => ({ ...current, name: event.target.value }))} /></label>
              <label>Prix supplémentaire (FCFA)<input type="number" min="0" step="1" required value={newAddon.price} onChange={(event) => setNewAddon((current) => ({ ...current, price: event.target.value }))} /></label>
              <button type="submit" className="primary-button" disabled={saving}>{saving ? "Ajout..." : "Ajouter"}</button>
            </form>
          </section>
          <section className="zone-admin-section">
            <h2>Suppléments du plat</h2>
            {addons.length === 0 ? <p>Aucun supplément configuré.</p> : (
              <div className="zone-list">
                {addons.map((addon) => {
                  const draft = drafts[addon.id] ?? { name: addon.name, price: String(addon.price_extra) };
                  return (
                    <form className="addon-row" key={addon.id} onSubmit={(event) => { event.preventDefault(); void saveAddon(addon); }}>
                      <label>Nom<input value={draft.name} onChange={(event) => setDrafts((current) => ({ ...current, [addon.id]: { ...draft, name: event.target.value } }))} /></label>
                      <label>Prix<input type="number" min="0" step="1" value={draft.price} onChange={(event) => setDrafts((current) => ({ ...current, [addon.id]: { ...draft, price: event.target.value } }))} /></label>
                      <span>{formatXof(addon.price_extra)}</span>
                      <button type="submit" className="photo-action" disabled={saving}>Enregistrer</button>
                      <label className="admin-checkbox"><input type="checkbox" checked={addon.available} onChange={() => void toggleAddon(addon)} /> Disponible</label>
                    </form>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
