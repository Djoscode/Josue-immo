import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import { demoCategories, demoDishes } from "@/app/data/menu";
import RestaurantMark from "@/app/components/RestaurantMark";
import HomepageSlider from "@/app/components/HomepageSlider";

const popularDishes = ["10", "11", "3"]
  .map((id) => demoDishes.find((dish) => dish.id === id))
  .filter((dish) => dish !== undefined);

const featuredCategories = ["entrees", "grillades", "poissons", "burgers", "pizzas", "boissons", "desserts"];

export default function Home() {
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
        </nav>
        <Link href="/menu" className="primary-button header-cta">Découvrir le menu</Link>
        <details className="mobile-navigation">
          <summary aria-label="Ouvrir le menu de navigation"><Menu size={23} /></summary>
          <nav aria-label="Navigation mobile">
            <Link href="/">Accueil</Link>
            <Link href="/#specialites">Spécialités</Link>
            <Link href="/#cuisine">Notre maison</Link>
            <Link href="/menu">Le menu</Link>
          </nav>
        </details>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="hero-kicker">Cuisine généreuse, plaisir partagé</p>
            <h1>Le goût des<br />bonnes <em>choses.</em></h1>
            <p className="hero-lead">Des recettes pleines de saveurs, des assiettes généreuses et le plaisir de se retrouver chez MONICA RESTO.</p>
            <div className="hero-actions">
              <Link href="/menu" className="primary-button">Explorer le menu</Link>
              <Link href="/#specialites" className="hero-secondary">Nos spécialités</Link>
            </div>
          </div>
          <HomepageSlider />
        </section>

        <section className="popular-section" id="specialites">
          <div className="section-heading">
            <div><p className="eyebrow">La sélection de la maison</p><h2>Nos spécialités</h2></div>
            <Link href="/menu" className="text-link">Voir le menu</Link>
          </div>
          <div className="dish-grid">
            {popularDishes.map((dish) => (
              <article className="dish-feature" key={dish.id}>
                <Link href={`/menu?category=${dish.categoryId}`} className="dish-feature-link" aria-label={`Découvrir ${dish.name}`}>
                  <div className="dish-feature-image">
                    {dish.image && <Image src={dish.image} alt={dish.imageAlt ?? dish.name} fill sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 33vw" />}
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
            {featuredCategories.map((categoryId) => {
              const category = demoCategories.find((item) => item.id === categoryId);
              if (!category) return null;
              return (
                <Link href={`/menu?category=${category.id}`} className="category-link" key={category.id}>
                  <span>{category.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="contact-strip" aria-label="Coordonnées du restaurant">
          <div><span><small>Adresse</small><strong>À compléter</strong></span></div>
          <div><span><small>Horaires</small><strong>À compléter</strong></span></div>
          <div><span><small>Téléphone</small><strong>À compléter</strong></span></div>
        </section>
      </main>

      <footer className="site-footer">
        <Link href="/" className="footer-brand">MONICA <span>RESTO</span></Link>
        <p>Le goût du plaisir.</p>
        <span className="footer-meta">© {new Date().getFullYear()} MONICA RESTO</span>
      </footer>
    </div>
  );
}
