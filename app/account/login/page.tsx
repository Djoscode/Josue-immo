"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!supabase) {
      setMessage("Le service client n’est pas configuré.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setMessage(`Connexion impossible : ${error.message}`);
        return;
      }
      router.replace("/account");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "La connexion a échoué.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="account-auth-page">
      <section className="account-auth-card">
        <Link href="/" className="admin-login-brand">MONICA RESTO</Link>
        <p className="eyebrow">Espace client</p>
        <h1>Connexion</h1>
        <form onSubmit={submit}>
          <label htmlFor="customer-login-email">Adresse e-mail</label>
          <input id="customer-login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="customer-login-password">Mot de passe</label>
          <input id="customer-login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          {message && <p className="admin-form-error" role="alert">{message}</p>}
          <button type="submit" className="primary-button" disabled={submitting}>{submitting ? "Connexion..." : "Se connecter"}</button>
        </form>
        <Link href="/account/register">Créer un compte</Link>
        <Link href="/admin/forgot-password">Mot de passe oublié ?</Link>
      </section>
    </main>
  );
}
