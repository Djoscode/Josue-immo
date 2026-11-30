# Cahier des charges - MONICA RESTO

## Contexte et objectif
MONICA RESTO dispose d'un site vitrine et d'un menu digital consultable sur téléphone, tablette et ordinateur. Les clients accèdent au menu depuis le site ou en scannant un unique QR code commun à toutes les tables.

## Utilisateurs
- **Client** : consulte la présentation du restaurant et le menu sans créer de compte.
- **Administratrice autorisée** : gère la carte, les photos, les informations du restaurant, le logo, le diaporama et le QR code.

## Espace public
- Identité visuelle MONICA RESTO et navigation responsive.
- Diaporama photo placé immédiatement sous la barre de navigation, avec lecture automatique, commandes, gestes tactiles et prise en compte de la réduction des animations.
- Présentation du restaurant, spécialités et coordonnées.
- Menu consultable avec recherche, filtres par catégorie et fiche de détails des produits.
- Chaque produit présente son nom, sa description, son prix en FCFA, sa disponibilité et une photo représentative lorsque celle-ci est disponible.
- Une donnée de démonstration ou une photo manquante doit être clairement signalée; ne jamais afficher une photo d'un autre plat comme substitut.
- Aucun lien, bouton ou formulaire d'administration dans l'espace client.

## Carte
Conserver les catégories et les produits validés par la propriétaire, avec les champs suivants : nom, description, prix, catégorie, disponibilité, indication de mise en avant et photo.

Les catégories prévues sont : entrées, plats togolais, grillades, poissons et fruits de mer, burgers et sandwichs, pizzas, boissons, desserts et accompagnements. La carte et les tarifs affichés dans les données de démonstration ne sont pas des prix officiels et doivent être validés par la propriétaire.

## Administration
- Connexion dédiée sur `/admin/login`.
- Toutes les pages de gestion, dont `/admin/dashboard` et `/admin/qr-codes`, doivent exiger une session et un rôle administrateur vérifiés côté serveur.
- Interface indépendante de la navigation publique.
- Création, modification et suppression des catégories et produits.
- Modification de la disponibilité et mise en avant des produits.
- Gestion des photos : sélection depuis les fichiers ou la galerie, aperçu, annulation, envoi, remplacement et suppression. Ne pas imposer l'ouverture de l'appareil photo.
- Gestion du logo, des photos du diaporama et des informations publiques du restaurant.
- Stockage des images dans Supabase Storage et association aux enregistrements du menu lorsque Supabase est configuré.
- Affichage explicite des erreurs, de l'état de chargement et de la réussite des opérations.

## QR code
- Générer un seul QR code commun qui ouvre `/menu`; il sera imprimé et utilisé sur toutes les tables.
- Permettre le téléchargement du QR code comme image ainsi que son impression.
- Ne pas générer une série de codes par table. Le paramètre de table peut être utilisé uniquement lorsqu'un lien de table distinct est explicitement requis.

## Design, accessibilité et performance
- Palette : orange `#F07824`, orange foncé `#D95D13`, blanc `#FFFFFF`, noir `#171717`, gris `#333333` et gris clair `#F3F3F3`.
- Mise en page adaptée aux mobiles et aux écrans larges.
- Photos optimisées, cadrées de façon cohérente et chargées avec des priorités adaptées.
- Interactions utilisables au clavier; animations discrètes et compatibles avec `prefers-reduced-motion`.
- Utiliser des images autorisées pour un usage commercial et conserver les attributions exigées.

## Contraintes et exclusions
- Application Next.js App Router, TypeScript, Supabase et qrcode.react.
- Ne jamais exposer de clé Supabase `service_role` dans le navigateur ou dans une variable `NEXT_PUBLIC_*`.
- Cette version ne comprend ni paiement, ni commande, ni réservation en ligne.

## Éléments à fournir par la propriétaire
- Carte définitive, descriptions, catégories et prix.
- Adresse, téléphone et horaires officiels.
- Logo et photos professionnelles manquantes.
- Configuration du projet Supabase, création du compte administrateur et autorisation de ce compte.
- Domaine final souhaité.
