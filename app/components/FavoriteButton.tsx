"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export default function FavoriteButton({ dishId }: { dishId: string }) {
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void client.auth.getUser().then(async ({ data }) => {
        if (!data.user) return;
        const { data: favorite, error } = await client
          .from("customer_favorites")
          .select("dish_id")
          .eq("dish_id", dishId)
          .eq("user_id", data.user.id)
          .maybeSingle();
        if (!active) return;
        if (error) {
          console.error("Impossible de vérifier le favori:", error.message);
          return;
        }
        setIsFavorite(Boolean(favorite));
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [dishId]);

  async function toggleFavorite() {
    if (!supabase || busy) return;
    setBusy(true);
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) {
      console.error("Impossible de vérifier la session client:", userError.message);
      setBusy(false);
      return;
    }
    if (!user) {
      router.push("/account/login");
      setBusy(false);
      return;
    }

    const request = isFavorite
      ? supabase.from("customer_favorites").delete().eq("dish_id", dishId).eq("user_id", user.id)
      : supabase.from("customer_favorites").insert({ dish_id: dishId, user_id: user.id });
    const { error } = await request;
    if (error) {
      console.error("Impossible de mettre à jour le favori:", error.message);
    } else {
      setIsFavorite((current) => !current);
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      className={`favorite-button${isFavorite ? " is-favorite" : ""}`}
      aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-pressed={isFavorite}
      disabled={busy}
      onClick={() => void toggleFavorite()}
    >
      <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
    </button>
  );
}
