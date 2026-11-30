import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import { demoCategories, demoDishes, mapMenuCategory, mapMenuDish } from "@/app/data/menu";
import RestaurantMark from "@/app/components/RestaurantMark";
import HomepageSlider from "@/app/components/HomepageSlider";
import SiteFooter from "@/app/components/SiteFooter";
import CartLink from "@/app/components/CartLink";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const popularDishes = ["10", "11", "3"]
  .map((id) => demoDishes.find((dish) => dish.id === id))
  .filter((dish) => dish !== undefined);

const featuredCategories = ["entrees", "grillades", "poissons", "burgers", "pizzas", "boissons", "desserts"];

async function loadHomepageData() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { categories: demoCategories, dishes: demoDishes, settings: null, error: false, isDemo: true };
  }

  const [categoryResult, dishResult, settingsResult] = await Promise.all([
    supabase.from("categories").select("id,name,sort_order").order("sort_order"),
    supabase.from("dishes").select("id,name,description,price,category_id,image_url,available,popular,stock_quantity").order("sort_order"),
    supabase.from("restaurant_settings").select("name,slogan,description,phone,address,opening_hours,social_links").eq("id", 1).maybeSingle(),
  ]);
  const error = categoryResult.error ?? dishResult.error ?? settingsResult.error;
  if (error) {
    console.error("Impossible de charger le contenu public de MONICA RESTO:", error.message);
    return { categories: [], dishes: [], settings: null, error: true, isDemo: false };
  }

  const databaseDishes = (dishResult.data ?? []).map(mapMenuDish);
  if (databaseDishes.length === 0) {
    return {
      categories: demoCategories,
      dishes: demoDishes,
      settings: settingsResult.data,
      error: false,
      isDemo: true,
    };
  }

  return {
    categories: (categoryResult.data ?? []).map(mapMenuCategory),
    dishes: databaseDishes,
    settings: settingsResult.data,
    error: false,
    isDemo: false,
  };
}

