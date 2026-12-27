import {
  ComparisonPage,
  comparisonMetadata,
} from "@/components/marketing/comparison-page";

export function generateMetadata() {
  return comparisonMetadata("picTime");
}

export default function Page() {
  return <ComparisonPage id="picTime" />;
}
