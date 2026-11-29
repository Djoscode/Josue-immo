"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export default function RestaurantMark() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (supabase) {
      void supabase
        .from("restaurant_settings")
        .select("logo_url")
        .eq("id", 1)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!active) return;
          if (error) {
            console.error("Impossible de charger le logo MONICA RESTO:", error.message);
            return;
          }
          setLogoUrl(data?.logo_url ?? null);
        });
    }

    const handleLogoUpdate = (event: Event) => {
      setLogoUrl((event as CustomEvent<string | null>).detail);
    };
    window.addEventListener("monica-resto-logo-updated", handleLogoUpdate);
    return () => {
      active = false;
      window.removeEventListener("monica-resto-logo-updated", handleLogoUpdate);
    };
  }, []);

  return (
    <span className="brand-mark" aria-hidden="true">
      {logoUrl ? <Image src={logoUrl} alt="" fill sizes="40px" unoptimized /> : "M"}
    </span>
  );
}
