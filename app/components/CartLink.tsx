"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/app/components/CartProvider";

export default function CartLink() {
  const { itemCount } = useCart();
  return (
    <Link href="/cart" className="cart-link" aria-label={`Panier${itemCount ? `, ${itemCount} article${itemCount > 1 ? "s" : ""}` : ""}`}>
      <ShoppingBag size={18} />
      <span>Panier</span>
      {itemCount > 0 && <span className="cart-count" aria-hidden="true">{itemCount}</span>}
    </Link>
  );
}
