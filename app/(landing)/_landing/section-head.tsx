import type { ReactNode } from "react";
import styles from "./landing.module.css";

export function SectionHead({ index, name, title, id, children }: { index: string; name: string; title: string; id: string; children: ReactNode }) {
  return <header className={`${styles.grid} ${styles.sectionHead}`}>
    <p className={styles.meta}><span>{index}</span><span>{name}</span></p>
    <h2 id={id}>{title}</h2>
    <p className={styles.sectionLead}>{children}</p>
  </header>;
}
