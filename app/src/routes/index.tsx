import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import siteCss from "../site.css?url";
import { QuoteDesigner } from "../components/site/QuoteDesigner";
import { emailOwner } from "../lib/notify";
import { NightSky } from "../components/site/NightSky";
import { Effects } from "../components/site/Effects";

type GalleryItem = { id: string; caption: string | null; image_key: string };
function useGallery(kind: "work" | "community") {
  const [items, setItems] = useState<GalleryItem[]>([]);
  useEffect(() => {
    if (import.meta.env.VITE_STATIC_SITE === "1") return;
    fetch(`/api/gallery?kind=${kind}`)
      .then((r) => r.json())
      .then((j: { items?: GalleryItem[] }) => setItems(j.items ?? []))
      .catch(() => setItems([]));
  }, [kind]);
  return items;
}

export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Tomorrow:wght@200;300;400;500;600&family=Manrope:wght@300;400;500;600;700&display=swap" },
      { rel: "stylesheet", href: siteCss },
      { rel: "preload", as: "image", href: "/media/flyover-poster.jpg" },
    ],
  }),
  component: Home,
});

const PHONE = "734-308-8319";
const TEL = "tel:+17343088319";

function Logo({ size = 52 }: { size?: number }) {
  return <img className="badge-logo" src="/media/logo.png" alt="" width={size} height={size} />;
}

function Intro() {
  const [phase, setPhase] = useState<"plug" | "on" | "out" | "done">("plug");
  const vid = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("ml-intro") === "1"; sessionStorage.setItem("ml-intro", "1"); } catch { /* storage blocked */ }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduce) { setPhase("done"); return; }
    const v = vid.current;
    if (v) { v.muted = true; v.defaultPlaybackRate = 1.3; v.playbackRate = 1.3; }
    const t1 = window.setTimeout(() => {
      setPhase("on");
      if (v) { v.playbackRate = 1.3; v.play().catch(() => { /* poster stays */ }); }
    }, 1150);
    const t2 = window.setTimeout(() => setPhase((p) => (p === "done" ? p : "out")), 6100);
    const t3 = window.setTimeout(() => setPhase("done"), 6900);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); window.clearTimeout(t3); };
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    if (phase === "plug" || phase === "on") root.style.overflow = "hidden";
    else root.style.overflow = "";
    return () => { root.style.overflow = ""; };
  }, [phase]);
  if (phase === "done") return null;
  return (
    <div className={`intro intro-${phase}`} aria-hidden="true">
      <video ref={vid} src="/media/lightson.mp4" poster="/media/lightson-poster.jpg" muted playsInline preload="auto" />
      <div className="intro-shade" />
      <img className="intro-logo" src="/media/logo.png" alt="" width={112} height={112} />
      <svg className="plug-scene" viewBox="0 0 400 140">
        <g className="plug">
          <path className="cord" d="M232 70 C 150 70, 60 118, -260 112" />
          <rect className="plug-body" x="230" y="48" width="54" height="44" rx="11" />
          <rect className="plug-grip" x="240" y="58" width="3" height="24" rx="1.5" />
          <rect className="plug-grip" x="248" y="58" width="3" height="24" rx="1.5" />
          <rect className="prong" x="284" y="57" width="26" height="6" rx="2" />
          <rect className="prong" x="284" y="77" width="26" height="6" rx="2" />
        </g>
        <rect className="plate" x="298" y="14" width="22" height="112" rx="6" />
        <rect className="wall" x="320" y="0" width="90" height="140" />
        <g className="spark">
          <line x1="292" y1="70" x2="270" y2="40" />
          <line x1="292" y1="70" x2="262" y2="70" />
          <line x1="292" y1="70" x2="270" y2="100" />
          <line x1="292" y1="70" x2="292" y2="30" />
          <line x1="292" y1="70" x2="292" y2="110" />
        </g>
      </svg>
      <p className="intro-cap">{phase === "plug" ? "Plugging in" : "Lights on"}</p>
      <button type="button" onClick={() => setPhase("done")}>Skip intro</button>
    </div>
  );
}

function useMutedAutoplay() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.pause(); return; }
    v.play().catch(() => { /* poster stays */ });
  }, []);
  return ref;
}

