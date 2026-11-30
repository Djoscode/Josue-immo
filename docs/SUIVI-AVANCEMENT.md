# Suivi d'avancement

## Implémenté dans le projet
- Page d'accueil responsive avec diaporama juste sous la navigation.
- Menu avec recherche, filtres, fiches de détails et état de disponibilité.
- Lecture Supabase du menu public, des catégories et des informations du restaurant lorsque la configuration existe.
- Mode de démonstration local explicitement identifié lorsque Supabase n'est pas configuré.
- Interface administrateur indépendante avec vérification serveur du compte et de son rôle.
- Gestion des catégories, produits, disponibilités, photos, logo, diaporama et informations du restaurant.
- Choix d'image sans `capture`, aperçu avant envoi et stockage Supabase si configuré.
- QR code commun au menu avec commandes de téléchargement et d'impression.
- Migrations Supabase et politiques RLS présentes dans `supabase/migrations/`.

## À valider avec les accès de la propriétaire
- Variables Supabase de production, migrations appliquées et compte administrateur autorisé.
- Tests réels des opérations CRUD et des téléversements dans Supabase Storage.
- Carte, prix, coordonnées, logo et photos officielles.
- Déploiement de la dernière version et test du QR code imprimé.
