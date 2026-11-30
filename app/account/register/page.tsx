"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";
import { isTogoPhone } from "@/lib/commerce";

export default function CustomerRegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("+228");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [message, setMessage] = useState("");
  const [created, setCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!isTogoPhone(phone.trim())) {
      setMessage("Saisissez un numéro togolais au format +228 suivi de 8 chiffres.");
      return;
    }
    if (!supabase) {
      setMessage("Le service client n’est pas configuré.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { first_name: firstName.trim(), last_name: lastName.trim(), phone: phone.trim() },
        },
      });
      if (error) {
        setMessage(`Création du compte impossible : ${error.message}`);
        return;
      }
      setCreated(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "La création du compte a échoué.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="account-auth-page">
      <section className="account-auth-card">
        <Link href="/" className="admin-login-brand">MONICA RESTO</Link>
        <p className="eyebrow">Espace client</p>
        <h1>Créer un compte</h1>
        {created ? (
          <p className="admin-form-success" role="status">Votre compte est créé. Vérifiez votre e-mail si une confirmation vous est demandée, puis connectez-vous.</p>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="customer-first-name">Prénom</label>
            <input id="customer-first-name" autoComplete="given-name" required maxLength={60} value={firstName} onChange={(event) => setFirstName(event.target.value)} />
            <label htmlFor="customer-last-name">Nom</label>
            <input id="customer-last-name" autoComplete="family-name" required maxLength={60} value={lastName} onChange={(event) => setLastName(event.target.value)} />
            <label htmlFor="customer-phone">Téléphone togolais</label>
            <input id="customer-phone" type="tel" autoComplete="tel" inputMode="tel" pattern="\+228[0-9]{8}" required value={phone} onChange={(event) => setPhone(event.target.value)} />
            <label htmlFor="customer-register-email">Adresse e-mail</label>
            <input id="customer-register-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <label htmlFor="customer-register-password">Mot de passe (8 caractères minimum)</label>
            <input id="customer-register-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
            <label className="consent-checkbox"><input type="checkbox" required checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} /> J’accepte les <Link href="/conditions">conditions générales</Link> et la <Link href="/confidentialite">politique de confidentialité</Link>.</label>
            {message && <p className="admin-form-error" role="alert">{message}</p>}
            <button type="submit" className="primary-button" disabled={submitting}>{submitting ? "Création..." : "Créer mon compte"}</button>
          </form>
        )}
        <Link href="/account/login">Déjà un compte ? Se connecter</Link>
      </section>
    </main>
  );
}
