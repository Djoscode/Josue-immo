# MONICA RESTO

Site vitrine et menu digital de MONICA RESTO, construit avec Next.js et Supabase.

## Développement local

Prérequis : Node.js 20.9 ou plus récent.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Renseignez les variables Supabase dans `.env.local` avant de tester les fonctions d'administration :

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<cle-publique-anon-ou-publishable>
```

Ne mettez jamais de clé `service_role` ou de secret Supabase dans une variable `NEXT_PUBLIC_*`.

Les migrations de base de données se trouvent dans `supabase/migrations/` et doivent être appliquées dans l'ordre sur le projet Supabase.

## Vérifications et production

```powershell
npm run lint
npm run typecheck
npm run build
```

Pour déployer, importez le dépôt GitHub `Djoscode/monica-resto` dans Vercel, puis ajoutez les deux variables Supabase ci-dessus dans les paramètres du projet Vercel avant le déploiement.

L'interface d'administration se trouve sur `/admin/login`. L'accès au tableau de bord est réservé aux utilisateurs autorisés dans Supabase.
