import {
  HeroSection,
  StatsSection,
  BusinessSection,
  HowItWorksSection,
  QuestionsSection,
  TeamSection,
  ProfessionalPathsSection,
  DiscoverySection,
} from "@/components/franchise/home-sections";
import { usePageMeta } from "@/i18n";
import { ModelComparison } from "./franchise-models";
import homeMeta from "@/i18n/pages/home/meta";

export default function Home() {
  usePageMeta(homeMeta);
  return (
    <div data-testid="page-home">
      <HeroSection />
      <ModelComparison />
      <StatsSection />
      <BusinessSection />
      <HowItWorksSection />
      <QuestionsSection />
      <TeamSection />
      <ProfessionalPathsSection />
      <DiscoverySection />
    </div>
  );
}
