import styles from "@/components/home/cell-proof.module.css";

/* Produktnachweis-Sektion der Cell-Seite: drei Beispiele (Befehl, Report,
   Grenzen) als reine statische Markierung. Kein Client-JS, keine externen
   Requests, keine Skripte. Farb- und Schriftvariablen kaskadieren aus
   `.page` in product-pages.module.css — dieses Modul definiert nur Klassen.
   Befehl, JSON und Flags unten sind ECHTE Ausgaben von ephemora-cell 1.1.0,
   erfasst am 2026-12-14 (venv, macOS): pip install, ein Run eines minimalen
   WASI-Beispielmoduls (hello.wasm, für diese Seite geschrieben) mit --json.
   Der Report ist wortgetreu, inklusive der preopens-Pfade der Erfassung.
   Das hello-Modul ist als Beispielmodul in der Caption ausgewiesen; alles
   andere ist unveränderte Tool-Ausgabe. */

const capturedOn = "2026-12-14";

const terminalExample = `$ python -m pip install ephemora-cell
Successfully installed ephemora-cell-1.1.0

$ ephemora-cell run hello.wasm --memory-mb 64 --timeout 5 --allow-dirs ./data
hello from an untrusted guest`;

const reportExample = `{
  "status": "success",
  "exit_code": 0,
  "elapsed_ms": 3.34,
  "fuel_consumed": 16397,
  "fuel_budget": 1000000,
  "fuel_utilization": 0.0164,
  "memory_mb": 0.0,
  "stdout_bytes": 30,
  "stderr_bytes": 0,
  "warnings": [],
  "security_baseline": {
    "wasmtime_version": "47.0.1",
    "memory_limit_bytes": 67108864,
    "fuel": 1000000,
    "threads_enabled": false,
    "memory64": false,
    "multi_memory": false,
    "function_references_enabled": false,
    "exceptions_enabled": false,
    "gc_enabled": false,
    "tail_calls_enabled": false,
    "stack_switching_enabled": false,
    "max_wasm_bytes": 33554432,
    "allow_fsync": false,
    "preopens": [
      "/private/tmp/cellrun/data",
      "/sandbox"
    ],
    "gc_heap_mb": null,
    "disk_quota_bytes": 268435456,
    "io_budget_bytes": 67108864,
    "io_cpu_seconds": 2.0,
    "max_wasm_bytes_unlimited": false
  },
  "stdin_capped": false
}`;

const limitChoices: Array<[string, string]> = [
  ["Memory", "--memory-mb 64 → 64 MiB"],
  ["Timeout", "--timeout 5 → 5 s"],
  ["Fuel", "1,000,000 (profile default)"],
  ["Filesystem", "--allow-dirs ./data → one preopen"],
  ["Network", "not granted in this run"],
];

export default function CellProof() {
  return (
    <section id="proof-example" className={styles.section} aria-labelledby="cell-proof-heading">
      <div className={styles.intro}>
        <p className={styles.kicker}>Product evidence</p>
        <h2 id="cell-proof-heading">What one run looks like.</h2>
        <p className={styles.lead}>
          Three records of a single run, captured with the released package: the command that
          starts it, the report it leaves behind, and the limits it ran under. The guest is a
          minimal example module written for this page; everything else is unedited output.
        </p>
      </div>

      {/* 01 · The command: install, one run with set limits, compact output. */}
      <figure className={styles.plate}>
        <div className={styles.plateHead}>
          <span className={styles.plateTag}>01 · The command</span>
          <span className={styles.badge}>Real output</span>
        </div>
        <pre className={styles.pre}><code className={styles.code}>{terminalExample}</code></pre>
        <figcaption className={styles.caption}>
          Captured {capturedOn} with Cell 1.1.0. hello.wasm is a minimal WASI example module written
          for this page; the commands and their output are unedited.
        </figcaption>
      </figure>

      {/* 02 · The report + 03 · The limits: side by side on wide screens,
          in reading order 01 → 02 → 03 in the DOM. */}
      <div className={styles.pair}>
        <figure className={styles.plate}>
          <div className={styles.plateHead}>
            <span className={styles.plateTag}>02 · The report</span>
            <span className={styles.badge}>Real output</span>
          </div>
          <pre className={styles.pre}><code className={styles.code}>{reportExample}</code></pre>
          <figcaption className={styles.caption}>
            The `--json` document as Cell 1.1.0 printed it, captured {capturedOn}. The signed report
            is optional; this default document records the run without one.
          </figcaption>
        </figure>

        <figure className={styles.plate}>
          <div className={styles.plateHead}>
            <span className={styles.plateTag}>03 · The limits</span>
            <span className={styles.badge}>Real flags</span>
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
            The exact limits set for the run above; the report attests what the run actually got.
          </figcaption>
        </figure>
      </div>

      <p className={styles.boundary}>
        These records show one real run, not its guarantees. The signature on an optionally signed
        report verifies under the supplied key; the default document above carries none. Neither
        establishes containment, performance or independent review.
      </p>
    </section>
  );
}
