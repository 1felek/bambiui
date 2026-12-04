import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "../studio/icons";
import { ColorDemo } from "./_landing/demos";
import { SectionHead } from "./_landing/section-head";
import { RoadmapBoard } from "./_landing/roadmap-board";
import { landingFont } from "./_landing/fonts";
import styles from "./_landing/landing.module.css";

export const metadata: Metadata = {
  title: "bambiui — headless styling studio",
  description: "Explore design foundations today. Native adapters for Base UI and Radix Primitives are planned and not yet available.",
};

const sections = [["color", "Color"], ["roadmap", "Roadmap"]] as const;

export default function LandingPage() {
  return <div className={`${styles.page} ${landingFont.variable}`}>
    <a className={styles.skip} href="#main">Skip to content</a>
    <header className={styles.header}>
      <div className={`${styles.wrap} ${styles.headerInner}`}>
        <Link href="/" className={styles.wordmark} aria-label="bambiui home"><BrandMark size={18} />bambiui</Link>
        <nav className={styles.nav} aria-label="Sections">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
          <a href="https://github.com/1felek/bambiui" rel="noreferrer" target="_blank">GitHub</a>
        </nav>
        <Link href="/colors" className={styles.button}>Open Studio</Link>
      </div>
    </header>
    <main id="main" tabIndex={-1}>
      <section className={`${styles.wrap} ${styles.grid} ${styles.hero}`} aria-labelledby="hero-title">
        <h1 id="hero-title">Design foundations for headless UI.</h1>
        <div className={styles.heroText}>
          <p>Explore color, spacing and typography in Studio. Native styling adapters for Base UI and Radix Primitives are planned and not yet available.</p>
          <div className={styles.heroActions}>
            <Link href="/colors" className={styles.button}>Open Studio</Link>
          </div>
        </div>
        <aside className={styles.heroNote} aria-labelledby="studio-status">
          <h2 id="studio-status">Studio in transition</h2>
          <p>The old component editor and page authoring tools are retired. If you have saved data in this browser, you can download a recovery copy.</p>
          <Link href="/pages">Recover saved browser data</Link>
        </aside>
      </section>
      <section id="color" className={styles.section} aria-labelledby="color-title">
        <div className={styles.wrap}>
          <SectionHead index="01" name="Color" title="One brand color, light and dark palettes." id="color-title">
            Try a brand color and compare the generated roles. Contrast ratios are for the text and fill shown in each swatch. Changes here aren’t saved.
          </SectionHead>
          <ColorDemo />
        </div>
      </section>
      <RoadmapBoard fontClassName={landingFont.variable} />
    </main>
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerInner}`}>
        <span className={styles.wordmark}><BrandMark size={16} />bambiui</span>
        <span className={styles.footerLinks}>
          <a href="https://github.com/1felek/bambiui" rel="noreferrer" target="_blank">GitHub</a>
          <Link href="/colors">Open Studio</Link>
        </span>
      </div>
    </footer>
  </div>;
}
