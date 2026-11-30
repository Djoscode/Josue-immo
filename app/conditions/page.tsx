import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/">← MONICA RESTO</Link>
      <h1>Conditions générales de vente</h1>
      <p className="legal-draft-notice">Version de travail : les informations légales du restaurant doivent être complétées et ces conditions validées avant l’ouverture des commandes au public.</p>
      <h2>Commande</h2>
      <p>Les plats affichés sont proposés selon leur disponibilité. Une commande est enregistrée après validation du panier et des coordonnées. Le restaurant peut vous contacter pour confirmer le délai ou une indisponibilité.</p>
      <h2>Prix et paiement</h2>
      <p>Les prix sont affichés en francs CFA (XOF). Les frais de livraison et le minimum de commande sont présentés avant la confirmation. Les modes actuellement proposés sont le paiement à la livraison ou au comptoir lors du retrait. Aucun paiement en ligne n’est confirmé sans vérification réelle du prestataire.</p>
      <h2>Livraison et retrait</h2>
      <p>La livraison est limitée aux zones actives affichées au moment de la commande. L’adresse, le délai estimé et les frais sont indiqués avant validation. Pour un retrait, le client se présente au restaurant après confirmation de la commande.</p>
      <h2>Annulation et réclamation</h2>
      <p>Pour signaler une erreur ou demander l’annulation d’une commande, contactez le restaurant aux coordonnées affichées sur le site. Les modalités définitives doivent être complétées par le responsable du restaurant.</p>
      <h2>Éditeur</h2>
      <p>MONICA RESTO — identité juridique, adresse du siège et coordonnées de contact à renseigner par le responsable avant publication.</p>
      <Link href="/confidentialite">Politique de confidentialité</Link>
    </main>
  );
}