function Hero() {
  const ref = useMutedAutoplay();
  return (
    <section className="hero" id="top">
      <video ref={ref} src="/media/flyover.mp4" poster="/media/flyover-poster.jpg" autoPlay muted loop playsInline preload="auto" aria-label="Drone flyover of a home outlined in permanent LED lights at dusk" />
      <div className="wrap">
        <h1>Lit every night. <span className="glow-text">Up for good.</span></h1>
        <div className="row">
          <p>Permanent LED lighting for homes and businesses across Downriver and Metro Detroit. Warm white for everyday, any color for the holidays, and the track blends into your trim by day.</p>
          <div className="ctas">
            <a className="cta-quote" href="#quote"><i />Get a free quote</a>
            <a className="cta-call" href={TEL}>Call {PHONE}</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Band() {
  const words = ["Permanent LED lighting", "Landscape lighting", "Commercial lighting", "Locally owned", "Downriver and Metro Detroit", "Free quotes"];
  const row = words.map((w) => <span key={w}>{w}</span>);
  return (
    <div className="band" aria-hidden="true">
      <div>{row}{words.map((w) => <span key={`${w}-2`}>{w}</span>)}</div>
    </div>
  );
}

function Rail() {
  const items = [
    ["16M", "color options from one app"],
    ["50,000", "hour LED lifespan"],
    ["5 yr", "parts coverage on LEDs"],
    ["~2 hr", "typical quote turnaround"],
  ];
  return (
    <div className="rail">
      <ul className="wrap">
        {items.map(([b, s]) => (<li key={b}><b>{b}</b><span>{s}</span></li>))}
      </ul>
    </div>
  );
}

function SwitchOn() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.currentTime = v.duration || 5.5; return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting && v.paused && v.currentTime < 0.1) v.play().catch(() => {}); });
    }, { threshold: 0.55 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const replay = () => { const v = ref.current; if (v) { v.currentTime = 0; v.play().catch(() => {}); } };
  return (
    <section className="switch" id="how-it-looks">
      <div className="wrap grid">
        <div>
          <h2>Hidden by day. Hard to miss at night.</h2>
          <p className="lead" style={{ marginTop: 22 }}>The lights sit in a slim aluminum track under your eaves, color matched to your trim. You stop noticing it in daylight. Then the sun goes down and the whole roofline comes on at once, on a schedule you set.</p>
          <dl>
            <dt>Track</dt><dd>Low profile, painted to match your fascia</dd>
            <dt>Control</dt><dd>Phone app, plus Google Home, Alexa and Control4</dd>
            <dt>Weather</dt><dd>Built for Michigan winters and summer storms</dd>
            <dt>Power</dt><dd>Low draw LEDs on one outdoor outlet</dd>
          </dl>
        </div>
        <figure>
          <video ref={ref} src="/media/lightson.mp4" poster="/media/lightson-poster.jpg" muted playsInline preload="metadata" aria-label="A home's roofline lights switching on at night" />
          <button type="button" className="replay" onClick={replay}>Replay the switch on</button>
        </figure>
      </div>
    </section>
  );
}

type Scene = { id: string; label: string; line: string; kind: "img" | "video"; src: string; poster?: string; tag: string };
const SCENES: Scene[] = [
  { id: "warm", label: "Everyday warm", line: "Soft warm white along the soffits. Most nights, this is it.", kind: "img", src: "/media/accent.webp", tag: "Warm white soffit lighting" },
  { id: "crisp", label: "Crisp white", line: "Bright, clean outline for modern and white homes.", kind: "img", src: "/media/large-utah-home-accent.webp", tag: "Roofline accent, bright white" },
  { id: "holiday", label: "Holidays", line: "Red and green for December. Saved once, back every year.", kind: "video", src: "/media/holiday.mp4", poster: "/media/holiday-poster.jpg", tag: "Seasonal colors" },
  { id: "landscape", label: "Landscape", line: "Path and garden lights, synced to the roofline.", kind: "video", src: "/media/path.mp4", poster: "/media/path-poster.jpg", tag: "Pathway lighting" },
  { id: "brick", label: "Brick and stone", line: "Warm accent light that brings out texture.", kind: "img", src: "/media/img-1244.webp", tag: "Accent lighting at dusk" },
];

function SceneMedia({ s }: { s: Scene }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
  }, [s.id]);
  return s.kind === "video"
    ? <video key={s.id} ref={ref} src={s.src} poster={s.poster} muted loop playsInline autoPlay aria-label={s.tag} />
    : <img key={s.id} src={s.src} alt={s.tag} loading="lazy" />;
}

