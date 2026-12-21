import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import siteCss from "../site.css?url";
import { FONT_LINKS } from "../components/site/Chrome";
import { SITE } from "../lib/site";
import { NightSky } from "../components/site/NightSky";
import { Effects } from "../components/site/Effects";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About us | My Cleaning & Lighting" },
      { name: "description", content: "Meet the young, local crew behind My Cleaning & Lighting and the neighbors and businesses we light up across Downriver and Metro Detroit." },
    ],
    links: [...FONT_LINKS, { rel: "stylesheet", href: siteCss }],
  }),
  component: About,
});

type GalleryItem = { id: string; caption: string | null; image_key: string };

const PHOTOS: [string, string, string][] = [
  ["/media/community/crew-1.webp", "The crew after a stone-front install", "a"],
  ["/media/community/thank-you.webp", "A customer's thank-you post", "b"],
  ["/media/community/client-garage.webp", "Meeting the homeowner on install day", "c"],
  ["/media/community/storefront.webp", "Lighting up a local business", "d"],
  ["/media/community/client-chat.webp", "Talking lights with a neighbor", "e"],
  ["/media/community/crew-2.webp", "Lit up and ready for the night", "f"],
  ["/media/img-1502.webp", "The My Cleaning & Lighting crew", "g"],
];

function About() {
  const [extra, setExtra] = useState<GalleryItem[]>([]);
  useEffect(() => {
    if (import.meta.env.VITE_STATIC_SITE === "1") return;
    fetch("/api/gallery?kind=community")
      .then((r) => r.json())
      .then((j: { items?: GalleryItem[] }) => setExtra(j.items ?? []))
      .catch(() => setExtra([]));
  }, []);
  const classes = ["b", "c", "d", "e", "f", "g", "a"];
  return (
    <div className="ml">
      <NightSky />
      <Effects />
      <header className="ab-top">
        <div className="wrap">
          <a className="brand" href="/" aria-label="My Cleaning & Lighting home">
            <img className="badge-logo" src="/media/logo.png" alt="" width={46} height={46} />
            <span className="brand-text">My Cleaning &amp; Lighting<small>Permanent LED lighting</small></span>
          </a>
          <nav className="nav" aria-label="Main">
            <a href="/">Home</a>
            <a href="/#work">Our work</a>
            <a href="/#quote">Design my lights</a>
            <a className="call" href={SITE.tel}>{SITE.phone}</a>
          </nav>
        </div>
      </header>
      <main>
        <section className="ab-hero">
          <div className="wrap">
            <h1>Young, local and <span className="glow-text" style={{ background: "var(--aurora)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>all in</span> on this community.</h1>
            <p className="lead">My Cleaning &amp; Lighting was started by Dylan Young and is run by a crew of young local entrepreneurs. We built this business ourselves, we show up to every job ourselves, and the people we work for are our neighbors.</p>
            <div className="mosaic">
              {PHOTOS.map(([src, cap, cls]) => (
                <figure key={src} className={cls}>
                  <img src={src} alt={cap} loading={cls === "a" ? "eager" : "lazy"} />
                  <figcaption>{cap}</figcaption>
                </figure>
              ))}
              {extra.map((g, i) => (
                <figure key={g.id} className={classes[i % classes.length]}>
                  <img src={`/api/img/${g.image_key}`} alt={g.caption || "Out in the community"} loading="lazy" />
                  {g.caption ? <figcaption>{g.caption}</figcaption> : null}
                </figure>
              ))}
            </div>
          </div>
        </section>
        <section>
          <div className="wrap ab-story">
            <h2>Why we do this</h2>
            <div>
              <p>We started My Cleaning &amp; Lighting because we love seeing a whole street light up, and because we wanted to build something real right here at home.</p>
              <p>When you call us, you talk to the people who will be on your roof. We take the time to get your design right, walk you through the app before we leave, and we're a phone call away if anything ever needs a look.</p>
              <p>A lot of our work comes from neighbors telling neighbors. That trust matters to us more than anything, and we work hard to keep it.</p>
            </div>
          </div>
        </section>
        <section style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="ab-cta">
              <h2>Want your home lit up next?</h2>
              <div className="row">
                <a className="cta-quote" href="/#quote"><i />Design lights on my home</a>
                <a className="cta-call" href={SITE.tel}>Call {SITE.phone}</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="foot">
        <div className="wrap">
          <a className="brand" href="/"><img className="badge-logo" src="/media/logo.png" alt="" width={56} height={56} /><span>My Cleaning &amp; Lighting</span></a>
          <span>Permanent LED, landscape and commercial lighting. Downriver and Metro Detroit.</span>
          <a href={SITE.tel}>{SITE.phone}</a>
        </div>
      </footer>
    </div>
  );
}
