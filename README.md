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

Appliquez aussi toutes les migrations Supabase dans l'ordre. Si aucun plat n'a encore été ajouté dans la base, le site affiche la carte de démonstration (prix à confirmer) jusqu'à l'ajout du vrai menu dans l'administration. Si la page du menu indique qu'elle ne peut pas charger les données, vérifiez les variables Vercel et les migrations, puis redéployez après toute modification des variables.

L'interface d'administration se trouve sur `/admin/login`. L'accès au tableau de bord est réservé aux utilisateurs autorisés dans Supabase; aucun mot de passe par défaut n'est configuré. Si vous avez oublié le mot de passe, utilisez « Mot de passe oublié ? » sur la page de connexion. Configurez l'URL de votre site Vercel dans les URL de redirection autorisées de Supabase Authentication pour recevoir le lien de réinitialisation.

Les coordonnées, le nom, le slogan et les liens sociaux qui composent le pied de page se modifient dans « Paramètres du restaurant » du tableau de bord. Les icônes Instagram, Facebook et WhatsApp s'affichent dès qu'un lien correspondant est renseigné.
