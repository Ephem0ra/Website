import type { Metadata } from "next";
import Link from "next/link";
import IntroBurn from "@/components/home/IntroBurn";
import TrustHomeScripts from "@/components/home/TrustHomeScripts";
import ContactRouter from "@/components/home/ContactRouter";
import { productById } from "@/lib/products";
import { siteUrl } from "@/lib/site";
import styles from "./home-trust.module.css";

/* Home — "Trust Begins at Execution", second generation after review.
   The drawing is a constructed pencil template (see cryostatDrawing.ts);
   copy and links come from the approved truth record in src/lib/products.ts. */

export const metadata: Metadata = {
  title: "EPHEMØRA — Make digital work easier to understand",
  description:
    "EPHEMØRA builds tools that help teams understand, shape and run software and computing work.",
  alternates: { canonical: siteUrl() },
  openGraph: {
    title: "EPHEMØRA — Make digital work easier to understand",
    description:
      "Explore five products that make different parts of computing work easier to understand and manage.",
    siteName: "EPHEMØRA",
    type: "website",
    locale: "en_US",
    url: siteUrl(),
    images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA — Trust Begins at Execution" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EPHEMØRA — Make digital work easier to understand",
    description:
      "Explore five products that make different parts of computing work easier to understand and manage.",
    images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA — Trust Begins at Execution" }],
  },
};

const homeProductIds = ["skyline", "cell", "quburn", "enterprise", "compute"] as const;
const homeProducts = homeProductIds.map((id) => ({ id, product: productById[id] }));

const philosophyItems = [
  { heading: "Explore", sub: "See software as a city and learn by building", product: "Skyline", href: "/world/skyline" },
  { heading: "Run", sub: "Set clear limits around a program", product: "Cell", href: "/world/cell" },
  { heading: "Track", sub: "Connect a quantum job to its result", product: "QuBurn", href: "/world/quburn" },
  { heading: "Scope", sub: "Shape an engagement around real work", product: "Ephemora Enterprise", href: "/world/enterprise" },
  { heading: "Plan", sub: "Help shape compute around a job", product: "Compute", href: "/world/compute" },
];

const whyColumns = [
  {
    heading: "AI & Software Execution",
    copy: "A 2026 CISA-led guide flags privilege creep, misaligned behavior and opaque event records as risks of agentic AI—and recommends avoiding broad, unrestricted access.",
    source: "CISA + international partners · Agentic AI guidance (May 2026)",
    href: "https://www.cisa.gov/news-events/news/cisa-us-and-international-partners-release-guide-secure-adoption-agentic-ai",
  },
  {
    heading: "Quantum Computing",
    copy: "A 2026 GAO review found the U.S. quantum strategy still lacks progress measures, future resource planning and clear agency roles—making accountable milestones essential.",
    source: "U.S. GAO · Quantum strategy review (March 2026)",
    href: "https://files.gao.gov/reports/GAO-26-107759/index.html",
  },
  {
    heading: "Digital Trust & Verification",
    copy: "NIST's 2026 guidance for agencies and cloud providers calls for stronger key management, token verification and lifecycle controls against forgery, theft and misuse.",
    source: "NIST IR 8587 · Token & assertion security (September 2026)",
    href: "https://csrc.nist.gov/pubs/ir/8587/final",
  },
];

const marketItems = [
  { heading: "Software teams", copy: "Understand a large project or set clearer limits around code that runs." },
  { heading: "Schools & universities", copy: "Explore software structure and learn by working through practical exercises." },
  { heading: "Platform teams", copy: "Bring workload needs into conversations about execution and compute." },
  { heading: "Quantum research", copy: "Explore how delegated jobs can be approved and tracked." },
];

