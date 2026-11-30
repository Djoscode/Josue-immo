# Guide utilisateur

## Consulter le menu
Ouvrez le menu depuis l'accueil ou scannez le QR code commun imprimé sur les tables. Le code ouvre directement `/menu`.

## Administration
Configurez Supabase, créez un utilisateur dans Supabase Authentication et attribuez-lui le rôle administrateur dans `admin_profiles`. Ouvrez `/admin/login` et connectez-vous avec cet e-mail et ce mot de passe.

Il n'existe pas de mot de passe administrateur par défaut. Si vous l'avez oublié, choisissez « Mot de passe oublié ? » sur `/admin/login`, saisissez l'e-mail du compte et suivez le lien reçu. L'adresse du site déployé doit être autorisée dans les URL de redirection de Supabase Authentication.

## Gérer la carte et les médias
Depuis le tableau de bord, ajoutez et modifiez les catégories et les produits, leur disponibilité et leurs prix. Les prix de démonstration ne sont pas officiels; saisissez les tarifs validés par la propriétaire. Ajoutez une photo représentative depuis les fichiers ou la galerie, vérifiez l'aperçu puis confirmez l'envoi. Les images des plats sont enregistrées dans le bucket `dish-images`; le logo et les photos d'accueil utilisent `site-assets`.

## Modifier le pied de page et les réseaux sociaux
Dans « Paramètres du restaurant » du tableau de bord, modifiez le nom et le slogan affichés ainsi que le téléphone, l'adresse, les horaires et les liens HTTPS Instagram, Facebook et WhatsApp. Les icônes des réseaux sociaux apparaissent sur le site quand leur lien est renseigné.

## QR codes
Ouvrez `/admin/qr-codes`, téléchargez l'image du QR code commun ou lancez l'impression. Testez le code avec un téléphone avant de l'imprimer pour toutes les tables.
