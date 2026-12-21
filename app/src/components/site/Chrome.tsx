import { SITE } from "../../lib/site";

export const FONT_LINKS = [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Tomorrow:wght@200;300;400;500;600&family=Manrope:wght@300;400;500;600;700&display=swap",
  },
];

export function SiteHeader() {
  return (
    <header className="lr-header">
      <div className="lr-wrap lr-header-row">
        <a className="lr-brand" href="/">
          <img src="/media/logo.png" alt="" width={40} height={40} style={{ borderRadius: 10 }} />
          <span>
            {SITE.name}
            <small>{SITE.tagline}</small>
          </span>
        </a>
        <a className="lr-brand" href={SITE.tel} style={{ fontSize: 16 }}>
          {SITE.phone}
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="lr-footer">
      <div className="lr-wrap lr-footer-row">
        <span>{SITE.name}. Permanent LED, landscape and commercial lighting.</span>
        <span>
          <a href={SITE.tel}>{SITE.phone}</a> · <a href={`mailto:${SITE.ownerEmail}`}>{SITE.ownerEmail}</a>
        </span>
      </div>
    </footer>
  );
}