/* Product-card copy: plain summaries of the different work each product does. */
const cardCopy: Record<(typeof homeProductIds)[number], { tag: string; text: string; fig: string }> = {
  skyline: {
    tag: "Visual learning and building",
    text: "Explore software as a city, follow marked findings, or build small apps with Forge.",
    fig: "city",
  },
  cell: {
    tag: "Controlled software execution",
    text: "Run WebAssembly code with clear access and resource limits, then keep an optional run report.",
    fig: "cell",
  },
  quburn: {
    tag: "Quantum job records",
    text: "Give quantum jobs an approval ticket and a record of the accepted run.",
    fig: "qb",
  },
  enterprise: {
    tag: "Private evaluation by arrangement",
    text: "Agree how sensitive work runs, what access it gets, and what record it leaves.",
    fig: "ent",
  },
  compute: {
    tag: "In development · Design partners wanted",
    text: "Describe a job and help shape how compute resources are chosen for it.",
    fig: "compute",
  },
};

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="14" height="14" style={{ display: "inline", verticalAlign: "middle" }}>
      <path d="M3 12h17M14 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className={styles.site} data-home="">
      {/* The draft's html.js gate: reveal styles only apply once JS is present. */}
      <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.add("js")' }} />
      {/* Intro gate, pre-paint: the overlay only plays for a first session
          visit that has JS, full motion and no ?intro=0 bypass (QA). */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            'try{if(location.search.indexOf("intro=0")===-1&&!sessionStorage.getItem("ephemora-intro-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&localStorage.getItem("ephemora-motion")!=="reduce")document.documentElement.classList.add("intro-live")}catch(e){}',
        }}
      />
      <IntroBurn />
      <TrustHomeScripts />
      <a href="#main" className={styles.skipLink}>Skip to content</a>

      {/* Das gefaltete Protokoll: Canvas-Bühne (Papier, Konturen, Faltung,
          Route, Staub) hinter dem Inhalt; SVG-Tinte und Stempel darüber. */}
      <canvas id="foldStage" className={styles.foldStage} aria-hidden="true" />

      <svg id="bg" className={styles.drawStroke} width="0" height="0" viewBox="0 0 600 900" aria-hidden="true">
        <g id="qc" />
      </svg>
      <div id="mapInk" aria-hidden="true" />
      <div id="foldStamps" aria-hidden="true" />
      <p className={styles.srOnly}>
        Background figure: the homepage is drawn as a folded field map. A canvas layer renders the paper, its creases and a copper route line across five product regions — City, Cell, Qubit, Enterprise and Compute — each revealed as its fold opens, with graphite dust at every crease and a verified node where the route ends. The pencil schematic of a dilution cryostat is drawn in five phases: construction, structure, components, annotation and evidence.
      </p>
      <p id="ph" className={styles.phaseNote} aria-hidden="true" />

      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerRow}`}>
          <a className={styles.wordmark} href="#top">EPHEM<span className={styles.wordmarkMark}>Ø</span>RA</a>
          <nav className={styles.nav} id="siteNav" aria-label="Main">
            <a href="#products">Products</a>
            <a href="#philosophy">Platform</a>
            <a href="#how">How It Works</a>
            <a href="#why">Why Now</a>
            <a href="#markets">Markets</a>
            <Link href="/playground">Playground</Link>
            <a href="#contact">Contact</a>
          </nav>
          <div className={styles.headerTools}>
            <Link href="/playground" className={styles.quietPlayground}>Playground</Link>
            <button className={styles.menuBtn} id="menuBtn" type="button" aria-expanded="false" aria-controls="siteNav" aria-label="Menu">
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
        <i id="pg" className={styles.progress} aria-hidden="true" />
      </header>

      <main id="main" className={styles.main}>
        <section id="top" className={styles.hero}>
          <div className={styles.wrap}>
            <div className={styles.heroBox}>
              <p className={styles.kicker}>Tools for computing work</p>
              <h1 className={styles.title}>Make digital work easier to understand.</h1>
              <p className={styles.lead}>
                EPHEMØRA builds tools that help teams explore software, shape how it runs, and plan the compute it needs.
              </p>
              <p className={styles.heroPlain}>Five products address different parts of the work, from visual learning to controlled execution and compute planning.</p>
              <p>
                <a className={`${styles.btn} ${styles.btnPrimary}`} href="#products">Explore the products</a>
                <a className={styles.btn} href="#contact">Build with EPHEMØRA</a>
              </p>
            </div>
          </div>
        </section>

        <section id="products" className={styles.section}>
          <div className={styles.wrap}>
            <p className={styles.kicker}>Portfolio</p>
            <h2 className={styles.heading}>Five tools for better computing work.</h2>
            <p className={styles.lead}>Each product makes a different part of digital work easier to understand, shape, or run.</p>
            <div className={styles.grid2}>
              {homeProducts.map(({ id, product }, index) => (
                <article key={id} className={styles.card} data-reveal="" data-fig-host="">
                  <svg className={styles.fig} data-fig={cardCopy[id].fig} viewBox="0 0 200 140" aria-hidden="true" />
                  <p className={styles.kicker}>{String(index + 1).padStart(2, "0")}</p>
                  <h3 className={styles.subheading}>{product.name}</h3>
                  <p className={styles.cardTag}>{cardCopy[id].tag}</p>
                  <p>{cardCopy[id].text}</p>
                  <Link href={`/world/${id}`}>Visit product page <Arrow /></Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="philosophy" className={styles.section}>
          <div className={styles.wrap}>
            <p className={styles.kicker}>Control. Verify. Trust.</p>
            <h2 className={styles.heading}>Different products. A clearer view of computing.</h2>
            <p className={styles.lead}>Together, they help people understand software, make decisions about how work runs, and plan the resources it needs.</p>
            <div className={styles.archGrid}>
              {philosophyItems.map((item) => (
                <Link key={item.product} href={item.href} className={styles.archItem} data-reveal="">
                  <h3>{item.heading}</h3>
                  <p>{item.sub}</p>
                  <p className={styles.archProduct}>{item.product}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className={styles.section}>
          <div className={styles.wrap}>
            <p className={styles.kicker}>How It Works</p>
            <h2 className={styles.heading}>How Cell handles a run.</h2>
            <p className={styles.lead}>Cell gives each WebAssembly program a set of access and resource limits, then can leave an optional report for later review.</p>
            <svg id="pipelineDiagram" className={styles.diagram} viewBox="0 0 1000 150" aria-hidden="true" />
            <div className={styles.pipelineSteps}>
              {[
                { n: "01", t: "Choose access", d: "Decide what the program needs to reach." },
                { n: "02", t: "Set limits", d: "Choose how much resource the run can use." },
                { n: "03", t: "Run", d: "Cell runs the WebAssembly program within those limits." },
                { n: "04", t: "Keep a record", d: "Create an optional report that can be checked later." },
              ].map((s) => (
                <div key={s.n} className={styles.pipelineStep} data-reveal="">
                  <p className={styles.pipelineStepNum}>{s.n}</p>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                </div>
              ))}
            </div>
            <p className={styles.marginNote} style={{ marginTop: 26 }}>Cell 1.1.0 is available on PyPI. The product page links to the current release.</p>
          </div>
        </section>

        <section id="why" className={styles.section}>
          <div className={styles.wrap}>
            <p className={styles.kicker}>Why Now</p>
            <h2 className={styles.heading}>The Next Generation of Computing Needs More Than Performance.</h2>
            <div className={styles.grid3}>
              {whyColumns.map((col) => (
                <div key={col.heading} className={styles.whyItem} data-reveal="">
                  <h3 className={styles.subheading}>{col.heading}</h3>
                  <p>{col.copy}</p>
                  <p style={{ marginTop: 12 }}>
                    <a className={styles.sourceLink} href={col.href} target="_blank" rel="noopener noreferrer">Source: {col.source}</a>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="markets" className={styles.section}>
          <div className={styles.wrap}>
            <p className={styles.kicker}>Markets</p>
            <h2 className={styles.heading}>Designed for Environments Where Trust Matters.</h2>
            <div className={styles.grid4}>
              {marketItems.map((item) => (
                <div key={item.heading} className={styles.marketItem} data-reveal="">
                  <h3 className={styles.subheading}>{item.heading}</h3>
                  <p>{item.copy}</p>
                </div>
              ))}
            </div>
            <p className={styles.marginNote} style={{ marginTop: 28 }}>Possible areas of application. No customer references are claimed.</p>
          </div>
        </section>

        <section id="contact" className={`${styles.section} ${styles.contact}`}>
          <div className={styles.wrap}>
            <div className={styles.contactHero}>
              <div className={styles.contactIntro}>
                <p className={styles.kicker}>Ephemora</p>
                <h2 className={styles.heading}>Build Trust Into the Execution Layer.</h2>
                <p className={styles.lead}>Explore how Ephemora’s technologies can support controlled software execution and signed, checkable evidence for quantum workloads.</p>
                <p className={styles.contactNote}>Talk with us about a product, a technical partnership, an evaluation, a pilot, or a strategic opportunity.</p>
              </div>
              {/* The main drawing, re-featured prominently as the closing piece. */}
              <svg className={styles.contactFigure} viewBox="0 0 600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                <use href="#qc" />
              </svg>
            </div>
            <ContactRouter />
            <footer className={styles.footer}>
              <div className={styles.footerGrid}>
                <div className={styles.footerBrand}>
                  <span className={styles.footerWordmark}>EPHEM<span className={styles.wordmarkMark}>Ø</span>RA</span>
                  <small className={styles.footerStatement}>Trust Begins at Execution.</small>
                  <small className={styles.footerFiled}>Filed 2026 · Every claim on this page points to a record you can check.</small>
                </div>
                <nav className={styles.footerNav} aria-label="Footer">
                  <a href="#products">Products</a>
                  <a href="#philosophy">Platform</a>
                  <a href="#how">How It Works</a>
                  <a href="#why">Why Now</a>
                  <a href="#markets">Markets</a>
                </nav>
                <div className={styles.footerCol}>
                  <a href="mailto:ephem0ra@proton.me">ephem0ra@proton.me</a>
                  <a href="https://github.com/MichaelS1011" target="_blank" rel="noopener noreferrer">GitHub</a>
                </div>
                <div className={styles.footerCol}>
                  <Link href="/playground">Playground</Link>
                  <Link href="/licenses">Licenses</Link>
                  <Link href="/privacy">Privacy</Link>
                </div>
              </div>
              <small className={styles.footerColophon}>© 2026 Ephemora · In formation</small>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
