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

export default function Home() {
  return (
    <div data-testid="page-home">
      <HeroSection />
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
