"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { MenuDish } from "@/app/data/menu";

export type CartAddon = { id: string; name: string; priceExtra: number };
export type CartLine = { dish: MenuDish; quantity: number; addons: CartAddon[] };

type CartContextValue = {
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  isReady: boolean;
  addItem: (dish: MenuDish, addons?: CartAddon[]) => void;
  setQuantity: (lineKey: string, quantity: number) => void;
  removeItem: (lineKey: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "monica-resto-cart";
const CHANGE_EVENT = "monica-resto-cart-change";

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<CartLine>;
  return Boolean(
    line.dish &&
    typeof line.dish === "object" &&
    typeof line.dish.id === "string" &&
    typeof line.dish.name === "string" &&
    typeof line.dish.price === "number" &&
    typeof line.quantity === "number" &&
    Number.isInteger(line.quantity) &&
    line.quantity > 0 &&
    line.quantity <= 20 &&
    (line.addons === undefined || (Array.isArray(line.addons) && line.addons.every((addon) =>
      addon && typeof addon.id === "string" && typeof addon.name === "string" && typeof addon.priceExtra === "number"
    ))),
  );
}

export function getCartLineKey(line: Pick<CartLine, "dish" | "addons">) {
  return `${line.dish.id}:${line.addons.map((addon) => addon.id).sort().join(",")}`;
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch (error) {
    console.error("Impossible de lire le panier enregistré:", error);
    return "[]";
  }
}

function getServerSnapshot() {
  return null;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function parseCart(snapshot: string | null): CartLine[] {
  if (!snapshot) return [];
  try {
    const parsed: unknown = JSON.parse(snapshot);
    return Array.isArray(parsed)
      ? parsed.filter(isCartLine).map((line) => ({ ...line, addons: line.addons ?? [] }))
      : [];
  } catch (error) {
    console.error("Le panier enregistré est invalide:", error);
    return [];
  }
}

function updateCart(update: (current: CartLine[]) => CartLine[]) {
  const current = parseCart(getSnapshot());
  const next = update(current);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch (error) {
    console.error("Impossible d’enregistrer le panier sur cet appareil:", error);
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const items = useMemo(() => parseCart(snapshot), [snapshot]);
  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + (item.dish.price + item.addons.reduce((sum, addon) => sum + addon.priceExtra, 0)) * item.quantity, 0),
    isReady: snapshot !== null,
    addItem(dish, addons = []) {
      updateCart((current) => {
        const key = getCartLineKey({ dish, addons });
        const existing = current.find((item) => getCartLineKey(item) === key);
        if (!existing) return [...current, { dish, addons, quantity: 1 }];
        if (existing.quantity >= 20) return current;
        return current.map((item) => getCartLineKey(item) === key
          ? { ...item, dish, addons, quantity: item.quantity + 1 }
          : item);
      });
    },
    setQuantity(lineKey, quantity) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return;
      updateCart((current) => current.map((item) => getCartLineKey(item) === lineKey ? { ...item, quantity } : item));
    },
    removeItem(lineKey) {
      updateCart((current) => current.filter((item) => getCartLineKey(item) !== lineKey));
    },
    clearCart() {
      updateCart(() => []);
    },
  }), [items, snapshot]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart doit être utilisé dans un CartProvider.");
  return value;
}
