"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase, supabaseConfigured } from "@/lib/supabase/client";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    if (!supabase) {
      setErrorMessage("Supabase n’est pas configuré. Ajoutez les variables d’environnement pour activer la connexion.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      setErrorMessage(`Connexion impossible : ${error.message}`);
      return;
    }

    const next = searchParams.get("next");
    const destination = next?.startsWith("/admin/") && next !== "/admin/login" ? next : "/admin/dashboard";
    router.replace(destination);
    router.refresh();
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login">
        <Link href="/" className="admin-login-brand">MONICA RESTO</Link>
        <p>ESPACE DE GESTION</p>
        <h1 id="admin-login-title">Connexion administrateur</h1>
        {!supabaseConfigured && (
          <div className="admin-notice" role="status">
            Supabase n’est pas configuré. Ajoutez l’URL et la clé publique du projet dans l’environnement, puis redémarrez le site.
          </div>
        )}
        <form onSubmit={submit} aria-labelledby="admin-login-title">
          <label htmlFor="admin-email">Adresse e-mail</label>
          <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="admin-password">Mot de passe</label>
          <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <Link href="/admin/forgot-password" className="admin-login-forgot">Mot de passe oublié ?</Link>
          {errorMessage && <p className="admin-form-error" role="alert">{errorMessage}</p>}
          <button type="submit" className="primary-button" disabled={submitting || !supabaseConfigured}>
            {submitting ? "Connexion..." : "Se connecter"}
          </button>
        </form>
        <Link href="/" className="admin-login-back">Retour au site public</Link>
      </section>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="admin-login-page"><p>Chargement de la connexion...</p></main>}>
      <AdminLoginForm />
    </Suspense>
  );
}
