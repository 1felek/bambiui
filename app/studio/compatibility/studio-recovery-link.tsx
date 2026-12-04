import Link from "next/link";

/** Mount in the transitional Studio navigation, not inside legacy authoring UI. */
export function StudioRecoveryLink() {
  return <Link href="/pages" prefetch={false}>Recover legacy local data</Link>;
}
