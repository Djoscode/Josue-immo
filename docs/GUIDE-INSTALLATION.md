# Guide d'installation

## Prérequis
- Node.js 20 ou supérieur.
- Un compte Supabase.
- Un compte Vercel facultatif pour la publication.

## Installation locale
```powershell
cd C:\Users\djostanga\monica-resto
npm install
npm run dev
```

Ouvrez `http://localhost:3000`.

## Supabase
1. Créez un projet Supabase.
2. Dans le SQL Editor, exécutez dans l'ordre les fichiers du dossier `supabase/migrations/`.
3. Dans Authentication, créez le compte administrateur.
4. Attribuez le rôle administrateur à cet utilisateur en ajoutant son identifiant `auth.users.id` à `public.admin_profiles` depuis l'éditeur SQL Supabase.
   ```sql
   insert into public.admin_profiles (user_id)
   select id from auth.users where email = 'ADRESSE_ADMIN'
   on conflict (user_id) do nothing;
   ```
5. Ajoutez dans un fichier `.env.local` :
   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=VOTRE-CLE-PUBLIQUE
   ```
6. Redémarrez `npm run dev`.

Ne partagez pas ces valeurs dans le chat. La clé `service_role` ne doit jamais être utilisée comme clé publique.

## Vérifications
```powershell
npm run typecheck
npm run lint
npm run build
```

Le QR code administrateur est unique et pointe vers `/menu`; il sert à toutes les tables.
