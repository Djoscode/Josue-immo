"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [hasSession, setHasSession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(supabaseConfigured);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [updated, setUpdated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setHasSession(true);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setErrorMessage("Impossible de vérifier le lien. Demandez-en un nouveau.");
      setHasSession(Boolean(data.session));
      setCheckingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!supabase) {
      setErrorMessage("Le service de connexion n’est pas disponible. Réessayez plus tard.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(`Impossible de modifier le mot de passe : ${error.message}`);
        return;
      }
      setUpdated(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Une erreur est survenue pendant la modification.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login" aria-labelledby="reset-password-title">
        <Link href="/" className="admin-login-brand">MONICA RESTO</Link>
        <p>ESPACE DE GESTION</p>
        <h1 id="reset-password-title">Nouveau mot de passe</h1>
        {checkingSession ? (
          <div className="admin-login-description" role="status">Vérification du lien sécurisé...</div>
        ) : updated ? (
          <div className="admin-form-success" role="status">
            Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.
          </div>
        ) : !supabaseConfigured ? (
          <div className="admin-form-error" role="alert">Le service de connexion n’est pas disponible.</div>
        ) : !hasSession ? (
          <div className="admin-login-description">
            Ce lien est invalide ou a expiré. Demandez-en un nouveau.
          </div>
        ) : (
          <form onSubmit={submit} aria-labelledby="reset-password-title">
            <label htmlFor="new-password">Nouveau mot de passe</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <label htmlFor="confirm-new-password">Confirmer le mot de passe</label>
            <input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            {errorMessage && <div className="admin-form-error" role="alert">{errorMessage}</div>}
            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting ? "Modification en cours..." : "Enregistrer le mot de passe"}
            </button>
          </form>
        )}
        {!hasSession && !checkingSession && !updated && (
          <Link href="/admin/forgot-password" className="admin-login-forgot">Demander un nouveau lien</Link>
        )}
        <Link href="/admin/login" className="admin-login-back">Retour à la connexion</Link>
      </section>
    </main>
  );
}
