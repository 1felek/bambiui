import Link from "next/link";
import { Mark } from "./mark";
import page from "./studio.module.css";
import styles from "./landing.module.css";

export const SiteHeader = () => <header className={styles.header}>
  <Link href="/" aria-label="bambiui home"><Mark className={page.logo} />bambiui</Link>
  <Link href="/docs">Docs</Link>
  <a href="https://github.com/1felek/bambiui">GitHub</a>
  <a href="https://www.npmjs.com/package/bambiui">npm</a>
  <Link href="/studio">Studio</Link>
</header>;

export const SiteFooter = () => <footer className={styles.footer}><div className={styles.wrap}>
  <span>bambiui</span><Link href="/docs">Docs</Link>
  <a href="https://github.com/1felek/bambiui">GitHub</a><a href="https://www.npmjs.com/package/bambiui">npm</a>
</div></footer>;
