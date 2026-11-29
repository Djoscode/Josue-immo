"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Image from "next/image";
import { ArrowLeft, Search, X } from "lucide-react";
import { demoCategories, demoDishes, MenuDish } from "@/app/data/menu";
import RestaurantMark from "@/app/components/RestaurantMark";

function MenuContent() {
  const [query, setQuery] = useState("");
  const [selectedDish, setSelectedDish] = useState<MenuDish | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get("category");
  const [category, setCategory] = useState(
    requestedCategory && demoCategories.some((item) => item.id === requestedCategory) ? requestedCategory : "all",
  );
  const table = searchParams.get("table");

  const filtered = useMemo(() => demoDishes.filter((dish) => {
    const matchesCategory = category === "all" || dish.categoryId === category;
    const matchesQuery = `${dish.name} ${dish.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  }), [query, category]);
  const firstImageDishId = filtered.find((dish) => dish.image)?.id;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedDish && !dialog.open) dialog.showModal();
    if (!selectedDish && dialog.open) dialog.close();
  }, [selectedDish]);

  return (
    <div className="menu-page">
      <header className="menu-header">
        <Link href="/" className="brand" aria-label="MONICA RESTO, accueil">
          <RestaurantMark />
          <span className="brand-wordmark"><strong>MONICA</strong><small>RESTO</small></span>
        </Link>
        <nav className="menu-header-nav" aria-label="Navigation">
          <Link href="/#specialites">Spécialités</Link>
          <Link href="/#cuisine">Notre expérience</Link>
          <Link href="/menu" aria-current="page">Le menu</Link>
        </nav>
        <Link href="/" className="back-link"><ArrowLeft size={16} /> Accueil</Link>
      </header>

      <main>
        <section className="menu-hero">
          <div className="menu-hero-inner">
            <p className="eyebrow">La carte MONICA RESTO</p>
            <h1>Menu</h1>
            <p className="sr-only">Des plats généreux et des saveurs à partager, préparés pour le plaisir de se retrouver.</p>
            {table && /^T([0-9]{2})$/.test(table) && <p className="table-indicator">Table {table}</p>}
            <span className="menu-hero-note">Carte de démonstration. Prix à confirmer.</span>
          </div>
          <div className="menu-hero-visual">
            <Image src="/images/menu/grillades/poulet-braise.jpg" alt="Poulet braisé accompagné de riz" fill priority sizes="(max-width: 720px) 80vw, 40vw" />
          </div>
        </section>

        <div className="menu-controls">
          <label className="search-box">
            <Search size={18} />
            <span className="sr-only">Rechercher un plat</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un plat..." />
          </label>
          <div className="category-scroll" role="group" aria-label="Filtrer par catégorie">
            <button type="button" aria-pressed={category === "all"} className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}>Tout</button>
            {demoCategories.map((item) => (
              <button type="button" key={item.id} aria-pressed={category === item.id} className={category === item.id ? "active" : ""} onClick={() => setCategory(item.id)}>{item.name}</button>
            ))}
          </div>
        </div>

        <section className="menu-grid" aria-live="polite">
          {filtered.map((dish) => (
            <article className="menu-card" key={dish.id}>
              <button type="button" className="menu-card-trigger" aria-label={`Voir les détails de ${dish.name}`} onClick={() => setSelectedDish(dish)}>
                <div className="menu-card-image">
                  {dish.image ? (
                    <Image src={dish.image} alt={dish.imageAlt ?? dish.name} fill sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw" loading={dish.id === firstImageDishId ? "eager" : "lazy"} />
                  ) : (
                    <div className="missing-photo"><span>Photo du produit<br />à fournir</span></div>
                  )}
                  <span className={`availability ${dish.available ? "is-available" : "is-unavailable"}`}>
                    {dish.available ? "Disponible" : "Indisponible"}
                  </span>
                </div>
                <div className="menu-card-copy">
                  <p>{demoCategories.find((item) => item.id === dish.categoryId)?.name}</p>
                  <h2>{dish.name}</h2>
                  <span>{dish.description}</span>
                  <strong>{dish.price > 0 ? <>{dish.price.toLocaleString("fr-FR")} <small>FCFA</small></> : "Prix à confirmer"}</strong>
                </div>
              </button>
            </article>
          ))}
        </section>

        {filtered.length === 0 && (
          <div className="empty-state"><h2>Aucun plat trouvé</h2><p>Essayez une autre recherche ou catégorie.</p></div>
        )}
        <dialog
          ref={dialogRef}
          className="menu-detail-dialog"
          aria-labelledby="menu-detail-title"
          onClose={() => setSelectedDish(null)}
          onClick={(event) => {
            if (event.target === dialogRef.current) setSelectedDish(null);
          }}
        >
          {selectedDish && (
            <div className="menu-detail-layout">
              <div className="menu-detail-image">
                {selectedDish.image
                  ? <Image src={selectedDish.image} alt={selectedDish.imageAlt ?? selectedDish.name} fill sizes="(max-width: 680px) 100vw, 45vw" />
                  : <div className="missing-photo"><span>Photo du produit<br />à fournir</span></div>}
              </div>
              <div className="menu-detail-copy">
                <button type="button" className="menu-detail-close" aria-label="Fermer les détails" onClick={() => setSelectedDish(null)}><X size={19} /></button>
                <p>{demoCategories.find((item) => item.id === selectedDish.categoryId)?.name}</p>
                <h2 id="menu-detail-title">{selectedDish.name}</h2>
                <span className={`availability ${selectedDish.available ? "is-available" : "is-unavailable"}`}>
                  {selectedDish.available ? "Disponible" : "Indisponible"}
                </span>
                <p className="menu-detail-description">{selectedDish.description}</p>
                <strong>{selectedDish.price > 0 ? <>{selectedDish.price.toLocaleString("fr-FR")} <small>FCFA</small></> : "Prix à confirmer"}</strong>
              </div>
            </div>
          )}
        </dialog>
      </main>
      <footer className="site-footer">
        <Link href="/" className="footer-brand">MONICA <span>RESTO</span></Link>
        <p>Le goût du plaisir.</p>
        <span className="footer-meta">© {new Date().getFullYear()} MONICA RESTO</span>
      </footer>
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="empty-state"><h2>Chargement du menu...</h2></div>}>
      <MenuContent />
    </Suspense>
  );
}
