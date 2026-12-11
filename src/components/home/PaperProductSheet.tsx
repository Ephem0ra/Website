import Link from "next/link";
import {
  productCategory,
  productCategoryLabels,
  type Product,
  type ProductId,
} from "@/lib/products";
import styles from "@/app/home.module.css";

const productKinds: Partial<Record<ProductId, string>> = {
  cell: "Execution runtime",
  proofgate: "Testnet prototype",
  enterprise: "Private commercial product",
  quburn: "Local prototype",
};

function ProductArt({ product }: { product: Product }) {
  if (product.id === "cell") {
    return (
      <div className={styles.cellArt}>
        <span data-motion-id="art-cell-guest">guest</span>
        <i data-motion-id="art-cell-line" />
        <b data-motion-id="art-cell-label">boundary</b>
        <span data-motion-id="art-cell-host">host</span>
      </div>
    );
  }

  if (product.id === "proofgate") {
    return (
      <div className={styles.gateArt}>
        <span data-motion-id="art-gate-guest"><b>guest</b>holds no key</span>
        <i data-motion-id="art-gate-line"><em data-motion-id="art-gate-node" /></i>
        <span data-motion-id="art-gate-verifier"><b>verifier</b>checks evidence</span>
        <small data-motion-id="art-gate-note">escrow releases on instruction</small>
      </div>
    );
  }

  if (product.id === "enterprise") {
    return (
      <div className={styles.blueprintArt}>
        <span className={styles.blueprintStamp} data-motion-id="art-enterprise-stamp">by engagement</span>
        <div data-motion-id="art-enterprise-chain"><b>policy</b><i /><b>guard</b><i /><b>evidence</b></div>
        <small data-motion-id="art-enterprise-note">no public package / no run evidence</small>
      </div>
    );
  }

  return (
    <div className={styles.ticketArt} data-motion-id="art-quburn-ticket">
      <span data-motion-id="art-quburn-stub"><b>01 / 01</b>one accepted attempt</span>
      <i data-motion-id="art-quburn-perf" />
      <small data-motion-id="art-quburn-tear">local / simulated</small>
    </div>
  );
}

export function PaperProductSheet({ product, index }: { product: Product; index: number }) {
  const kind = productKinds[product.id] ?? "Project";

  return (
    <li className={styles.productItem} data-product={product.id} data-motion-id={`product-card-${product.id}`}>
      <article className={styles.productSheet}>
        <div className={styles.productSheetHead} data-motion-id={`product-head-${product.id}`}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          <span>{kind}</span>
        </div>
        <div className={styles.productArt} aria-hidden="true" data-motion-id={`product-art-${product.id}`}>
          <ProductArt product={product} />
        </div>
        <div className={styles.productSheetBody} data-motion-id={`product-body-${product.id}`}>
          <h3>{product.name}</h3>
          <p>{product.tagline}</p>
        </div>
        <dl className={styles.productMeta} data-motion-id={`product-meta-${product.id}`}>
          <div><dt>Status</dt><dd>{product.status}</dd></div>
          <div><dt>Access</dt><dd>{productCategoryLabels[productCategory(product)]}</dd></div>
        </dl>
        {product.id === "cell" && (
          <Link href="/world/cell#proof" className={styles.evidenceLink}>
            Verified evidence <span aria-hidden="true">↗</span>
          </Link>
        )}
        <Link
          href={`/world/${product.id}`}
          className={styles.productStretch}
          aria-label={`Open ${product.name} — ${kind}`}
        />
        <span className={styles.productArrow} aria-hidden="true">↗</span>
      </article>
    </li>
  );
}