export default async function Home() {
  const homepageData = await loadHomepageData();
  const popularDatabaseDishes = homepageData.dishes.filter((dish) => dish.popular).slice(0, 3);
  const featuredDishes = homepageData.isDemo
    ? popularDishes
    : popularDatabaseDishes.length ? popularDatabaseDishes : homepageData.dishes.slice(0, 3);
  const categoriesForHome = homepageData.isDemo
    ? homepageData.categories.filter((category) => featuredCategories.includes(category.id))
    : homepageData.categories.slice(0, 7);
  const restaurantName = homepageData.settings?.name || "MONICA RESTO";
  const restaurantSlogan = homepageData.settings?.slogan || "Le goût du plaisir";

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="MONICA RESTO, accueil">
          <RestaurantMark />
          <span className="brand-wordmark"><strong>MONICA</strong><small>RESTO</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Navigation principale">
          <Link href="/">Accueil</Link>
          <Link href="/#specialites">Spécialités</Link>
          <Link href="/#cuisine">Notre maison</Link>
          <Link href="/menu">Le menu</Link>
          <Link href="/account">Mon compte</Link>
        </nav>
        <div className="topbar-actions">
          <Link href="/menu" className="primary-button header-cta">Découvrir le menu</Link>
          <CartLink />
        </div>
        <details className="mobile-navigation">
          <summary aria-label="Ouvrir le menu de navigation"><Menu size={23} /></summary>
          <nav aria-label="Navigation mobile">
            <Link href="/">Accueil</Link>
            <Link href="/#specialites">Spécialités</Link>
            <Link href="/#cuisine">Notre maison</Link>
            <Link href="/menu">Le menu</Link>
            <Link href="/account">Mon compte</Link>
          </nav>
        </details>
      </header>

      <main>
        {homepageData.error && (
          <p className="homepage-data-error" role="alert">Les informations du menu ne sont pas disponibles actuellement. Veuillez réessayer plus tard.</p>
        )}
        <section className="homepage-slider-section">
          <HomepageSlider />
        </section>

        <section className="homepage-intro">
          <div className="homepage-intro-copy">
            <p className="hero-kicker">Cuisine généreuse, plaisir partagé</p>
            <h1>Le goût des bonnes <em>choses.</em></h1>
            <p className="hero-lead">
              {homepageData.settings?.description || "Des recettes pleines de saveurs, des assiettes généreuses et le plaisir de se retrouver chez MONICA RESTO."}
            </p>
            <div className="hero-actions">
              <Link href="/menu" className="primary-button">Explorer le menu</Link>
              <Link href="/#specialites" className="hero-secondary">Nos spécialités</Link>
            </div>
            {homepageData.isDemo && <p className="homepage-demo-note">Carte et prix de démonstration, à confirmer.</p>}
          </div>
        </section>

        <section className="popular-section" id="specialites">
          <div className="section-heading">
            <div><p className="eyebrow">La sélection de la maison</p><h2>Nos spécialités</h2></div>
            <Link href="/menu" className="text-link">Voir le menu</Link>
          </div>
          <div className="dish-grid">
            {featuredDishes.map((dish) => (
              <article className="dish-feature" key={dish.id}>
                <Link href={dish.categoryId ? `/menu?category=${encodeURIComponent(dish.categoryId)}` : "/menu"} className="dish-feature-link" aria-label={`Découvrir ${dish.name}`}>
                  <div className="dish-feature-image">
                    {dish.image && <Image src={dish.image} alt={dish.imageAlt ?? dish.name} fill sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 33vw" unoptimized={dish.image.startsWith("http")} />}
                  </div>
                  <div className="dish-feature-copy">
                    <div><p>{demoCategories.find((category) => category.id === dish.categoryId)?.name}</p><h3>{dish.name}</h3></div>
                    <strong>{dish.price.toLocaleString("fr-FR")} <small>FCFA</small></strong>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="intro-section" id="cuisine">
          <div className="intro-copy">
            <p className="eyebrow">Pourquoi MONICA RESTO</p>
            <h2>Une table pour se retrouver.</h2>
            <p>Pour un déjeuner sans façon ou un dîner à partager, retrouvez une carte généreuse où chacun peut choisir selon son envie du moment.</p>
          </div>
          <div className="intro-points">
            <article><h3>Des saveurs à partager</h3><p>Des plats généreux, du grill à l’assiette.</p></article>
            <article><h3>Une carte pour tous</h3><p>Grillades, poissons, burgers et douceurs.</p></article>
            <article><h3>Simple à découvrir</h3><p>Parcourez le menu digital en quelques instants.</p></article>
          </div>
        </section>

        <section className="menu-discovery">
          <div className="menu-discovery-copy">
            <p className="eyebrow">La carte</p>
            <h2>Choisissez selon vos envies.</h2>
            <p>Découvrez nos plats et boissons par catégorie.</p>
            <Link href="/menu" className="primary-button">Découvrir le menu</Link>
          </div>
          <div className="category-list">
            {categoriesForHome.map((category) => {
              return (
                <Link href={`/menu?category=${encodeURIComponent(category.id)}`} className="category-link" key={category.id}>
                  <span>{category.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="contact-strip" aria-label="Coordonnées du restaurant">
          <div><span><small>Adresse</small><strong>{homepageData.settings?.address || "À compléter"}</strong></span></div>
          <div><span><small>Horaires</small><strong>{homepageData.settings?.opening_hours || "À compléter"}</strong></span></div>
          <div><span><small>Téléphone</small><strong>{homepageData.settings?.phone || "À compléter"}</strong></span></div>
        </section>
      </main>

      <SiteFooter
        name={restaurantName}
        slogan={restaurantSlogan}
        address={homepageData.settings?.address}
        phone={homepageData.settings?.phone}
        openingHours={homepageData.settings?.opening_hours}
        socialLinks={homepageData.settings?.social_links}
      />
    </div>
  );
}
