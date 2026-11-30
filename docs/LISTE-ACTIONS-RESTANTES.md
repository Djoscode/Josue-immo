# Éléments à finaliser avant la mise en production complète

## À fournir ou valider par la propriétaire
- Carte officielle, descriptions et prix définitifs.
- Adresse, téléphone et horaires d'ouverture.
- Logo officiel et photos professionnelles validées.
- Photos représentatives restant à fournir pour Thiéboudienne, Yassa au poulet et jus de bouye.
- Attribution ou preuve de licence commerciale pour chaque photo utilisée.
- Domaine final souhaité.

## Configuration externe requise
- Renseigner l'URL Supabase et la clé publique (anon/publishable) dans l'environnement Vercel, sans partager ces valeurs dans le chat.
- Exécuter les migrations Supabase dans l'ordre.
- Créer le compte Authentication de l'administratrice et lui attribuer une ligne dans `public.admin_profiles`.
- Vérifier les buckets `dish-images` et `site-assets` et les politiques RLS après migration.

## Vérifications finales
- Tester la connexion et les routes protégées avec un compte administrateur réel.
- Tester la création, la modification et la suppression de catégories et de produits.
- Tester l'envoi, le remplacement et la suppression d'images depuis téléphone et ordinateur.
- Vérifier que les modifications Supabase apparaissent sur la page publique.
- Télécharger, imprimer et scanner le QR code commun avec un téléphone.
- Vérifier l'affichage sur téléphone, tablette et ordinateur après le déploiement.
