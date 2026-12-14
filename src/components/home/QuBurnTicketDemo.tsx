import styles from "./qu-burn-ticket-demo.module.css";

/* Illustratives Demo-Ticket für /world/quburn — zwischen der Scroll-Story und
   der Current-Stage-Sektion. Der Inhalt ist bewusst auf die vier Felder aus
   dem Feedback beschränkt; nichts hier verspricht mehr als die featureList in
   src/lib/products.ts (kein Backend-Name, kein "verified on"-Feld, keine
   Signatur-/Hash-Dekoration, die als echte Daten lesbar wäre).
   Rein statisch: keine Interaktion, keine externen Requests, kein Script. */

const fields = [
  { key: "JOB ID", value: "QB-2026-0042" },
  { key: "Approval", value: "Accepted" },
  { key: "Job status", value: "Recorded" },
  { key: "Result", value: "Attached" },
] as const;

export default function QuBurnTicketDemo() {
  return (
    <section className={styles.section} aria-label="Illustrative example of a QuBurn job record">
      <div className={styles.ticket}>
        <h2 className={styles.title}>QUANTUM JOB RECORD</h2>
        <p className={styles.stamp}>Illustrative example</p>
        <div className={styles.perforation} aria-hidden="true" />
        <dl className={styles.fields}>
          {fields.map((field) => (
            <div className={styles.row} key={field.key}>
              <dt className={styles.key}>{field.key}</dt>
              <dd className={styles.value}>{field.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className={styles.disclaimer}>
        Illustrative concept of an example record — not an actual QuBurn system record.
      </p>
    </section>
  );
}
