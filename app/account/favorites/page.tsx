"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { formatXof } from "@/lib/commerce";

type FavoriteDish = { id: string; name: string; description: string; price: number; image_url: string | null; available: boolean };

export default function FavoriteDishesPage() {
  const router = useRouter();
  const [dishes, setDishes] = useState<FavoriteDish[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void client.auth.getUser().then(async ({ data, error }) => {
        if (!active) return;
        if (error || !data.user) {
          router.replace("/account/login");
          return;
        }
        const { data: favorites, error: favoriteError } = await client
          .from("customer_favorites")
          .select("dish_id")
          .eq("user_id", data.user.id);
        if (!active) return;
        if (favoriteError) {
          setErrorMessage(`Impossible de charger les favoris : ${favoriteError.message}`);
          setLoading(false);
          return;
        }
        const dishIds = (favorites ?? []).map((favorite) => favorite.dish_id);
        if (dishIds.length === 0) {
          setLoading(false);
          return;
        }
        const { data: favoriteDishes, error: dishError } = await client
          .from("dishes")
          .select("id,name,description,price,image_url,available")
          .in("id", dishIds)
          .order("name");
        if (!active) return;
        if (dishError) setErrorMessage(`Impossible de charger les plats favoris : ${dishError.message}`);
        else setDishes(favoriteDishes ?? []);
        setLoading(false);
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [router]);

  if (!supabase) return <main className="commerce-page"><p className="admin-form-error">Le service client n’est pas configuré.</p></main>;

  return (
    <main className="commerce-page">
      <header className="commerce-header"><Link href="/account" className="brand"><strong>Mon compte</strong></Link><Link href="/menu">Menu</Link></header>
      <section className="commerce-content">
        <p className="eyebrow">Mes envies</p><h1>Mes favoris</h1>
        {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
        {loading ? <p role="status">Chargement des favoris...</p> : dishes.length === 0 ? (
          <div className="commerce-empty"><p>Vous n’avez pas encore enregistré de plat favori.</p><Link href="/menu" className="primary-button">Explorer le menu</Link></div>
        ) : (
          <div className="favorite-grid">
            {dishes.map((dish) => (
              <article className="favorite-card" key={dish.id}>
                <div className="favorite-card-image">{dish.image_url && <Image src={dish.image_url} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized={dish.image_url.startsWith("http")} />}</div>
                <h2>{dish.name}</h2><p>{dish.description}</p><strong>{formatXof(dish.price)}</strong>
                <span>{dish.available ? "Disponible" : "Indisponible"}</span>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
