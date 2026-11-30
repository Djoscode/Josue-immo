import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link href="/">← MONICA RESTO</Link>
      <h1>Politique de confidentialité</h1>
      <p className="legal-draft-notice">Version de travail : le responsable de traitement, les durées de conservation et les coordonnées de contact doivent être validés avant la mise en production.</p>
      <h2>Données utilisées</h2>
      <p>Lors de la création d’un compte et d’une commande, le site traite les informations saisies par le client : nom, adresse e-mail, téléphone, adresses de livraison, contenu de la commande et suivi associé.</p>
      <h2>Finalités</h2>
      <p>Ces informations servent à gérer le compte, préparer et remettre les commandes, communiquer au sujet de leur avancement et répondre aux demandes du client. Les données de paiement par carte ne sont pas collectées par ce site.</p>
      <h2>Hébergement et accès</h2>
      <p>Le site utilise Supabase pour l’authentification et le stockage des données lorsque le service est configuré. L’accès aux profils, adresses et commandes est limité au compte concerné et aux administrateurs autorisés.</p>
      <h2>Vos demandes</h2>
      <p>Pour demander la consultation, la correction ou la suppression de données, contactez le responsable du restaurant. Son identité et ses coordonnées doivent être ajoutées avant publication.</p>
      <h2>Conservation</h2>
      <p>Les durées de conservation des comptes, commandes et pièces comptables doivent être fixées selon les obligations applicables et renseignées par le responsable.</p>
      <Link href="/conditions">Conditions générales de vente</Link>
    </main>
  );
}
