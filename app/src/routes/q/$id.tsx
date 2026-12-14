import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader, SiteFooter, FONT_LINKS } from "../../components/site/Chrome";

export const Route = createFileRoute("/q/$id")({
  head: () => ({ meta: [{ title: "Lighting design" }, { name: "robots", content: "noindex, nofollow" }], links: FONT_LINKS }),
  component: QuoteView,
});

type Quote = {
  id: string;
  created_at: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  colors: string | null;
  runs: number;
  status: string;
  design_key: string;
  photo_key: string | null;
};

function QuoteView() {
  const { id } = Route.useParams();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [missing, setMissing] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);

  useEffect(() => {
    fetch(`/api/quote/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((j: { ok?: boolean; quote?: Quote }) => (j.ok && j.quote ? setQuote(j.quote) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [id]);

  return (
    <div className="lr-page">
      <SiteHeader />
      <main className="lr-wrap qv">
        {missing ? (
          <p>This design could not be found.</p>
        ) : !quote ? (
          <p>Loading design...</p>
        ) : (
          <>
            <h1 className="lr-display" style={{ fontSize: 38, margin: "0 0 20px" }}>
              Lighting design from {quote.name}
            </h1>
            <div className="qv-grid">
              <div className="dz-panel">
                <img src={`/api/img/${showPhoto && quote.photo_key ? quote.photo_key : quote.design_key}`} alt="Customer lighting design" />
                <div className="dz-toolbar">
                  <div className="dz-group">
                    <button type="button" className="dz-tool" aria-pressed={!showPhoto} onClick={() => setShowPhoto(false)}>
                      With lights
                    </button>
                    {quote.photo_key ? (
                      <button type="button" className="dz-tool" aria-pressed={showPhoto} onClick={() => setShowPhoto(true)}>
                        Original photo
                      </button>
                    ) : null}
                  </div>
                  <a className="dz-tool" href={`/api/img/${quote.design_key}`} download="lighting-design.jpg" style={{ textDecoration: "none" }}>
                    Download
                  </a>
                </div>
              </div>
              <div className="dz-panel">
                <dl>
                  <div><dt>Received</dt><dd>{new Date(quote.created_at.replace(" ", "T") + "Z").toLocaleString()}</dd></div>
                  <div><dt>Phone</dt><dd>{quote.phone ? <a href={`tel:${quote.phone}`}>{quote.phone}</a> : "Not given"}</dd></div>
                  <div><dt>Email</dt><dd>{quote.email ? <a href={`mailto:${quote.email}`}>{quote.email}</a> : "Not given"}</dd></div>
                  <div><dt>Address</dt><dd>{quote.address || "Not given"}</dd></div>
                  <div><dt>Colors</dt><dd>{quote.colors || "Not given"}</dd></div>
                  <div><dt>Light runs drawn</dt><dd>{quote.runs}</dd></div>
                  <div><dt>Notes</dt><dd>{quote.notes || "None"}</dd></div>
                </dl>
              </div>
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
