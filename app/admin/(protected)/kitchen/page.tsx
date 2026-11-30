import Link from "next/link";
import OrderOperations from "../orders/OrderOperations";

export default function KitchenPage() {
  return (
    <main className="admin-operations-page kitchen-page">
      <header className="admin-operations-header">
        <Link href="/admin/dashboard">← Tableau de bord</Link>
        <h1>Écran cuisine</h1>
        <p>Commandes à confirmer, en préparation ou prêtes.</p>
      </header>
      <OrderOperations kitchenOnly />
    </main>
  );
}
