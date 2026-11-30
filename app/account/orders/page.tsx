"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type CustomerOrder = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  fulfillment_type: string;
  discount: number;
  promo_code: string | null;
  total: number;
  created_at: string;
};
type CustomerNotification = { id: string; title: string; message: string; read_at: string | null; created_at: string };

const statusLabels: Record<string, string> = {
  received: "Commande reçue",
  confirmed: "Confirmée",
  preparing: "En préparation",
  ready: "Prête",
  out_for_delivery: "En cours de livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

function parseNotification(value: unknown): CustomerNotification | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.title !== "string" ||
    typeof record.message !== "string" ||
    !(record.read_at === null || typeof record.read_at === "string") ||
    typeof record.created_at !== "string"
  ) return null;
  return {
    id: record.id,
    title: record.title,
    message: record.message,
    read_at: record.read_at,
    created_at: record.created_at,
  };
}

export default function CustomerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotification[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    let orderChannel: ReturnType<typeof client.channel> | null = null;
    void client.auth.getUser().then(async ({ data, error }) => {
      if (!active) return;
      if (error || !data.user) {
        router.replace("/account/login");
        return;
      }
      const [result, notificationsResult] = await Promise.all([
        client
          .from("orders")
          .select("id,order_number,status,payment_status,fulfillment_type,discount,promo_code,total,created_at")
          .order("created_at", { ascending: false }),
        client.from("customer_notifications").select("id,title,message,read_at,created_at").order("created_at", { ascending: false }).limit(20),
      ]);
      if (!active) return;
      if (result.error || notificationsResult.error) {
        setErrorMessage(`Impossible de charger votre suivi : ${(result.error ?? notificationsResult.error)?.message ?? "erreur inconnue"}`);
      } else {
        setOrders(result.data ?? []);
        setNotifications(notificationsResult.data ?? []);
      }
      setIsLoading(false);
      orderChannel = client
        .channel(`customer-order-updates-${data.user.id}`)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "customer_notifications",
          filter: `user_id=eq.${data.user.id}`,
        }, (payload) => {
          const notification = parseNotification(payload.new);
          if (notification) setNotifications((current) => [notification, ...current].slice(0, 20));
        })
        .subscribe();
    });
    return () => {
      active = false;
      if (orderChannel) void client.removeChannel(orderChannel);
    };
  }, [router]);

  async function markAsRead(notification: CustomerNotification) {
    if (!supabase || notification.read_at) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("customer_notifications").update({ read_at: readAt }).eq("id", notification.id);
    if (error) {
      setErrorMessage(`La notification n’a pas été marquée comme lue : ${error.message}`);
      return;
    }
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, read_at: readAt } : item));
  }

  if (!supabase) return <main className="commerce-page"><p className="admin-form-error">Le service de commande n’est pas configuré.</p></main>;

  return (
    <main className="commerce-page">
      <header className="commerce-header"><Link href="/account" className="brand"><strong>MONICA RESTO</strong></Link><Link href="/menu">Retour au menu</Link></header>
      <section className="commerce-content">
        <p className="eyebrow">Suivi</p><h1>Mes commandes</h1>
        {errorMessage && <p className="commerce-message" role="alert">{errorMessage}</p>}
        {notifications.length > 0 && (
          <section className="customer-notifications" aria-label="Notifications de commande">
            <h2>Notifications</h2>
            {notifications.map((notification) => (
              <article className={notification.read_at ? "notification-card is-read" : "notification-card"} key={notification.id}>
                <div><strong>{notification.title}</strong><p>{notification.message}</p><small>{new Date(notification.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" })}</small></div>
                {!notification.read_at && <button type="button" onClick={() => void markAsRead(notification)}>Marquer comme lue</button>}
              </article>
            ))}
          </section>
        )}
        {isLoading ? <p role="status">Chargement de vos commandes...</p> : orders.length === 0 ? (
          <div className="commerce-empty"><p>Vous n’avez pas encore de commande.</p><Link href="/menu" className="primary-button">Voir le menu</Link></div>
        ) : (
          <div className="order-list">
            {orders.map((order) => (
              <article className="order-card" key={order.id}>
                <div><p>{new Date(order.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" })}</p><h2>{order.order_number}</h2></div>
                <p><strong>{statusLabels[order.status] ?? order.status}</strong><br />{order.fulfillment_type === "delivery" ? "Livraison" : "Retrait"}</p>
                <p>{formatXof(order.total)}{order.promo_code ? <><br /><small>Code {order.promo_code} · remise {formatXof(order.discount)}</small></> : null}<br /><small>Paiement : {order.payment_status === "paid" ? "confirmé" : "à régler à la réception"}</small></p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
