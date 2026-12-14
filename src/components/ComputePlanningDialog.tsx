import styles from "./ComputePlanningDialog.module.css";

/* A sketched planning dialog for the Compute product page — five fields the
   design-partner conversation could start from, each with an invented
   example of what a team might describe and what a plan might show back.
   Deliberately static: nothing here is interactive or implemented, and the
   wording below is draft material to test in conversations, not a feature.
   The stamp label on the section and on the sheet repeats the boundary. */

const fields: Array<{
  index: string;
  label: string;
  input: string;
  output: string;
}> = [
  {
    index: "01",
    label: "Job type",
    input: "Nightly embedding batch",
    output: "One recurring batch job — nothing a user is waiting on.",
  },
  {
    index: "02",
    label: "Compute requirements",
    input: "~8 vCPU, 32 GiB, GPU optional",
    output: "A CPU-only plan works; a GPU would shorten the run.",
  },
  {
    index: "03",
    label: "Time constraints",
    input: "Finished before 06:00 CET",
    output: "Comfortable margin against the overnight window.",
  },
  {
    index: "04",
    label: "Resource availability",
    input: "Two idle nodes most nights",
    output: "Most runs fit on idle capacity; the rest would queue.",
  },
  {
    index: "05",
    label: "Estimated trade-offs",
    input: "Spot capacity: cheaper, may interrupt",
    output: "Cheapest plan resumes the batch instead of restarting it.",
  },
];

export default function ComputePlanningDialog() {
  return (
    <section className={styles.section} aria-labelledby="compute-dialog-title">
      <div className={styles.intro}>
        <p className={styles.index}>Compute · planning dialog sketch</p>
        <p className={styles.stamp}>Concept prototype — this interaction does not exist yet</p>
        <h2 id="compute-dialog-title" className={styles.title}>Five fields, one conversation.</h2>
        <p className={styles.lead}>
          A pencil sketch of how a planning conversation could start: a team describes a job in
          five fields, and a plan answers with the trade-offs worth talking about. Every entry
          below is an invented example, written down only to test the wording.
        </p>
      </div>

      <div className={styles.sheet}>
        <div className={styles.sheetHeader}>
          <span>Compute · planning dialog</span>
          <span className={styles.stampSmall}>Concept prototype — this interaction does not exist yet</span>
        </div>
        <ol className={styles.fields}>
          {fields.map((field) => (
            <li key={field.label} className={styles.field}>
              <div className={styles.fieldHead}>
                <span className={styles.fieldIndex}>{field.index}</span>
                <h3 className={styles.fieldLabel}>{field.label}</h3>
                <span className={styles.exampleTag}>example</span>
              </div>
              <div className={styles.fieldBody}>
                <p className={styles.side}>
                  <span className={styles.sideLabel}>A team might describe</span>
                  <span className={styles.sideInput}>“{field.input}”</span>
                </p>
                <p className={`${styles.side} ${styles.sideAnswer}`}>
                  <span className={styles.sideLabel}>A plan might show</span>
                  <span className={styles.sideOutput}>{field.output}</span>
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className={styles.sheetFoot}>
          Draft sketch for the design-partner conversation. No field, input or answer shown here
          is implemented; Compute is not available for productive remote workloads yet.
        </p>
      </div>

      <p className={styles.marginNote} aria-hidden="true">
        invented example — the wording is the design work, not a built feature
      </p>
    </section>
  );
}
