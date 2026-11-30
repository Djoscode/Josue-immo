"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { isTogoPhone } from "@/lib/commerce";

type CustomerProfile = { first_name: string; last_name: string; phone: string };
type Address = {
  id: string;
  recipient_name: string;
  phone: string;
  city: string;
  neighborhood: string;
  address: string;
  landmark: string;
  is_default: boolean;
};

const emptyAddress = { recipient_name: "", phone: "+228", city: "", neighborhood: "", address: "", landmark: "" };

export default function CustomerAccountPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<CustomerProfile>({ first_name: "", last_name: "", phone: "" });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [addressDraft, setAddressDraft] = useState(emptyAddress);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    void client.auth.getUser().then(async ({ data, error }) => {
      if (!active) return;
      if (error || !data.user) {
        router.replace("/account/login");
        return;
      }
      setEmail(data.user.email ?? "");
      const [profileResult, addressesResult, loyaltyResult] = await Promise.all([
        client.from("customer_profiles").select("first_name,last_name,phone").eq("user_id", data.user.id).maybeSingle(),
        client.from("customer_addresses").select("id,recipient_name,phone,city,neighborhood,address,landmark,is_default").order("is_default", { ascending: false }),
        client.from("customer_loyalty_transactions").select("points").eq("user_id", data.user.id),
      ]);
      if (!active) return;
      if (profileResult.error || addressesResult.error || loyaltyResult.error) {
        setMessage(`Impossible de charger le compte : ${(profileResult.error ?? addressesResult.error ?? loyaltyResult.error)?.message ?? "erreur inconnue"}`);
      } else {
        setProfile(profileResult.data ?? { first_name: "", last_name: "", phone: "" });
        setAddresses(addressesResult.data ?? []);
        setLoyaltyPoints((loyaltyResult.data ?? []).reduce((total, entry) => total + entry.points, 0));
      }
      setIsLoading(false);
    });
    return () => { active = false; };
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!supabase) return;
    if (!isTogoPhone(profile.phone)) {
      setMessage("Saisissez un téléphone au format +228 suivi de 8 chiffres.");
      return;
    }
    setSaving(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setSaving(false);
      setMessage("Votre session a expiré. Reconnectez-vous.");
      router.replace("/account/login");
      return;
    }
    const { error } = await supabase.from("customer_profiles").update({
      first_name: profile.first_name.trim(),
      last_name: profile.last_name.trim(),
      phone: profile.phone.trim(),
    }).eq("user_id", user.id);
    setSaving(false);
    setMessage(error ? `Enregistrement impossible : ${error.message}` : "Profil enregistré.");
  }

  async function addAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!supabase) return;
    if (!isTogoPhone(addressDraft.phone)) {
      setMessage("Saisissez un téléphone au format +228 suivi de 8 chiffres.");
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from("customer_addresses")
      .insert({ ...addressDraft, is_default: addresses.length === 0 })
      .select("id,recipient_name,phone,city,neighborhood,address,landmark,is_default")
      .single();
    setSaving(false);
    if (error) {
      setMessage(`Adresse non enregistrée : ${error.message}`);
      return;
    }
    setAddresses((current) => [...current, data]);
    setAddressDraft(emptyAddress);
    setMessage("Adresse enregistrée.");
  }

  async function removeAddress(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from("customer_addresses").delete().eq("id", id);
    if (error) {
      setMessage(`Adresse non supprimée : ${error.message}`);
      return;
    }
    setAddresses((current) => current.filter((address) => address.id !== id));
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setMessage(`Déconnexion impossible : ${error.message}`);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  if (!supabase) return <main className="commerce-page"><p className="admin-form-error">Le service client n’est pas configuré.</p></main>;
  if (isLoading) return <main className="commerce-page"><p role="status">Chargement de votre compte...</p></main>;

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="brand"><strong>MONICA RESTO</strong></Link>
        <nav className="commerce-nav"><Link href="/menu">Menu</Link><Link href="/account/orders">Mes commandes</Link><Link href="/account/favorites">Favoris</Link><button type="button" onClick={() => void signOut()}>Déconnexion</button></nav>
      </header>
      <section className="commerce-content">
        <p className="eyebrow">Espace client</p>
        <h1>Mon compte</h1>
        <p>{email}</p>
        <p className="loyalty-points">Mes points fidélité : <strong>{loyaltyPoints}</strong></p>
        {message && <p className="commerce-message" role="status">{message}</p>}
        <div className="account-layout">
          <form className="commerce-form" onSubmit={(event) => void saveProfile(event)}>
            <h2>Mes informations</h2>
            <label>Prénom<input required maxLength={60} value={profile.first_name} onChange={(event) => setProfile((current) => ({ ...current, first_name: event.target.value }))} /></label>
            <label>Nom<input required maxLength={60} value={profile.last_name} onChange={(event) => setProfile((current) => ({ ...current, last_name: event.target.value }))} /></label>
            <label>Téléphone<input type="tel" pattern="\+228[0-9]{8}" required value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} /></label>
            <button className="primary-button" type="submit" disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer le profil"}</button>
          </form>
          <section className="account-addresses">
            <h2>Mes adresses</h2>
            {addresses.map((address) => (
              <article className="address-card" key={address.id}>
                <strong>{address.recipient_name} {address.is_default && <small>Par défaut</small>}</strong>
                <p>{address.address}, {address.neighborhood}, {address.city}<br />{address.phone}{address.landmark ? ` — ${address.landmark}` : ""}</p>
                <button type="button" onClick={() => void removeAddress(address.id)}>Supprimer cette adresse</button>
              </article>
            ))}
            <form className="commerce-form" onSubmit={(event) => void addAddress(event)}>
              <h3>Ajouter une adresse</h3>
              <label>Nom du destinataire<input required maxLength={120} value={addressDraft.recipient_name} onChange={(event) => setAddressDraft((current) => ({ ...current, recipient_name: event.target.value }))} /></label>
              <label>Téléphone<input type="tel" pattern="\+228[0-9]{8}" required value={addressDraft.phone} onChange={(event) => setAddressDraft((current) => ({ ...current, phone: event.target.value }))} /></label>
              <label>Ville<input required maxLength={100} value={addressDraft.city} onChange={(event) => setAddressDraft((current) => ({ ...current, city: event.target.value }))} /></label>
              <label>Quartier<input required maxLength={120} value={addressDraft.neighborhood} onChange={(event) => setAddressDraft((current) => ({ ...current, neighborhood: event.target.value }))} /></label>
              <label>Adresse précise<input required maxLength={300} value={addressDraft.address} onChange={(event) => setAddressDraft((current) => ({ ...current, address: event.target.value }))} /></label>
              <label>Repère / indication<textarea value={addressDraft.landmark} maxLength={300} onChange={(event) => setAddressDraft((current) => ({ ...current, landmark: event.target.value }))} /></label>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Enregistrement..." : "Ajouter l’adresse"}</button>
            </form>
          </section>
        </div>
      </section>
    </main>
  );
}
