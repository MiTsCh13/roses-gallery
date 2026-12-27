import { LegalPage, legalMetadata } from "@/components/legal-page";

// Pflichtangaben stehen sofort im HTML, auch ohne JavaScript (D-175).
export const instant = false;

export function generateMetadata() {
  return legalMetadata("impressum");
}

export default function Page() {
  return <LegalPage page="impressum" />;
}