function Scenes() {
  const [cur, setCur] = useState(SCENES[0].id);
  const s = SCENES.find((x) => x.id === cur) ?? SCENES[0];
  return (
    <section className="scenes" id="scenes">
      <div className="wrap">
        <div className="head">
          <h2>One install. Every season.</h2>
          <p className="lead">Pick a look from your phone tonight and change it tomorrow. These are real homes we've lit.</p>
        </div>
        <div className="stage">
          <div className="scene-tabs" role="tablist" aria-label="Lighting looks">
            {SCENES.map((x) => (
              <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={x.id === cur} aria-controls="scene-panel" onClick={() => setCur(x.id)}>
                <strong>{x.label}</strong>{x.line}
              </button>
            ))}
          </div>
          <div className="scene-media" id="scene-panel" role="tabpanel" aria-labelledby={`tab-${s.id}`}>
            <SceneMedia s={s} />
            <span className="tag">{s.tag}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

type Product = { id: string; group: string; name: string; img: string; alt: string; thumb?: string; thumbAlt?: string; body: string; specs: [string, string][]; best: string[] };
const PRODUCTS: Product[] = [
  {
    id: "eave", group: "Roofline", name: "Eave lights", img: "/media/products/eave-garage.webp", alt: "Home and garage outlined with JellyFish eave lights at dusk",
    thumb: "/media/products/eave-track.webp", thumbAlt: "Slim eave light track being fitted under a soffit",
    body: "JellyFish eave lights sit in a slim aluminum track under your roof edge, painted to match your soffit or fascia. By day the track blends into your trim. At night you get clean white light for everyday, or any color for holidays, game days and parties.",
    specs: [
      ["Spacing", "Lights 6, 9 or 16 inches apart. 9 inches is the most popular look"],
      ["Color", "Full RGB color, plus white you can set from 2200K warm to 7000K cool"],
      ["Lens", "Frosted, with 3 diodes per light, so no hot spots or shadows"],
      ["Power", "48V low voltage, under 1 watt per light on full white, plugs into a standard outlet"],
      ["Weather", "Rated from -40°F to 131°F for Michigan winters and summers"],
      ["Safety", "UL certified and ETL listed"],
      ["Control", "JellyFish app over 2.4GHz WiFi, and it keeps working without WiFi"],
    ],
    best: ["Rooflines and gables", "Garages", "Holidays all year"],
  },
  {
    id: "pathway", group: "Landscape", name: "Pathway lights", img: "/media/products/pathway.webp", alt: "JellyFish pathway light glowing over a stone bed at night",
    body: "Low post lights that spread light down and out across walkways, driveways and steps. Guests can see where they're going, and the yard looks finished after dark.",
    specs: [
      ["Light", "Shines down across the path for safe footing"],
      ["Color", "The same white and full color range as your eave lights"],
      ["Build", "Weather resistant for year round use"],
      ["Control", "Same app and schedules as your roofline"],
    ],
    best: ["Walkways", "Driveways", "Steps and entries"],
  },
  {
    id: "cylinder", group: "Landscape", name: "Cylinder lights", img: "/media/products/cylinder.webp", alt: "JellyFish cylinder light lighting a garden bed at night",
    body: "Compact fixtures that sit in flower beds and along borders. They give plants, mulch beds and garden features a soft, even glow without lighting up the whole yard.",
    specs: [
      ["Light", "Soft, even glow for beds and borders"],
      ["Color", "The same white and full color range as your eave lights"],
      ["Build", "Weather resistant for year round use"],
      ["Control", "Same app and schedules as your roofline"],
    ],
    best: ["Flower beds", "Borders", "Garden features"],
  },
  {
    id: "spot", group: "Landscape", name: "Spot lights", img: "/media/products/spot.webp", alt: "JellyFish spot light aimed from a rock bed",
    body: "Aimable fixtures that wash light up trees, columns, stone, flags and sculptures. Point them where you want people to look.",
    specs: [
      ["Light", "Aimable beam for trees, stone and architecture"],
      ["Color", "The same white and full color range as your eave lights"],
      ["Build", "Weather resistant for year round use"],
      ["Control", "Same app and schedules as your roofline"],
    ],
    best: ["Trees", "Stone and columns", "Flags and signs"],
  },
  {
    id: "patio", group: "Outdoor living", name: "Patio lights", img: "/media/products/patio.webp", alt: "JellyFish patio lights strung across a pergola at night",
    thumb: "/media/products/patio-pergola.webp", thumbAlt: "Pergola lit with JellyFish patio lights",
    body: "Overhead lights for pergolas, covered patios and decks. Warm white for dinner outside, brighter white when you need to see, and color when you're hosting. They're built to work with JellyFish eave and landscape lights.",
    specs: [
      ["Use", "Pergolas, covered patios, decks and commercial patios"],
      ["Color", "Warm to cool white plus full color"],
      ["Build", "Weather resistant for year round use"],
      ["Control", "Same app as your eave and landscape lights"],
    ],
    best: ["Pergolas", "Covered patios", "Decks", "Restaurant patios"],
  },
  {
    id: "saber", group: "Commercial and modern", name: "Saber linear lights", img: "/media/products/saber.webp", alt: "Modern home with Saber linear lighting along the roofline",
    body: "A continuous line of light instead of individual points. Saber suits modern homes and businesses: outward along a roofline, washing down a wall, or as indirect accent light on architecture and storefronts.",
    specs: [
      ["Output", "60 LEDs and 480 lumens per meter"],
      ["Beam", "180 degree spread"],
      ["Power", "24V low voltage"],
      ["Mounting", "Outward roofline, downward perimeter or indirect accent"],
    ],
    best: ["Storefronts", "Modern homes", "Architectural accents"],
  },
];

function Products() {
  const [cur, setCur] = useState(PRODUCTS[0].id);
  const p = PRODUCTS.find((x) => x.id === cur) ?? PRODUCTS[0];
  return (
    <section className="prod" id="services">
      <div className="wrap">
        <div className="prod-head">
          <div>
            <p className="eyebrow">Authorized JellyFish Lighting dealer</p>
            <h2>What we install</h2>
          </div>
          <p className="lead">Every light here is a JellyFish Lighting product, installed by our own crew. Eave, landscape and patio lights all run in one app, so a single tap sets the whole property. Tap a light to see it.</p>
        </div>
        <div className="prod-tabs" role="tablist" aria-label="Lights we install">
          {PRODUCTS.map((x) => (
            <button key={x.id} type="button" role="tab" id={`ptab-${x.id}`} aria-selected={x.id === cur} aria-controls="prod-panel" onClick={() => setCur(x.id)}>
              <small>{x.group}</small><strong>{x.name}</strong>
            </button>
          ))}
        </div>
        <div className="prod-card" id="prod-panel" role="tabpanel" aria-labelledby={`ptab-${p.id}`}>
          <figure>
            <img key={p.img} className="main" src={p.img} alt={p.alt} loading="lazy" />
            {p.thumb ? <img key={p.thumb} className="thumb" src={p.thumb} alt={p.thumbAlt ?? ""} loading="lazy" /> : null}
          </figure>
          <div className="prod-info">
            <p className="eyebrow">{p.group}</p>
            <h3>{p.name}</h3>
            <p>{p.body}</p>
            <dl>
              {p.specs.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
            </dl>
            <ul className="best">{p.best.map((b) => <li key={b}>{b}</li>)}</ul>
            <a className="cta-quote" href="#quote"><i />Price {p.name.toLowerCase()} for my home</a>
          </div>
        </div>
        <p className="credit">Product photos courtesy of JellyFish Lighting.</p>
      </div>
    </section>
  );
}

function Process() {
  const s = [
    ["Request a quote", "Draw lights on a photo of your home, or fill out the short form."],
    ["Get your report", "We send a quote and layout, usually within about 2 hours."],
    ["Schedule the visit", "We confirm measurements on site and pick your track color."],
    ["Flip the switch", "Install, test, and an app walkthrough. Then enjoy it every night."],
  ];
  return (
    <section id="process">
      <div className="wrap">
        <h2>How it works</h2>
        <ol className="steps">
          {s.map(([h, p]) => (<li key={h}><h3>{h}</h3><p>{p}</p></li>))}
        </ol>
      </div>
    </section>
  );
}

function Community() {
  const points = [
    ["Locally owned", "Started by Dylan Young and run by young entrepreneurs from right here in the area."],
    ["We do the work", "The people who quote your home are the same people installing it. No subcontractors."],
    ["Neighbors first", "Our customers are our neighbors, and a lot of them become friends."],
  ];
  const pics = [
    ["/media/community/thank-you.webp", "A thank-you post from a happy customer"],
    ["/media/community/client-garage.webp", "Meeting the homeowner on install day"],
    ["/media/community/storefront.webp", "Lighting up a local business"],
    ["/media/community/crew-1.webp", "The crew after a stone-front install"],
    ["/media/community/client-chat.webp", "Talking lights with a neighbor"],
  ];
  return (
    <section className="community" id="community">
      <div className="wrap">
        <div className="comm-head">
          <h2>Young, local and proud of this community</h2>
          <p className="lead">We're young local entrepreneurs who built this business from the ground up. Every home and storefront we light is in a neighborhood we care about, and we love meeting the families and business owners behind them.</p>
        </div>
        <div className="comm-teaser">
          {pics.map(([src, cap]) => (
            <figure key={src}><img src={src} alt={cap} loading="lazy" /><figcaption>{cap}</figcaption></figure>
          ))}
        </div>
        <ul className="comm-points">
          {points.map(([h, p]) => (<li key={h}><h3>{h}</h3><p>{p}</p></li>))}
        </ul>
        <a className="comm-more" href="/about">Meet the crew and our customers &rarr;</a>
      </div>
    </section>
  );
}

function Gallery() {
  const ref = useRef<HTMLDivElement>(null);
  const shots = [
    ["/media/large-utah-home-accent.webp", "Roofline accent, warm white"],
    ["/media/christmas.webp", "Seasonal colors for the holidays"],
    ["/media/accent.webp", "Mountain-side home with soffit LEDs"],
    ["/media/security3.webp", "Full outline in white at night"],
    ["/media/img-1244.webp", "Brick home, accent lighting at dusk"],
    ["/media/landscape-lighting-2.webp", "Landscape pathway glow"],
    ["/media/hero-light.webp", "Permanent LEDs at blue hour"],
  ];
  const extra = useGallery("work");
  const all: [string, string][] = [...extra.map((g): [string, string] => [`/api/img/${g.image_key}`, g.caption || "Recent install"]), ...(shots as [string, string][])];
  const go = (d: number) => ref.current?.scrollBy({ left: d * Math.min(580, window.innerWidth * 0.85), behavior: "smooth" });
  return (
    <section className="gal" id="work">
      <div className="wrap head">
        <h2>Recent installs</h2>
        <div className="arrows">
          <button type="button" aria-label="Previous photo" onClick={() => go(-1)}>&#8249;</button>
          <button type="button" aria-label="Next photo" onClick={() => go(1)}>&#8250;</button>
        </div>
      </div>
      <div className="reel" ref={ref} tabIndex={0} aria-label="Install photos" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
        {all.map(([src, cap]) => (
          <figure key={src}><img src={src} alt={cap} loading="lazy" /><figcaption>{cap}</figcaption></figure>
        ))}
      </div>
    </section>
  );
}

function Area() {
  const towns = ["Wyandotte", "Trenton", "Flat Rock", "Sterling Heights", "Birmingham"];
  return (
    <section className="area" id="area">
      <div className="wrap grid">
        <div>
          <h2>Lighting up Downriver and Metro Detroit</h2>
          <p className="lead" style={{ marginTop: 22 }}>We install across Downriver and the Metro Detroit suburbs. Not sure if you're in range? Send your address with the quote form and we'll tell you.</p>
        </div>
        <ul className="towns">
          {towns.map((t) => <li key={t}>{t}</li>)}
          <li className="more">and nearby</li>
        </ul>
      </div>
    </section>
  );
}

function Faq() {
  const q = [
    ["Can you see the lights during the day?", "Barely. The track is color matched to your trim and tucked under the roof edge, so from the street it reads as part of the house."],
    ["How long do they last, and what's covered?", "The LEDs are rated for 50,000 hours and come with 5 years of parts coverage."],
    ["Do I control them from my phone?", "Yes. The app handles colors, timers and saved scenes, and it works with Google Home, Alexa and Control4."],
    ["Will they hold up in a Michigan winter?", "They're built for outdoor use year round, including snow, ice and summer heat."],
    ["Do you drill into my roof?", "No. The track mounts to the fascia or soffit, not the shingles."],
    ["How fast will I get a quote?", "Usually within about 2 hours of your request during business hours."],
  ];
  return (
    <section className="faq" id="faq">
      <div className="wrap grid">
        <h2>Good questions</h2>
        <div>
          {q.map(([s, a]) => (<details key={s}><summary>{s}</summary><p>{a}</p></details>))}
        </div>
      </div>
    </section>
  );
}

function Quote() {
  const [mode, setMode] = useState<"design" | "quick">("design");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const get = (k: string) => String(d.get(k) ?? "").trim();
    if (!get("email") && !get("phone")) { setMsg({ ok: false, text: "Add your email or phone so we can send your quote." }); return; }
    if (get("company_website")) { setMsg({ ok: true, text: "Thanks! We got your request." }); return; }
    setSending(true);
    // Emails the request straight to the owner's inbox.
    const ok = await emailOwner(`New quote request from ${get("name") || "the website"}`, {
      Name: get("name") || "Not given",
      Email: get("email") || "Not given",
      Phone: get("phone") || "Not given",
      Address: get("address") || "Not given",
      "Interested in": get("interest"),
      Notes: get("notes") || "None",
    }, get("email") || undefined);
    if (!ok) { setSending(false); setMsg({ ok: false, text: `Sorry, that didn't go through. Please call or text ${PHONE}.` }); return; }
    setSending(false);
    form.reset();
    setMsg({ ok: true, text: `Thanks! Your request is in and we'll reply soon, usually within about 2 hours. Need us sooner? Call or text ${PHONE}.` });
  };
  return (
    <section className="quote" id="quote">
      <div className="bg" aria-hidden="true" />
      <div className="wrap">
        <div className="quote-head">
          <div>
            <h2>Get a free quote</h2>
            <p className="lead" style={{ marginTop: 22 }}>Upload a photo of your home and draw exactly where you want lights, or send a quick request. Either way we'll get back to you with a price, usually within about 2 hours.</p>
          </div>
          <div className="quote-tabs" role="tablist" aria-label="Quote options">
            <button type="button" role="tab" aria-selected={mode === "design"} onClick={() => setMode("design")}>Design lights on my home</button>
            <button type="button" role="tab" aria-selected={mode === "quick"} onClick={() => setMode("quick")}>Quick request</button>
          </div>
        </div>
      </div>
      {mode === "design" ? (
        <div className="wrap designer-wrap"><QuoteDesigner /></div>
      ) : (
      <div className="wrap grid">
        <div>
          <div className="contact">
            <div><span>Call or text</span><a href={TEL}>{PHONE}</a></div>
            <div><span>Service area</span><strong>Downriver and Metro Detroit</strong></div>
          </div>
        </div>
        <form className="qform" onSubmit={submit} noValidate>
          <label>Name<input name="name" autoComplete="name" /></label>
          <label>Phone <small>Optional</small><input name="phone" type="tel" autoComplete="tel" /></label>
          <label className="full">Email<input name="email" type="email" autoComplete="email" /></label>
          <label className="full">Home or business address <small>Helps us measure</small><input name="address" autoComplete="street-address" /></label>
          <label className="full">What are you interested in?
            <select name="interest" defaultValue="Permanent LED lighting">
              <option>Permanent LED lighting</option>
              <option>Landscape lighting</option>
              <option>Permanent LEDs and landscape</option>
              <option>Commercial lighting</option>
              <option>Not sure yet</option>
            </select>
          </label>
          <label className="full">Anything else <small>Optional</small><textarea name="notes" /></label>
          <label className="hp" aria-hidden="true">Leave empty<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
          <button className="send" type="submit" disabled={sending}><span />{sending ? "Sending..." : "Send my quote request"}</button>
          {msg ? <p className={msg.ok ? "msg ok" : "msg err"} role="status">{msg.text}</p> : null}
        </form>
      </div>
      )}
    </section>
  );
}

function Home() {
  return (
    <div className="ml">
      <NightSky />
      <Effects />
      <Intro />
      <header className="top">
        <div className="wrap">
          <a className="brand" href="#top" aria-label="My Cleaning & Lighting home"><Logo /><span className="brand-text">My Cleaning &amp; Lighting<small>Permanent LED lighting</small></span></a>
          <nav className="nav" aria-label="Main">
            <a href="#quote">Design my lights</a>
            <a href="#services">What we install</a>
            <a href="#scenes">Looks</a>
            <a href="/about">About us</a>
            <a href="#faq">FAQ</a>
            <a className="call" href={TEL}>{PHONE}</a>
          </nav>
        </div>
      </header>
      <main>
        <Hero />
        <Community />
        <Band />
        <Products />
        <Rail />
        <SwitchOn />
        <Scenes />
        <Process />
        <Gallery />
        <Area />
        <Faq />
        <Quote />
      </main>
      <footer className="foot">
        <div className="wrap">
          <a className="brand" href="#top" aria-label="My Cleaning & Lighting home"><Logo size={64} /><span>My Cleaning &amp; Lighting</span></a>
          <span>Permanent LED, landscape and commercial lighting. Downriver and Metro Detroit.</span>
          <a href={TEL}>{PHONE}</a>
        </div>
      </footer>
    </div>
  );
}
