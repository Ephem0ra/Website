import Image from "next/image";
import Link from "next/link";
import { productById, products, type ProductId } from "@/lib/products";
import { publicAssetPath } from "@/lib/site";
import SkylineShowcase from "@/components/home/SkylineShowcase";
import ProductScrollStory from "@/components/home/ProductScrollStory";
import ProductSketch from "@/components/home/ProductSketch";
import PortalLink from "@/components/home/PortalLink";
import RegionStrip from "@/components/home/RegionStrip";
import styles from "@/components/home/product-pages.module.css";

type PublicProductId = "skyline" | "cell" | "quburn" | "enterprise" | "compute";
type Intent = "design" | "technology" | "evaluation" | "pilot" | "strategic" | "community";

const stories: Record<PublicProductId, {
  eyebrow: string;
  headline: string;
  intro: string;
  sectionTitle: string;
  sectionLead: string;
  sections: Array<{ title: string; copy: string }>;
  nextTitle: string;
  nextCopy: string;
  evidenceNote?: string;
  intent: Intent;
  primary: { label: string; href: string; external?: boolean };
  secondary?: { label: string; href: string; external?: boolean };
}> = {
  skyline: {
    eyebrow: "Explore · Learn · Build",
    headline: "See your codebase as a city.",
    intro: "Skyline turns a project folder into a 3D city you can explore. Select a marked file to see where a rule matched and read its suggested fix. Forge is a separate workspace for building and testing small apps.",
    sectionTitle: "A clearer way into a project",
    sectionLead: "Follow one route through a project: from its folder structure to a marked line of code, then to learning or building.",
    sections: [
      { title: "Start with a project", copy: "Open a codebase and Skyline gives it a city shape. Folders become districts and files become buildings, so a large project has a place you can look around in instead of another list to read." },
      { title: "Find your way around", copy: "Move from one part of the project to another to see where files sit. The city is a map for exploration; it helps you get oriented while the actual code remains the source to inspect." },
      { title: "Review a file", copy: "When a rule marks something, open the building to see the file, line, rule and suggested fix. The match is a place to investigate. It does not establish that a vulnerability can be exploited." },
      { title: "Learn by exploring", copy: "Guided classroom exercises give learners a concrete project to inspect and discuss. Instructors can use the city as a shared visual reference while students connect an idea to the files it relates to." },
      { title: "Build in Forge", copy: "Forge is a separate workspace for assembling, testing and exporting a small React app. It serves a different task from exploring a codebase: making a small idea into a working example you can take with you." },
    ],
    nextTitle: "Released and open source.",
    nextCopy: "Skyline 0.4.13 is available under Apache 2.0. The 3D city is designed for desktop browsers.",
    intent: "community",
    primary: { label: "Explore the example", href: "#showcase" },
    secondary: { label: "View Skyline on GitHub", href: "https://github.com/MichaelS1011/Ephemora-Skyline", external: true },
  },
  cell: {
    eyebrow: "Controlled software execution",
    headline: "Run WebAssembly with clear limits.",
    intro: "Cell runs small programs packaged with WebAssembly, a format that helps software work across systems. You set what a program can access, how long it can run, and how many resources it can use. Save an optional record for review.",
    sectionTitle: "Choose the limits for each run",
    sectionLead: "A run begins with choices. Decide what the program needs, set the limits, then choose what the team should keep.",
    sections: [
      { title: "Start with a packaged program", copy: "Cell runs small programs packaged with WebAssembly, a format designed to help software run across different systems. Start with a clear program to run and decide what it needs before it starts." },
      { title: "Choose its access", copy: "Decide what the program needs to reach before it runs. Setting access up front makes the boundary part of the task, rather than a question left until someone investigates what the program touched." },
      { title: "Set run limits", copy: "Choose how long the run may last and how many resources it may use. A limit gives the task a defined boundary for that run; it does not replace an independent security evaluation." },
      { title: "Run within those choices", copy: "Cell starts the program with the access, time and resource settings you chose. That makes the run easier to discuss in terms of intended scope, without calling the setup a security certification." },
      { title: "Keep a run record", copy: "Keep an optional run record for a teammate to review later. It can help people look back at the run, but it is not an independent security assessment. Cell is available on PyPI; its independent security evaluation is still pending." },
    ],
    nextTitle: "Available on PyPI.",
    nextCopy: "Cell 1.1.0 is available on PyPI. An independent security evaluation is still pending.",
    intent: "evaluation",
    primary: { label: "View Cell on PyPI", href: "https://pypi.org/project/ephemora-cell/", external: true },
    secondary: { label: "Request a technical evaluation", href: "/?product=cell&intent=evaluation#contact" },
  },
  quburn: {
    eyebrow: "Quantum job handoff",
    headline: "Approve a quantum job before it runs.",
    intro: "QuBurn links a quantum job to an approval ticket, the run accepted under that ticket, and the result returned. It is a private prototype for teams exploring how to handle delegated quantum jobs.",
    sectionTitle: "From approval to outcome",
    sectionLead: "An approval ticket ties one handoff to the accepted run and returned result. The drawing shows what the record connects and what it cannot prove.",
    sections: [
      { title: "Define the handoff", copy: "Choose the quantum job, set its limits, and decide when the approval should expire. That gives the person accepting it a specific request instead of a broad, reusable authorization." },
      { title: "Approve the handoff", copy: "The approval creates a ticket tied to that job. QuBurn's prototype uses the ticket to connect the authorization with the handoff that follows." },
      { title: "Accept the ticket once", copy: "Once a ticket is used, the same QuBurn database will not accept it again. The replay guard is limited to that database; this page does not claim global or cross-system protection." },
      { title: "Return the result", copy: "QuBurn keeps the returned result beside the accepted job record. People can look at the request and outcome together without losing the relationship between them." },
      { title: "What the record shows", copy: "The record reflects what QuBurn captured itself. It does not independently confirm which quantum processor executed the job, and the product remains a private prototype." },
    ],
    nextTitle: "A private prototype.",
    nextCopy: "QuBurn is not publicly available or ready for production use. The groundwork for an external pilot and an independent security and release review are still open.",
    evidenceNote: "Its result records come from QuBurn itself. They do not independently confirm which quantum processor ran a job.",
    intent: "pilot",
    primary: { label: "Discuss a potential quantum pilot", href: "/?product=quburn&intent=pilot#contact" },
  },
  enterprise: {
    eyebrow: "Private product · evaluation by arrangement",
    headline: "Explore a controlled code run for your workload.",
    intro: "Enterprise is a private offer for organizations evaluating how untrusted code can run with defined access and resource limits. A non-production evaluation is discussed individually; there is no public package or benchmark.",
    sectionTitle: "How an evaluation takes shape",
    sectionLead: "The first step is a conversation about a real workload. Together, we can map the current setup, define an evaluation and decide what it should answer.",
    sections: [
      { title: "Start with one workload", copy: "Bring a concrete task your team wants to evaluate. We can first clarify what the code does, what access it needs and which constraints would matter in a controlled run." },
      { title: "Map today's setup", copy: "Walk through where the task runs now and what it depends on. That conversation identifies integration questions to answer before anyone proposes a scope." },
      { title: "Agree an evaluation", copy: "If there is a useful next step, define what will be examined in a non-production setting, which questions matter and how the team will review the result. Any evaluation is planned by arrangement." },
      { title: "Review what it answers", copy: "A focused evaluation should help both sides decide whether the approach fits the workload and what remains unresolved. It is not a benchmark, production-readiness statement or promise of a particular outcome." },
    ],
    nextTitle: "Evaluation by arrangement.",
    nextCopy: "There is no public package or benchmark. Productive use requires a separate commercial license, and pilot terms are still being prepared.",
    intent: "evaluation",
    primary: { label: "Discuss an Enterprise evaluation", href: "/?product=enterprise&intent=evaluation#contact" },
  },
  compute: {
    eyebrow: "In development · Design partners wanted",
    headline: "Describe the work, not the machine.",
    intro: "Compute is being developed around a simple idea: describe a job and what it needs, then plan how it should run. We are looking for design partners with concrete workloads to help shape those early decisions.",
    sectionTitle: "What we want to make easier",
    sectionLead: "This product is still being shaped. The story is the design work itself: describe a job, compare constraints, then decide what a useful plan should show.",
    sections: [
      { title: "Bring a real job", copy: "A design conversation starts with one workload your team understands. It can be a new task or an example of a job you already run, explained at a level appropriate for an early product discussion." },
      { title: "Name the constraints", copy: "List what might shape a plan: time, resources, cost, or other requirements that matter for this work. The aim is to learn which inputs are useful, not to promise a lower bill." },
      { title: "Compare the trade-offs", copy: "Together we can decide which constraints should be considered first and what a useful planning result would help a team decide. The first model is still being shaped." },
      { title: "Choose what to see", copy: "Talk through which details matter after a job is planned or run, such as what was asked for and what result came back. That helps shape future visibility without implying an existing tracking feature." },
      { title: "Shape the first useful model", copy: "Design partners bring practical examples and feedback while product fit and the first workloads are still being defined. Compute is not available for productive remote use today." },
    ],
    nextTitle: "Still in development.",
    nextCopy: "Productive remote use is not available. The first useful workloads and product fit are still being defined with design partners.",
    intent: "design",
    primary: { label: "Become a Compute design partner", href: "/?product=compute&intent=design#contact" },
  },
};

