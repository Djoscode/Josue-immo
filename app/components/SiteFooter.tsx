import Link from "next/link";
import RestaurantMark from "@/app/components/RestaurantMark";

type SocialNetwork = "instagram" | "facebook" | "whatsapp";

type SiteFooterProps = {
  name?: string | null;
  slogan?: string | null;
  address?: string | null;
  phone?: string | null;
  openingHours?: string | null;
  socialLinks?: unknown;
};

function SocialIcon({ network }: { network: SocialNetwork }) {
  if (network === "instagram") {
    return (
      <svg className="social-icon-instagram" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle className="social-icon-dot" cx="17.5" cy="6.5" r="1" />
      </svg>
    );
  }

  if (network === "facebook") {
    return (
      <svg className="social-icon-facebook" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.8-.1-1.7-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4Z" />
      </svg>
    );
  }

  return (
    <svg className="social-icon-whatsapp" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5L3 20.5l1.3-4.7a8.5 8.5 0 1 1 16.2-4.1Z" />
      <path d="M9 8.2c-.3-.6-.6-.6-.9-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.2 3.2c.2.2 2.1 3.3 5.1 4.5 2.5 1 3 .8 3.6.7.5-.1 1.7-.7 1.9-1.3.2-.7.2-1.2.1-1.3-.1-.1-.3-.2-.7-.4l-2-.9c-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-2-1.8-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.5 0-.6L9 8.2Z" />
    </svg>
  );
}

function getSocialUrl(socialLinks: unknown, key: string) {
  if (!socialLinks || typeof socialLinks !== "object" || Array.isArray(socialLinks)) return null;
  const value = Reflect.get(socialLinks, key);
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function SiteFooter({
  name,
  slogan,
  address,
  phone,
  openingHours,
  socialLinks,
}: SiteFooterProps) {
  const restaurantName = name?.trim() || "MONICA RESTO";
  const restaurantSlogan = slogan?.trim() || "Le goût du plaisir";
  const socialNetworkItems: { key: SocialNetwork; label: string; url: string }[] = [
    { key: "instagram", label: "Instagram", url: getSocialUrl(socialLinks, "instagram") ?? "" },
    { key: "facebook", label: "Facebook", url: getSocialUrl(socialLinks, "facebook") ?? "" },
    { key: "whatsapp", label: "WhatsApp", url: getSocialUrl(socialLinks, "whatsapp") ?? "" },
  ];
  const socialItems = socialNetworkItems.filter((item) => item.url);
  const phoneHref = phone?.trim().replace(/[^\d+]/g, "");

  return (
    <footer className="site-footer">
      <div className="footer-identity">
        <Link href="/" className="footer-brand-link" aria-label={`${restaurantName}, accueil`}>
          <RestaurantMark />
          <span className="footer-brand">{restaurantName}</span>
        </Link>
        <p className="footer-slogan">{restaurantSlogan}</p>
      </div>
      {(address || phone || openingHours) && (
        <div className="footer-details" aria-label="Coordonnées du restaurant">
          {address && <div className="footer-detail"><span>Adresse</span><strong>{address}</strong></div>}
          {phone && (
            <div className="footer-detail">
              <span>Téléphone</span>
              <a href={phoneHref ? `tel:${phoneHref}` : undefined}>{phone}</a>
            </div>
          )}
          {openingHours && <div className="footer-detail"><span>Horaires</span><strong>{openingHours}</strong></div>}
        </div>
      )}
      {socialItems.length > 0 && (
        <nav className="footer-socials" aria-label="Réseaux sociaux">
          <span>Suivez-nous</span>
          <div>
            {socialItems.map((item) => (
              <a href={item.url} key={item.key} aria-label={item.label} title={item.label} target="_blank" rel="noopener noreferrer">
                <SocialIcon network={item.key} />
              </a>
            ))}
          </div>
        </nav>
      )}
      <nav className="footer-legal" aria-label="Informations légales">
        <Link href="/conditions">Conditions générales</Link>
        <Link href="/confidentialite">Confidentialité</Link>
      </nav>
      <span className="footer-meta">© {new Date().getFullYear()} {restaurantName}</span>
    </footer>
  );
}
