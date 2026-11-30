"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!supabase) {
      setErrorMessage("Le service de connexion n’est pas disponible. Réessayez plus tard.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin/reset-password`,
      });
      if (error) {
        setErrorMessage(`Impossible d’envoyer le lien : ${error.message}`);
        return;
      }
      setSent(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Une erreur est survenue pendant l’envoi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login" aria-labelledby="forgot-password-title">
        <Link href="/" className="admin-login-brand">MONICA RESTO</Link>
        <p>ESPACE DE GESTION</p>
        <h1 id="forgot-password-title">Réinitialiser le mot de passe</h1>
        {sent ? (
          <div className="admin-form-success" role="status">
            Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé. Vérifiez aussi vos courriers indésirables.
          </div>
        ) : (
          <>
            <div className="admin-login-description">
              Saisissez l’adresse e-mail de votre compte administrateur pour recevoir un lien sécurisé.
            </div>
            <form onSubmit={submit} aria-labelledby="forgot-password-title">
              <label htmlFor="recovery-email">Adresse e-mail</label>
              <input
                id="recovery-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              {errorMessage && <div className="admin-form-error" role="alert">{errorMessage}</div>}
              <button type="submit" className="primary-button" disabled={submitting || !supabaseConfigured}>
                {submitting ? "Envoi en cours..." : "Envoyer le lien"}
              </button>
            </form>
          </>
        )}
        <Link href="/admin/login" className="admin-login-back">Retour à la connexion</Link>
      </section>
    </main>
  );
}
