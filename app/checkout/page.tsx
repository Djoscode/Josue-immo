"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/app/components/CartProvider";
import { formatXof, isTogoPhone } from "@/lib/commerce";
import { supabase } from "@/lib/supabase/client";

type DeliveryZone = {
  id: string;
  city: string;
  neighborhood: string;
  delivery_fee: number;
  minimum_order: number;
  estimated_minutes: number;
};

type AppliedPromotion = {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  maximumDiscount: number | null;
  minimumSubtotal: number;
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, isReady } = useCart();
  const [userId, setUserId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("+228");
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("pickup");
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [zoneId, setZoneId] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [notes, setNotes] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromotion, setAppliedPromotion] = useState<AppliedPromotion | null>(null);
  const [promoMessage, setPromoMessage] = useState("");
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [restaurantAddress, setRestaurantAddress] = useState("");
  const [restaurantHours, setRestaurantHours] = useState("");
  const [allowDeliveryCash, setAllowDeliveryCash] = useState(true);
  const [allowPickupCash, setAllowPickupCash] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    void client.auth.getUser().then(async ({ data, error }) => {
      if (!active) return;
      if (error) {
        setErrorMessage(`Impossible de vérifier votre session : ${error.message}`);
        setLoading(false);
        return;
      }
      if (!data.user) {
        setUserId(null);
        setLoading(false);
        return;
      }

      setUserId(data.user.id);
      const [profileResult, zonesResult, settingsResult] = await Promise.all([
        client.from("customer_profiles").select("first_name,last_name,phone").eq("user_id", data.user.id).maybeSingle(),
        client.from("delivery_zones").select("id,city,neighborhood,delivery_fee,minimum_order,estimated_minutes").eq("active", true).order("city").order("neighborhood"),
        client.from("restaurant_settings").select("address,opening_hours,allow_cash_on_delivery,allow_pay_at_pickup").eq("id", 1).maybeSingle(),
      ]);
      if (!active) return;
      const loadError = profileResult.error ?? zonesResult.error ?? settingsResult.error;
      if (loadError) {
        setErrorMessage(`Impossible de préparer la commande : ${loadError.message}`);
      } else {
        const loadedProfile = profileResult.data ?? { first_name: "", last_name: "", phone: "" };
        setCustomerName(`${loadedProfile.first_name} ${loadedProfile.last_name}`.trim());
        setPhone(loadedProfile.phone || "+228");
        setZones(zonesResult.data ?? []);
        setZoneId(zonesResult.data?.[0]?.id ?? "");
        setRestaurantAddress(settingsResult.data?.address ?? "");
        setRestaurantHours(settingsResult.data?.opening_hours ?? "");
        setAllowDeliveryCash(settingsResult.data?.allow_cash_on_delivery ?? true);
        setAllowPickupCash(settingsResult.data?.allow_pay_at_pickup ?? true);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const selectedZone = zones.find((zone) => zone.id === zoneId);
  const deliveryFee = fulfillment === "delivery" ? selectedZone?.delivery_fee ?? 0 : 0;
  const rawDiscount = appliedPromotion
    ? appliedPromotion.discountType === "percentage"
      ? Math.floor(subtotal * appliedPromotion.discountValue / 100)
      : appliedPromotion.discountValue
    : 0;
  const discount = appliedPromotion
    ? Math.min(subtotal, appliedPromotion.maximumDiscount === null ? rawDiscount : Math.min(rawDiscount, appliedPromotion.maximumDiscount))
    : 0;
  const total = subtotal + deliveryFee - discount;
  const isBelowMinimum = fulfillment === "delivery" && selectedZone !== undefined && subtotal < selectedZone.minimum_order;
  const isPromoBelowMinimum = appliedPromotion !== null && subtotal < appliedPromotion.minimumSubtotal;
  const isPaymentDisabled = fulfillment === "delivery" ? !allowDeliveryCash : !allowPickupCash;

  const checkoutBlocked = (
    !isReady ||
    items.length === 0 ||
    loading ||
    submitting ||
    !userId ||
    !customerName.trim() ||
    !isTogoPhone(phone.trim()) ||
    (fulfillment === "delivery" && (!selectedZone || address.trim().length < 3 || isBelowMinimum)) ||
    isPromoBelowMinimum ||
    isPaymentDisabled
  );

  async function applyPromotion() {
    if (!supabase) return;
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMessage("Saisissez un code promotionnel.");
      return;
    }
    setCheckingPromo(true);
    setPromoMessage("");
    const { data, error } = await supabase.rpc("get_public_promo_code", { p_code: code });
    setCheckingPromo(false);
    const promotion = Array.isArray(data) ? data[0] : null;
    if (error || !promotion) {
      setAppliedPromotion(null);
      setPromoMessage(error ? `Vérification impossible : ${error.message}` : "Ce code n’existe pas ou n’est pas actif.");
      return;
    }
    const now = Date.now();
    if (new Date(promotion.starts_at).getTime() > now || (promotion.ends_at && new Date(promotion.ends_at).getTime() <= now)) {
      setAppliedPromotion(null);
      setPromoMessage("Ce code n’est pas encore valable ou a expiré.");
      return;
    }
    if (promotion.usage_limit !== null && promotion.uses_count >= promotion.usage_limit) {
      setAppliedPromotion(null);
      setPromoMessage("Ce code a atteint sa limite d’utilisation.");
      return;
    }
    if (subtotal < promotion.minimum_subtotal) {
      setAppliedPromotion(null);
      setPromoMessage(`Le minimum d’achat est de ${formatXof(promotion.minimum_subtotal)}.`);
      return;
    }
    setAppliedPromotion({
      code: promotion.code,
      discountType: promotion.discount_type,
      discountValue: promotion.discount_value,
      maximumDiscount: promotion.maximum_discount,
      minimumSubtotal: promotion.minimum_subtotal,
    });
    setPromoMessage(`Code ${promotion.code} appliqué.`);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    if (!supabase || !userId || checkoutBlocked) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("create_customer_order", {
        p_items: items.map(({ dish, quantity, addons }) => ({ dish_id: dish.id, quantity, addon_ids: addons.map((addon) => addon.id) })),
        p_fulfillment_type: fulfillment,
        p_delivery_zone_id: fulfillment === "delivery" ? zoneId : null,
        p_delivery_address: fulfillment === "delivery" ? address.trim() : null,
        p_delivery_landmark: fulfillment === "delivery" ? landmark.trim() : "",
        p_customer_name: customerName.trim(),
        p_customer_phone: phone.trim(),
        p_customer_notes: notes.trim(),
        p_promo_code: appliedPromotion?.code ?? null,
      });
      if (error) {
        setErrorMessage(`Commande non créée : ${error.message}`);
        return;
      }
      const created = Array.isArray(data) ? data[0] : null;
      if (!created || typeof created.id !== "string") {
        setErrorMessage("La commande n’a pas pu être confirmée par le serveur. Le panier est conservé.");
        return;
      }
      clearCart();
      router.replace("/account/orders");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? `Commande non créée : ${error.message}` : "La commande n’a pas pu être créée.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!userId && !loading && supabase) {
    return (
      <main className="commerce-page">
        <section className="commerce-content commerce-empty">
          <p className="eyebrow">Dernière étape</p>
          <h1>Connectez-vous pour commander</h1>
          <p>La connexion permet de sécuriser la commande et de suivre son avancement.</p>
          <Link href="/account/login" className="primary-button">Se connecter</Link>
          <Link href="/account/register">Créer un compte</Link>
        </section>
      </main>
    );
  }
  if (!supabase) return <main className="commerce-page"><p className="admin-form-error">{errorMessage}</p></main>;

  return (
    <main className="commerce-page">
      <header className="commerce-header"><Link href="/cart" className="brand"><strong>← Panier</strong></Link><Link href="/account">Mon compte</Link></header>
      <section className="commerce-content">
        <p className="eyebrow">Finaliser</p>
        <h1>Votre commande</h1>
        {loading ? <p role="status">Préparation de la commande...</p> : (
          <form className="checkout-layout" onSubmit={(event) => void submit(event)}>
            <div className="checkout-form-fields">
              <section className="checkout-section">
                <h2>Vos coordonnées</h2>
                <label>Nom complet<input required maxLength={120} value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></label>
                <label>Téléphone (+228)<input type="tel" inputMode="tel" pattern="\+228[0-9]{8}" required value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
              </section>
              <section className="checkout-section">
                <h2>Mode de réception</h2>
                <div className="fulfillment-options">
                  <label><input type="radio" name="fulfillment" checked={fulfillment === "pickup"} onChange={() => setFulfillment("pickup")} /> Retrait au restaurant</label>
                  <label><input type="radio" name="fulfillment" checked={fulfillment === "delivery"} disabled={zones.length === 0} onChange={() => setFulfillment("delivery")} /> Livraison {zones.length === 0 && "(aucune zone configurée)"}</label>
                </div>
                {fulfillment === "pickup" ? (
                  <p className="checkout-note">{restaurantAddress || "Adresse du restaurant à confirmer."}{restaurantHours ? <><br />{restaurantHours}</> : null}</p>
                ) : (
                  <>
                    <label>Zone de livraison
                      <select value={zoneId} onChange={(event) => setZoneId(event.target.value)} required>
                        {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.neighborhood}, {zone.city} — {formatXof(zone.delivery_fee)}</option>)}
                      </select>
                    </label>
                    {selectedZone && <p className="checkout-note">Délai estimé : {selectedZone.estimated_minutes} min. Minimum : {formatXof(selectedZone.minimum_order)}.</p>}
                    <label>Adresse précise<input required maxLength={300} value={address} onChange={(event) => setAddress(event.target.value)} /></label>
                    <label>Repère / indication<textarea maxLength={300} value={landmark} onChange={(event) => setLandmark(event.target.value)} /></label>
                  </>
                )}
              </section>
              <section className="checkout-section">
                <h2>Paiement</h2>
                <p>{fulfillment === "delivery" ? "Paiement à la livraison" : "Paiement au comptoir lors du retrait"}</p>
                <p className="checkout-note">Le paiement Mobile Money et les cartes seront proposés après validation du prestataire de paiement. Aucun paiement en ligne n’est simulé.</p>
                {isPaymentDisabled && <p className="admin-form-error">Ce mode de paiement est momentanément désactivé par le restaurant.</p>}
              </section>
              <section className="checkout-section">
                <h2>Code promotionnel</h2>
                <div className="promo-entry">
                  <label htmlFor="promo-code">Code</label>
                  <input id="promo-code" value={promoInput} maxLength={30} onChange={(event) => {
                    setPromoInput(event.target.value.toUpperCase());
                    setAppliedPromotion(null);
                    setPromoMessage("");
                  }} />
                  <button type="button" className="photo-action" disabled={checkingPromo || !promoInput.trim()} onClick={() => void applyPromotion()}>
                    {checkingPromo ? "Vérification..." : "Appliquer"}
                  </button>
                </div>
                {promoMessage && <p className={appliedPromotion ? "admin-form-success" : "admin-form-error"} role="status">{promoMessage}</p>}
              </section>
              <section className="checkout-section">
                <h2>Instructions pour le restaurant</h2>
                <label>Notes (facultatif)<textarea maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
              </section>
            </div>
            <aside className="cart-summary">
              <h2>Récapitulatif</h2>
              {items.map(({ dish, quantity, addons }) => {
                const unitPrice = dish.price + addons.reduce((sum, addon) => sum + addon.priceExtra, 0);
                return <div key={`${dish.id}:${addons.map((addon) => addon.id).sort().join(",")}`}><span>{dish.name} × {quantity}{addons.length > 0 && <small> · {addons.map((addon) => addon.name).join(", ")}</small>}</span><strong>{formatXof(unitPrice * quantity)}</strong></div>;
              })}
              <div><span>Sous-total</span><strong>{formatXof(subtotal)}</strong></div>
              <div><span>Livraison</span><strong>{fulfillment === "delivery" && selectedZone ? formatXof(deliveryFee) : "0 FCFA"}</strong></div>
              {appliedPromotion && <div><span>Remise ({appliedPromotion.code})</span><strong>−{formatXof(discount)}</strong></div>}
              <div className="cart-total"><span>Total à régler</span><strong>{formatXof(total)}</strong></div>
              {isBelowMinimum && <p className="admin-form-error">Le minimum de commande de cette zone n’est pas atteint.</p>}
              {isPromoBelowMinimum && <p className="admin-form-error">Le minimum d’achat pour ce code n’est plus atteint.</p>}
              {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
              <button type="submit" className="primary-button" disabled={checkoutBlocked}>{submitting ? "Création..." : "Confirmer la commande"}</button>
              <p className="checkout-note">Les prix et disponibilités sont revérifiés côté serveur avant l’enregistrement.</p>
            </aside>
          </form>
        )}
      </section>
    </main>
  );
}
