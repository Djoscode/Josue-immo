"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import CartLink from "@/app/components/CartLink";
import RestaurantMark from "@/app/components/RestaurantMark";
import { getCartLineKey, useCart } from "@/app/components/CartProvider";
import { formatXof } from "@/lib/commerce";

export default function CartPage() {
  const { items, subtotal, isReady, setQuantity, removeItem } = useCart();

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="brand"><RestaurantMark /><span className="brand-wordmark"><strong>MONICA</strong><small>RESTO</small></span></Link>
        <CartLink />
      </header>
      <section className="commerce-content" aria-labelledby="cart-title">
        <p className="eyebrow">Votre sélection</p>
        <h1 id="cart-title">Votre panier</h1>
        {!isReady ? (
          <p role="status">Récupération du panier...</p>
        ) : items.length === 0 ? (
          <div className="commerce-empty">
            <p>Votre panier est vide.</p>
            <Link href="/menu" className="primary-button">Découvrir le menu</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-lines">
              {items.map(({ dish, quantity, addons }) => {
                const lineKey = getCartLineKey({ dish, addons });
                const unitPrice = dish.price + addons.reduce((sum, addon) => sum + addon.priceExtra, 0);
                return (
                <article className="cart-line" key={lineKey}>
                  <div className="cart-line-image">
                    {dish.image && <Image src={dish.image} alt="" fill sizes="100px" unoptimized={dish.image.startsWith("http")} />}
                  </div>
                  <div className="cart-line-info">
                    <h2>{dish.name}</h2>
                    <p>{formatXof(dish.price)} / unité</p>
                    <strong>{formatXof(unitPrice * quantity)}</strong>
                    {addons.length > 0 && <p className="cart-addon-list">Suppléments : {addons.map((addon) => `${addon.name} (+${formatXof(addon.priceExtra)})`).join(", ")}</p>}
                  </div>
                  <div className="cart-line-actions">
                    <div className="quantity-control" aria-label={`Quantité de ${dish.name}`}>
                      <button type="button" aria-label={`Réduire ${dish.name}`} disabled={quantity <= 1} onClick={() => setQuantity(lineKey, quantity - 1)}><Minus size={16} /></button>
                      <span>{quantity}</span>
                      <button type="button" aria-label={`Augmenter ${dish.name}`} disabled={quantity >= 20} onClick={() => setQuantity(lineKey, quantity + 1)}><Plus size={16} /></button>
                    </div>
                    <button type="button" className="cart-remove" onClick={() => removeItem(lineKey)}><Trash2 size={15} /> Retirer</button>
                  </div>
                </article>
                );
              })}
            </div>
            <aside className="cart-summary">
              <h2>Récapitulatif</h2>
              <div><span>Sous-total</span><strong>{formatXof(subtotal)}</strong></div>
              <p>Les frais de livraison seront calculés selon la zone choisie.</p>
              <Link href="/checkout" className="primary-button">Continuer la commande</Link>
              <Link href="/menu" className="text-link">Ajouter d’autres produits</Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
