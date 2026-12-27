import {
  ComparisonPage,
  comparisonMetadata,
} from "@/components/marketing/comparison-page";

export function generateMetadata() {
  return comparisonMetadata("pixieset");
}

export default function Page() {
  return <ComparisonPage id="pixieset" />;
}
