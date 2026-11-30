"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type OrderStatus = "received" | "confirmed" | "preparing" | "ready" | "out_for_delivery" | "delivered" | "cancelled";
type OrderItem = {
  id: string;
  dish_name: string;
  quantity: number;
  line_total: number;
  addon_snapshot: { name: string; price_extra: number }[];
};
type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: "delivery" | "pickup";
  delivery_city: string | null;
  delivery_neighborhood: string | null;
  delivery_address: string | null;
  delivery_landmark: string;
  customer_notes: string;
  payment_method: string;
  payment_status: string;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  promo_code: string | null;
  total: number;
  created_at: string;
  order_items: OrderItem[];
};

const statusLabels: Record<OrderStatus, string> = {
  received: "Reçue",
  confirmed: "Confirmée",
  preparing: "En préparation",
  ready: "Prête",
  out_for_delivery: "En livraison",
  delivered: "Terminée",
  cancelled: "Annulée",
};

const statusFlow: Record<OrderStatus, OrderStatus[]> = {
  received: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

function isOrderStatus(value: string): value is OrderStatus {
  return Object.prototype.hasOwnProperty.call(statusLabels, value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function parseOrder(value: unknown): Order | null {
  if (!isRecord(value) || !Array.isArray(value.order_items)) return null;
  const { id, order_number, customer_name, customer_phone, fulfillment_type, delivery_city, delivery_neighborhood, delivery_address, delivery_landmark, customer_notes, payment_method, payment_status, status, subtotal, delivery_fee, discount, promo_code, total, created_at } = value;
  if (
    typeof id !== "string" ||
    typeof order_number !== "string" ||
    typeof customer_name !== "string" ||
    typeof customer_phone !== "string" ||
    (fulfillment_type !== "delivery" && fulfillment_type !== "pickup") ||
    !(delivery_city === null || typeof delivery_city === "string") ||
    !(delivery_neighborhood === null || typeof delivery_neighborhood === "string") ||
    !(delivery_address === null || typeof delivery_address === "string") ||
    typeof delivery_landmark !== "string" ||
    typeof customer_notes !== "string" ||
    typeof payment_method !== "string" ||
    typeof payment_status !== "string" ||
    typeof status !== "string" ||
    !isOrderStatus(status) ||
    typeof subtotal !== "number" ||
    typeof delivery_fee !== "number" ||
    typeof discount !== "number" ||
    !(promo_code === null || typeof promo_code === "string") ||
    typeof total !== "number" ||
    typeof created_at !== "string"
  ) return null;

  const orderItems: OrderItem[] = [];
  for (const rawItem of value.order_items) {
    if (
      !isRecord(rawItem) ||
      typeof rawItem.id !== "string" ||
      typeof rawItem.dish_name !== "string" ||
      typeof rawItem.quantity !== "number" ||
      typeof rawItem.line_total !== "number" ||
      !Array.isArray(rawItem.addon_snapshot)
    ) return null;
    const addonSnapshot: OrderItem["addon_snapshot"] = [];
    for (const addon of rawItem.addon_snapshot) {
      if (!isRecord(addon) || typeof addon.name !== "string" || typeof addon.price_extra !== "number") return null;
      addonSnapshot.push({ name: addon.name, price_extra: addon.price_extra });
    }
    orderItems.push({ id: rawItem.id, dish_name: rawItem.dish_name, quantity: rawItem.quantity, line_total: rawItem.line_total, addon_snapshot: addonSnapshot });
  }

  return {
    id,
    order_number,
    customer_name,
    customer_phone,
    fulfillment_type,
    delivery_city,
    delivery_neighborhood,
    delivery_address,
    delivery_landmark,
    customer_notes,
    payment_method,
    payment_status,
    status,
    subtotal,
    delivery_fee,
    discount,
    promo_code,
    total,
    created_at,
    order_items: orderItems,
  };
}

export default function OrderOperations({ kitchenOnly = false }: { kitchenOnly?: boolean }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const loadOrders = useCallback(async () => {
    const client = supabase;
    if (!client) return;
    const result = await client
      .from("orders")
      .select("id,order_number,customer_name,customer_phone,fulfillment_type,delivery_city,delivery_neighborhood,delivery_address,delivery_landmark,customer_notes,payment_method,payment_status,status,subtotal,delivery_fee,discount,promo_code,total,created_at,order_items(id,dish_name,quantity,line_total,addon_snapshot)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (result.error) {
      setMessage(`Impossible de charger les commandes : ${result.error.message}`);
    } else {
      const parsedOrders = (result.data ?? []).map(parseOrder);
      if (parsedOrders.some((order) => order === null)) {
        setMessage("Les données reçues pour une ou plusieurs commandes sont incomplètes.");
      } else {
        setOrders(parsedOrders.filter((order): order is Order => order !== null));
        setMessage("");
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadOrders(), 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const visibleOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (kitchenOnly && !["received", "confirmed", "preparing", "ready"].includes(order.status)) return false;
      return !normalizedQuery ||
        order.order_number.toLowerCase().includes(normalizedQuery) ||
        order.customer_name.toLowerCase().includes(normalizedQuery) ||
        order.customer_phone.includes(normalizedQuery);
    });
  }, [orders, query, kitchenOnly]);

  async function changeStatus(order: Order, status: OrderStatus) {
    if (!supabase || !statusFlow[order.status].includes(status)) return;
    setWorkingId(order.id);
    setMessage("");
    const { error } = await supabase.from("orders").update({ status }).eq("id", order.id);
    if (error) {
      setMessage(`Le statut de ${order.order_number} n’a pas été modifié : ${error.message}`);
    } else {
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item));
    }
    setWorkingId(null);
  }

  if (!supabase) return <p className="admin-form-error">Supabase n’est pas configuré.</p>;

  return (
    <div className="order-operations">
      <label className="order-search">Rechercher une commande
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="N° de commande, nom ou téléphone" />
      </label>
      {message && <p className="admin-action-status error" role="alert">{message}</p>}
      {loading ? <p role="status">Chargement des commandes...</p> : visibleOrders.length === 0 ? (
        <p className="admin-empty-state">Aucune commande ne correspond à la recherche.</p>
      ) : visibleOrders.map((order) => (
        <article className="admin-order-card" key={order.id}>
          <header>
            <div><p>{new Date(order.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" })}</p><h2>{order.order_number}</h2></div>
            <span className={`order-status order-status-${order.status}`}>{statusLabels[order.status]}</span>
          </header>
          <div className="admin-order-customer">
            <strong>{order.customer_name}</strong>
            <a href={`tel:${order.customer_phone}`}>{order.customer_phone}</a>
            <span>{order.fulfillment_type === "delivery" ? "Livraison" : "Retrait"}</span>
          </div>
          {order.fulfillment_type === "delivery" && (
            <p className="admin-order-address">{order.delivery_address}, {order.delivery_neighborhood}, {order.delivery_city}{order.delivery_landmark ? ` — Repère : ${order.delivery_landmark}` : ""}</p>
          )}
          <ul className="admin-order-items">
            {order.order_items.map((item) => <li key={item.id}><span>{item.quantity} × {item.dish_name}{item.addon_snapshot.length > 0 && <small> · {item.addon_snapshot.map((addon) => addon.name).join(", ")}</small>}</span><strong>{formatXof(item.line_total)}</strong></li>)}
          </ul>
          {order.customer_notes && <p className="admin-order-notes"><strong>Note :</strong> {order.customer_notes}</p>}
          <footer>
            <span>{order.payment_method === "cash_on_delivery" ? "Paiement à la livraison" : "Paiement au retrait"} · {order.payment_status === "paid" ? "Payée" : "À régler"}</span>
            <strong>{formatXof(order.total)}{order.promo_code ? ` (${order.promo_code} −${formatXof(order.discount)})` : ""}</strong>
          </footer>
          {statusFlow[order.status].length > 0 && (
            <label className="order-status-control">Mettre à jour le statut
              <select value="" disabled={workingId === order.id} onChange={(event) => {
                const nextStatus = event.target.value;
                if (isOrderStatus(nextStatus)) void changeStatus(order, nextStatus);
              }}>
                <option value="" disabled>Choisir une action</option>
                {statusFlow[order.status].map((status) => <option value={status} key={status}>{statusLabels[status]}</option>)}
              </select>
            </label>
          )}
        </article>
      ))}
    </div>
  );
}
