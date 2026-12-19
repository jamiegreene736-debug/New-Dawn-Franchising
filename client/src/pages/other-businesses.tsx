import { usePageMeta } from "@/i18n";
import otherBusinessesMeta from "@/i18n/pages/other-businesses/meta";
import { ModelComparison } from "./franchise-models";

export default function OtherBusinessesPage() {
  usePageMeta(otherBusinessesMeta);
  return <ModelComparison standalone />;
}
