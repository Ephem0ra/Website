import styles from "@/components/home/cell-proof.module.css";

/* Produktnachweis-Sektion der Cell-Seite: drei Beispiele (Befehl, Report,
   Grenzen) als reine statische Markierung. Kein Client-JS, keine externen
   Requests, keine Skripte. Farb- und Schriftvariablen kaskadieren aus
   `.page` in product-pages.module.css — dieses Modul definiert nur Klassen.
   Jedes Beispiel ist als „Illustrative example“ gelabelt: die Feld- und
   Flag-Namen sind nicht aus einem verifizierten README übernommen (siehe
   Bericht), dürfen also nicht als echte Ausgabe erscheinen. */

const terminalExample = `$ python -m pip install ephemora-cell
Successfully installed ephemora-cell-1.1.0

$ ephemera-cell run summarize.wasm \\
    --allow-read ./data \\
    --memory 64 \\
    --timeout 5 \\
    --report report.json

run completed · exit 0 · report: report.json`;

const reportExample = `{
  "run_id": "6f2a1c94-7b3e-4d08-a1c3-9e5f2b8d4a71",
  "limits": {
    "memory_mib": 64,
    "timeout_s": 5,
    "filesystem_read": "./data",
    "network": "none"
  },
  "result": {
    "status": "completed",
    "exit": 0
  },
  "signature": {
    "algorithm": "ed25519",
    "value": "5b1f2c8a0e9d74f1…"
  }
}`;

const limitChoices: Array<[string, string]> = [
  ["Filesystem read", "./data"],
  ["Filesystem write", "none"],
  ["Network", "none"],
  ["Memory", "64 MiB"],
  ["Timeout", "5 s"],
];

export default function CellProof() {
  return (
    <section id="proof-example" className={styles.section} aria-labelledby="cell-proof-heading">
      <div className={styles.intro}>
        <p className={styles.kicker}>Product evidence</p>
        <h2 id="cell-proof-heading">What one run looks like.</h2>
        <p className={styles.lead}>
          Three illustrative records of a single run: the command that starts it, the report it can
          leave behind, and the limits a caller chooses before it starts. Each one is an example —
          nothing below is a captured output from the released package.
        </p>
      </div>

      {/* 01 · The command: install, one run with set limits, compact output. */}
      <figure className={styles.plate}>
        <div className={styles.plateHead}>
          <span className={styles.plateTag}>01 · The command</span>
          <span className={styles.badge}>Illustrative example</span>
        </div>
        <pre className={styles.pre}><code className={styles.code}>{terminalExample}</code></pre>
        <figcaption className={styles.caption}>
          Illustrative example — the released package may use different commands, flags and field names.
        </figcaption>
      </figure>

      {/* 02 · The report + 03 · The limits: side by side on wide screens,
          in reading order 01 → 02 → 03 in the DOM. */}
      <div className={styles.pair}>
        <figure className={styles.plate}>
          <div className={styles.plateHead}>
            <span className={styles.plateTag}>02 · The report</span>
            <span className={styles.badge}>Illustrative example</span>
          </div>
          <pre className={styles.pre}><code className={styles.code}>{reportExample}</code></pre>
          <figcaption className={styles.caption}>
            Illustrative example — the released package may use different field names. The signed
            report is optional; a run also completes without one.
          </figcaption>
        </figure>

        <figure className={styles.plate}>
          <div className={styles.plateHead}>
            <span className={styles.plateTag}>03 · The limits</span>
            <span className={styles.badge}>Illustrative example</span>
          </div>
          <dl className={styles.limits}>
            {limitChoices.map(([key, value]) => (
              <div className={styles.limitRow} key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <figcaption className={styles.caption}>
            Illustrative example — what a caller chooses before the run: one example set of access
            and resource limits.
          </figcaption>
        </figure>
      </div>

      <p className={styles.boundary}>
        These examples show the shape of a run, not its guarantees. The signature on a released
        report verifies under the supplied key; it does not establish containment, performance or
        independent review.
      </p>
    </section>
  );
}
