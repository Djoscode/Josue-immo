"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Image from "next/image";
import { ArrowLeft, Plus, Search, X } from "lucide-react";
import { demoCategories, demoDishes, mapMenuCategory, mapMenuDish, MenuCategory, MenuDish } from "@/app/data/menu";
import RestaurantMark from "@/app/components/RestaurantMark";
import SiteFooter from "@/app/components/SiteFooter";
import CartLink from "@/app/components/CartLink";
import { useCart } from "@/app/components/CartProvider";
import type { CartAddon } from "@/app/components/CartProvider";
import FavoriteButton from "@/app/components/FavoriteButton";
import { supabase } from "@/lib/supabase/client";

type RestaurantSettings = {
  name: string | null;
  slogan: string | null;
  address: string | null;
  phone: string | null;
  opening_hours: string | null;
  social_links: unknown;
};

type DishAddonOption = CartAddon & { available: boolean };

function MenuContent() {
  const { addItem } = useCart();
  const [query, setQuery] = useState("");
  const [selectedDish, setSelectedDish] = useState<MenuDish | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get("category");
  const [categories, setCategories] = useState<MenuCategory[]>(supabase ? [] : demoCategories);
  const [dishes, setDishes] = useState<MenuDish[]>(supabase ? [] : demoDishes);
  const [isDemoMenu, setIsDemoMenu] = useState(!supabase);
  const [restaurantSettings, setRestaurantSettings] = useState<RestaurantSettings | null>(null);
  const [dishAddons, setDishAddons] = useState<DishAddonOption[]>([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [addonsLoading, setAddonsLoading] = useState(false);
  const [addonsError, setAddonsError] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState("");
  const table = searchParams.get("table");

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let active = true;
    async function loadMenu(menuClient: NonNullable<typeof supabase>) {
      const [categoryResult, dishResult, settingsResult] = await Promise.all([
        menuClient.from("categories").select("id,name,sort_order").order("sort_order"),
        menuClient.from("dishes").select("id,name,description,price,category_id,image_url,available,popular,stock_quantity").order("sort_order"),
        menuClient.from("restaurant_settings").select("name,slogan,address,phone,opening_hours,social_links").eq("id", 1).maybeSingle(),
      ]);
      if (!active) return;
      const error = categoryResult.error ?? dishResult.error ?? settingsResult.error;
      if (error) {
        console.error("Impossible de charger le menu MONICA RESTO:", error.message);
        setLoadError(error.message);
        setCategories([]);
        setDishes([]);
        setIsLoading(false);
        return;
      }

      const databaseDishes = (dishResult.data ?? []).map(mapMenuDish);
      if (databaseDishes.length === 0) {
        setCategories(demoCategories);
        setDishes(demoDishes);
        setIsDemoMenu(true);
      } else {
        setCategories((categoryResult.data ?? []).map(mapMenuCategory));
        setDishes(databaseDishes);
        setIsDemoMenu(false);
      }
      setRestaurantSettings(settingsResult.data);
      setIsLoading(false);
    }

    void loadMenu(client);
    return () => {
      active = false;
    };
  }, []);

  const activeCategory = requestedCategory && categories.some((item) => item.id === requestedCategory)
    ? requestedCategory
    : "all";

  const filtered = useMemo(() => dishes.filter((dish) => {
    const matchesCategory = activeCategory === "all" || dish.categoryId === activeCategory;
    const matchesQuery = `${dish.name} ${dish.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  }), [dishes, query, activeCategory]);
  const firstImageDishId = filtered.find((dish) => dish.image)?.id;
  const menuHeroDish = dishes.find((dish) => dish.popular && dish.image) ?? dishes.find((dish) => dish.image);
  const selectedAddons = dishAddons.filter((addon) => selectedAddonIds.includes(addon.id));
  const selectedAddonsPrice = selectedAddons.reduce((sum, addon) => sum + addon.priceExtra, 0);

  function openDish(dish: MenuDish) {
    setSelectedDish(dish);
    setDishAddons([]);
    setSelectedAddonIds([]);
    setAddonsError("");
    setAddonsLoading(Boolean(supabase && !isDemoMenu));
  }

  function selectCategory(nextCategory: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextCategory === "all") params.delete("category");
    else params.set("category", nextCategory);
    const queryString = params.toString();
    router.replace(queryString ? `/menu?${queryString}` : "/menu", { scroll: false });
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedDish && !dialog.open) dialog.showModal();
    if (!selectedDish && dialog.open) dialog.close();
  }, [selectedDish]);

  useEffect(() => {
    const client = supabase;
    if (!client || !selectedDish || isDemoMenu) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void client
        .from("dish_addons")
        .select("id,name,price_extra,available")
        .eq("dish_id", selectedDish.id)
        .eq("available", true)
        .order("price_extra")
        .then(({ data, error }) => {
          if (!active) return;
          if (error) {
            setAddonsError(`Les suppléments n’ont pas pu être chargés : ${error.message}`);
          } else {
            setDishAddons((data ?? []).map((addon) => ({
              id: addon.id,
              name: addon.name,
              priceExtra: addon.price_extra,
              available: addon.available,
            })));
          }
          setAddonsLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [selectedDish, isDemoMenu]);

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
          <Link href="/account">Mon compte</Link>
        </nav>
        <div className="menu-header-actions">
          <Link href="/" className="back-link"><ArrowLeft size={16} /> Accueil</Link>
          <CartLink />
        </div>
      </header>

      <main>
        <section className="menu-hero">
          <div className="menu-hero-inner">
            <p className="eyebrow">La carte MONICA RESTO</p>
            <h1>Menu</h1>
            <p className="sr-only">Des plats généreux et des saveurs à partager, préparés pour le plaisir de se retrouver.</p>
            {table && /^T([0-9]{2})$/.test(table) && <p className="table-indicator">Table {table}</p>}
            <span className="menu-hero-note">
              {isLoading ? "Chargement de la carte..." : isDemoMenu ? "Carte de démonstration — prix à confirmer." : "Carte du restaurant"}
            </span>
          </div>
          <div className="menu-hero-visual">
            <Image
              src={menuHeroDish?.image ?? "/images/menu/grillades/poulet-braise.jpg"}
              alt={menuHeroDish?.imageAlt ?? "Poulet braisé accompagné de riz"}
              fill
              priority
              unoptimized={Boolean(menuHeroDish?.image?.startsWith("http"))}
              sizes="(max-width: 720px) 80vw, 40vw"
            />
          </div>
        </section>

        <div className="menu-controls">
          <label className="search-box">
            <Search size={18} />
            <span className="sr-only">Rechercher un plat</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un plat..." />
          </label>
          <div className="category-scroll" role="group" aria-label="Filtrer par catégorie">
            <button type="button" aria-pressed={activeCategory === "all"} className={activeCategory === "all" ? "active" : ""} onClick={() => selectCategory("all")}>Tout</button>
            {categories.map((item) => (
              <button type="button" key={item.id} aria-pressed={activeCategory === item.id} className={activeCategory === item.id ? "active" : ""} onClick={() => selectCategory(item.id)}>{item.name}</button>
            ))}
          </div>
          {loadError && <p className="menu-load-error" role="alert">Le menu n’a pas pu être chargé. Réessayez plus tard ou contactez le restaurant.</p>}
        </div>

        <section className="menu-grid" aria-live="polite">
          {filtered.map((dish) => (
            <article className="menu-card" key={dish.id}>
              <button type="button" className="menu-card-trigger" aria-label={`Voir les détails de ${dish.name}`} onClick={() => openDish(dish)}>
                <div className="menu-card-image">
                  {dish.image ? (
                    <Image src={dish.image} alt={dish.imageAlt ?? dish.name} fill sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw" loading={dish.id === firstImageDishId ? "eager" : "lazy"} unoptimized={dish.image.startsWith("http")} />
                  ) : (
                    <div className="missing-photo"><span>Photo du produit<br />à fournir</span></div>
                  )}
                  <span className={`availability ${dish.available ? "is-available" : "is-unavailable"}`}>
                    {dish.available ? "Disponible" : "Indisponible"}
                  </span>
                </div>
                <div className="menu-card-copy">
                  <p>{categories.find((item) => item.id === dish.categoryId)?.name ?? "Autres"}</p>
                  <h2>{dish.name}</h2>
                  <span>{dish.description}</span>
                  <strong>{dish.price > 0 ? <>{dish.price.toLocaleString("fr-FR")} <small>FCFA</small></> : "Prix à confirmer"}</strong>
                </div>
              </button>
              {!isDemoMenu && dish.available && dish.price > 0 && (
                <button type="button" className="menu-add-button" onClick={() => addItem(dish)}>
                  <Plus size={16} /> Ajouter au panier
                </button>
              )}
            </article>
          ))}
        </section>

        {isLoading && <p className="empty-state" role="status">Chargement du menu...</p>}
        {!isLoading && !loadError && filtered.length === 0 && (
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
                  ? <Image src={selectedDish.image} alt={selectedDish.imageAlt ?? selectedDish.name} fill sizes="(max-width: 680px) 100vw, 45vw" unoptimized={selectedDish.image.startsWith("http")} />
                  : <div className="missing-photo"><span>Photo du produit<br />à fournir</span></div>}
              </div>
              <div className="menu-detail-copy">
                <button type="button" className="menu-detail-close" aria-label="Fermer les détails" onClick={() => setSelectedDish(null)}><X size={19} /></button>
                <p>{categories.find((item) => item.id === selectedDish.categoryId)?.name ?? "Autres"}</p>
                <h2 id="menu-detail-title">{selectedDish.name}</h2>
                {!isDemoMenu && <FavoriteButton dishId={selectedDish.id} />}
                <span className={`availability ${selectedDish.available ? "is-available" : "is-unavailable"}`}>
                  {selectedDish.available ? "Disponible" : "Indisponible"}
                </span>
                <p className="menu-detail-description">{selectedDish.description}</p>
                <strong>{selectedDish.price > 0 ? <>{(selectedDish.price + selectedAddonsPrice).toLocaleString("fr-FR")} <small>FCFA</small></> : "Prix à confirmer"}</strong>
                {addonsLoading && <p className="checkout-note" role="status">Chargement des suppléments...</p>}
                {addonsError && <p className="admin-form-error" role="alert">{addonsError}</p>}
                {dishAddons.length > 0 && (
                  <fieldset className="dish-addon-options">
                    <legend>Personnalisez votre plat</legend>
                    {dishAddons.map((addon) => (
                      <label key={addon.id}>
                        <input
                          type="checkbox"
                          checked={selectedAddonIds.includes(addon.id)}
                          onChange={(event) => setSelectedAddonIds((current) => event.target.checked
                            ? [...current, addon.id]
                            : current.filter((id) => id !== addon.id))}
                        />
                        <span>{addon.name}</span>
                        <strong>+{addon.priceExtra.toLocaleString("fr-FR")} FCFA</strong>
                      </label>
                    ))}
                  </fieldset>
                )}
                {!isDemoMenu && selectedDish.available && selectedDish.price > 0 && (
                  <button type="button" className="menu-add-button" disabled={addonsLoading || Boolean(addonsError)} onClick={() => { addItem(selectedDish, selectedAddons); setSelectedDish(null); }}>
                    <Plus size={16} /> Ajouter au panier · {(selectedDish.price + selectedAddonsPrice).toLocaleString("fr-FR")} FCFA
                  </button>
                )}
              </div>
            </div>
          )}
        </dialog>
      </main>
      <SiteFooter
        name={restaurantSettings?.name}
        slogan={restaurantSettings?.slogan}
        address={restaurantSettings?.address}
        phone={restaurantSettings?.phone}
        openingHours={restaurantSettings?.opening_hours}
        socialLinks={restaurantSettings?.social_links}
      />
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
