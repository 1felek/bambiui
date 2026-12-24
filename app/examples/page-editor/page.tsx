import type { Metadata } from "next";
import { geist } from "../../fonts/geist";
import { Recovery } from "./recovery";

export const metadata: Metadata = {
  title: "Recover saved browser data — bambiui",
  description: "Download what earlier versions of bambiui saved in this browser.",
};

export default function RecoveryPage() {
  return <Recovery fontClassName={geist.variable} />;
}
