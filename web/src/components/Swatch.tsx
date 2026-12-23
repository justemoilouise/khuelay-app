import type { CSSProperties } from "react";
import styles from "./Swatch.module.css";

export default function Swatch({ hex }: { hex: string }) {
  return <span className={styles.swatch} style={{ "--swatch": hex } as CSSProperties} aria-hidden="true" />;
}