const buildOptions: Array<{ label: string; copy: string; intent: Intent }> = [
  { label: "Become a Design Partner", copy: "Help shape an early product around real work.", intent: "design" },
  { label: "Explore a Technology Partnership", copy: "Discuss how our products could fit with your work.", intent: "technology" },
  { label: "Request a Technical Evaluation", copy: "Talk through a specific product and requirement.", intent: "evaluation" },
  { label: "Discuss a Pilot Project", copy: "Scope a focused first project together.", intent: "pilot" },
  { label: "Investment & Strategic Opportunities", copy: "Discuss the company and longer-term opportunities.", intent: "strategic" },
];

function contactHref(product: PublicProductId, intent: Intent) {
  return `/?product=${product}&intent=${intent}#contact`;
}

/* Rückportal (Teil II, P3-14): jede Region liegt auf der Startseiten-Karte in
   einer Bahn — der Knick, an dem diese Bahn öffnet, gehört zu dieser Sektion
   (foldMap: Knick k = section.top − 0.58·innerHeight). „Back to the map"
   landet genau dort. */
const foldSection: Record<PublicProductId, string> = {
  skyline: "products",
  cell: "products",
  quburn: "why",
  enterprise: "markets",
  compute: "markets",
};

export function ProductPageExperience({ id }: { id: PublicProductId }) {
  const product = productById[id];
  const story = stories[id];
  const index = products.findIndex((item) => item.id === id) + 1;

  return (
    <div className={`${styles.page} ${styles[id]}`}>
      <a className={styles.skipLink} href="#product-main">Skip to content</a>
      <header className={styles.header}>
        <Link href="/" className={styles.wordmark} aria-label="EPHEMØRA home">EPHEM<span>Ø</span>RA</Link>
        <nav className={styles.navigation} aria-label="Product navigation">
          <PortalLink href={`/#${foldSection[id]}`} world="Ephemora" className={styles.navBack} aria-label="Back to the map">
            <span aria-hidden="true" className={styles.navBackShort}>←</span>
            <span aria-hidden="true" className={styles.navBackFull}>Back to the map</span>
          </PortalLink>
          <PortalLink href="/#philosophy" world="Ephemora">What connects them</PortalLink>
          <Link className={styles.navCta} href={`/?product=${id}&intent=${story.intent}#contact`}>Build with EPHEMØRA <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>

      <main id="product-main">
        <RegionStrip id={id} />
        <section className={styles.hero} aria-labelledby="product-title">
          <div className={styles.heroMeta}>
            <span>{String(index).padStart(2, "0")} / 05</span>
            <span>{story.eyebrow}</span>
          </div>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className={styles.status}><i aria-hidden="true" />{product.status}</p>
              <p className={styles.productName}>{product.name}</p>
              <h1 id="product-title">{story.headline}</h1>
              <p className={styles.lead}>{story.intro}</p>
              <div className={styles.heroActions}>
                <a className={styles.primaryButton} href={story.primary.href} target={story.primary.external ? "_blank" : undefined} rel={story.primary.external ? "noopener noreferrer" : undefined}>
                  {story.primary.label}<span aria-hidden="true">↗</span>
                </a>
                {story.secondary && <a className={styles.secondaryButton} href={story.secondary.href} target={story.secondary.external ? "_blank" : undefined} rel={story.secondary.external ? "noopener noreferrer" : undefined}>{story.secondary.label}</a>}
              </div>
            </div>
            <figure className={styles.heroPlate}>
              <div className={styles.plateFrame}>
                <ProductSketch id={id} label={`Pencil drawing of how ${product.name} works`} />
              </div>
              <figcaption className={styles.plateCaption}>Pencil drawing — not a product screenshot</figcaption>
            </figure>
          </div>
          <a className={styles.scrollCue} href="#overview">{product.scrollCue}</a>
        </section>

        <ProductScrollStory id={id} title={story.sectionTitle} lead={story.sectionLead} beats={story.sections} />

        {id === "skyline" && (
          <section id="showcase" className={styles.showcaseSection} aria-labelledby="showcase-heading">
            <div className={styles.sectionIntro}>
              <p className={styles.sectionIndex}>A project you can walk through</p>
              <h2 id="showcase-heading">See the city and Forge in context.</h2>
              <p>Switch between a sample Skyline city and Forge to see how exploring and building are different parts of the product.</p>
            </div>
            <SkylineShowcase />
            <a className={styles.textLink} href="https://github.com/MichaelS1011/Ephemora-Skyline" target="_blank" rel="noopener noreferrer">Explore the open-source project <span aria-hidden="true">↗</span></a>
          </section>
        )}

        <section className={styles.statusSection} aria-labelledby="status-heading">
          <div className={styles.statusLabel}>
            <p className={styles.sectionIndex}>CURRENT STAGE</p>
            <h2 id="status-heading">{story.nextTitle}</h2>
            <p>{story.nextCopy}</p>
            {story.evidenceNote && <p className={styles.evidenceNote}>{story.evidenceNote}</p>}
          </div>
        {id === "skyline" ? (
          <div className={styles.statusCard}>
            <Image src={publicAssetPath("product/skyline/code-city.png")} width={1280} height={720} sizes="(max-width: 760px) 100vw, 40vw" unoptimized alt="A view of Skyline’s sample city project." />
            <div className={styles.statusCardCopy}>
              <strong>{product.name}</strong>
              <p>{product.tagline}</p>
              <a className={styles.textLink} href="https://github.com/MichaelS1011/Ephemora-Skyline/releases/latest" target="_blank" rel="noopener noreferrer">View the latest release <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        ) : (
          <div className={styles.statusRecord}>
            <strong>{product.name}</strong>
            <p>{product.tagline}</p>
            <dl className={styles.recordField}>
              <dt>License</dt>
              <dd>{product.license}</dd>
            </dl>
          </div>
        )}
        </section>

        <section id="build" className={styles.buildSection} aria-labelledby="build-heading">
          <div className={styles.buildIntro}>
            <p className={styles.sectionIndex}>WORK WITH US</p>
            <h2 id="build-heading">Build with EPHEMØRA.</h2>
            <p>Pick the kind of conversation that fits. We’ll include {product.name} in the inquiry so you don’t have to start from scratch.</p>
          </div>
          <div className={styles.buildGrid}>
            {buildOptions.map((option, optionIndex) => (
              <Link className={styles.buildOption} href={contactHref(id, option.intent)} key={option.intent}>
                <span>{String(optionIndex + 1).padStart(2, "0")}</span>
                <strong>{option.label}</strong>
                <p>{option.copy}</p>
                <i aria-hidden="true">↗</i>
              </Link>
            ))}
            <a className={styles.buildOption} href="https://github.com/MichaelS1011/Ephemora-Skyline" target="_blank" rel="noopener noreferrer">
              <span>06</span>
              <strong>Join the Community</strong>
              <p>Meet the open-source project through Skyline on GitHub.</p>
              <i aria-hidden="true">↗</i>
            </a>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link href="/" className={styles.wordmark}>EPHEM<span>Ø</span>RA</Link>
        <span>Company in formation · {product.name}</span>
        <nav aria-label="Legal links"><Link href="/licenses">Licenses</Link><Link href="/privacy">Privacy</Link><Link href="/">All products</Link></nav>
      </footer>
    </div>
  );
}

export function isPublicProductId(id: ProductId): id is PublicProductId {
  return id === "skyline" || id === "cell" || id === "quburn" || id === "enterprise" || id === "compute";
}
