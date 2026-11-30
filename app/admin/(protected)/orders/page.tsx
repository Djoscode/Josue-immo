import Link from "next/link";
import OrderOperations from "./OrderOperations";

export default function AdminOrdersPage() {
  return (
    <main className="admin-operations-page">
      <header className="admin-operations-header">
        <Link href="/admin/dashboard">← Tableau de bord</Link>
        <h1>Commandes</h1>
      </header>
      <OrderOperations />
    </main>
  );
}
