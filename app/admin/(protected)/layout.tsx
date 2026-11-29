import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <main className="admin-access-message">
        <h1>Administration indisponible</h1>
        <p>Configurez les variables Supabase et appliquez les migrations avant d’ouvrir l’administration.</p>
        <Link href="/">Retour au site</Link>
      </main>
    );
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/admin/login");

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    return (
      <main className="admin-access-message" role="alert">
        <h1>Vérification des droits impossible</h1>
        <p>{profileError.message}</p>
        <p>Vérifiez que la migration des profils administrateur est appliquée.</p>
      </main>
    );
  }
  if (!profile) {
    return (
      <main className="admin-access-message" role="alert">
        <h1>Accès administrateur requis</h1>
        <p>Cette adresse est connectée, mais aucun rôle administrateur ne lui a été attribué.</p>
        <Link href="/admin/login">Se connecter avec un autre compte</Link>
      </main>
    );
  }

  return children;
}
