# Rapport de réalisation

## Fonctionnalités présentes
- Site public responsive et menu digital avec recherche, catégories, disponibilité et détails.
- Diaporama d'accueil avec défilement, contrôles et prise en compte de la réduction des animations; placé directement après la navigation.
- Chargement des catégories, plats et paramètres depuis Supabase quand il est configuré; mode de démonstration signalé sinon.
- Espace administrateur séparé, avec contrôle d'authentification et de rôle côté serveur.
- Gestion des produits, catégories, disponibilités, images, logo, diaporama et coordonnées du restaurant.
- QR code unique ouvrant `/menu`, téléchargeable et imprimable pour l'ensemble des tables.

## Limites de validation
- Aucun accès Supabase de production n'est inclus dans le dépôt. La connexion, les opérations CRUD et Storage doivent être testés après configuration des variables et application des migrations.
- Les données de démonstration et leurs prix ne constituent pas la carte officielle.
- Les images de Thiéboudienne, Yassa au poulet et jus de bouye restent à fournir; elles sont signalées comme manquantes.
- Le déploiement et le domaine de production doivent être vérifiés après publication.

## Contrôles de code
- `npm run typecheck`
- `npm run lint`
- `npm run build`
