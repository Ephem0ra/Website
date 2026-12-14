import { Fragment } from "react";
import Link from "next/link";
import styles from "./enterprise-flow.module.css";

/* Enterprise-only sections on /world/enterprise, rendered by
   ProductPageExperience between the scroll story and the current-stage
   section. Two jobs, both conceptual on purpose:

   1. The engagement's architecture as one chain — Customer Workload →
      Defined Access → Execution Boundary → Run Record → Review — five nodes,
      one short sentence each. It states how the pieces fit; it claims no
      product screenshot.
   2. The compact, truthful difference to Cell, the self-serve tool. Every
      line stays inside the approved product truth (src/lib/products.ts,
      ids "cell" and "enterprise"): no benchmark, audit or security
      guarantee is claimed for either side. */

const flowNodes = [
  {
    step: "01",
    title: "Customer Workload",
    copy: "One concrete task your team already runs is where the engagement starts.",
  },
  {
    step: "02",
    title: "Defined Access",
    copy: "What the work may reach is agreed and written down before a run.",
  },
  {
    step: "03",
    title: "Execution Boundary",
    copy: "The workload runs guarded, inside those explicit limits.",
  },
  {
    step: "04",
    title: "Run Record",
    copy: "Each run leaves a signed, checkable evidence record.",
  },
  {
    step: "05",
    title: "Review",
    copy: "Your team reads the record and weighs what the run showed.",
  },
];

const comparison = [
  {
    tag: "Self-serve · PyPI",
    name: "Cell",
    role: "the self-serve tool",
    points: [
      "Installable package: python -m pip install ephemora-cell",
      "Fixed limits on access and resources for every run, with an optional signed run report",
      "BUSL-1.1, source-available: the PyPI source is there to review; this is not open source",
    ],
  },
  {
    tag: "Private · by arrangement",
    name: "Enterprise",
    role: "the scoped engagement",
    points: [
      "Private product, evaluation by arrangement; no public package",
      "Policy-to-proof pipeline for untrusted work",
      "Guarded execution with explicit limits",
      "Signed, checkable evidence records",
      "Integration shaped around your workload",
    ],
  },
];

function FlowArrow() {
  return (
    <span aria-hidden="true" className={styles.flowArrow}>
      {/* Hand-led line with a slight bow — pencil, not CAD. Pure inline SVG:
          no external request, no script. */}
      <svg viewBox="0 0 44 12" focusable="false">
        <path d="M1 6.6 C 12 4.6, 30 7.4, 41 6.1 M41 6.1 l-6.6 -4.1 M41 6.1 l-6.4 4.3" />
      </svg>
    </span>
  );
}

export default function EnterpriseFlow() {
  return (
    <>
      <section className={styles.flowSection} aria-labelledby="enterprise-flow-heading">
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>How the pieces fit</p>
          <h2 id="enterprise-flow-heading" className={styles.sectionTitle}>From workload to review, in one line.</h2>
          <p className={styles.sectionLead}>
            A conceptual reading of the engagement, not a product screenshot: untrusted work passes from an
            agreed policy to a record your team can check.
          </p>
        </div>
        <figure className={styles.flowFigure}>
          <div className={styles.flowChain}>
            {flowNodes.map((node, index) => (
              <Fragment key={node.step}>
                <article className={styles.flowNode}>
                  <span className={styles.nodeStep}>{node.step}</span>
                  <h3 className={styles.nodeTitle}>{node.title}</h3>
                  <p className={styles.nodeCopy}>{node.copy}</p>
                </article>
                {index < flowNodes.length - 1 && <FlowArrow />}
              </Fragment>
            ))}
          </div>
          <figcaption className={styles.flowCaption}>Conceptual diagram of the engagement’s shape — not a product screenshot.</figcaption>
        </figure>
      </section>

      <section className={styles.compareSection} aria-labelledby="enterprise-beyond-heading">
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>Beyond the self-serve tool</p>
          <h2 id="enterprise-beyond-heading" className={styles.sectionTitle}>What the engagement adds over Cell.</h2>
          <p className={styles.sectionLead}>
            Cell is the tool teams install themselves. Enterprise is the scoped engagement built around one
            workload. The compact difference:
          </p>
        </div>
        <div className={styles.compareGrid}>
          {comparison.map((card) => (
            <article key={card.name} className={styles.compareCard} data-card={card.name.toLowerCase()}>
              <p className={styles.cardTag}>{card.tag}</p>
              <h3 className={styles.cardName}>
                {card.name} <span className={styles.cardRole}>— {card.role}</span>
              </h3>
              <ul className={styles.cardPoints}>
                {card.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p className={styles.compareNote}>
          A statement of what each offering is — not a benchmark, audit or security guarantee. Cell is
          described on <Link href="/world/cell">its own page</Link>.
        </p>
      </section>
    </>
  );
}
