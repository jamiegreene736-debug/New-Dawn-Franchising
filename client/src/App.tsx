import { lazy, Suspense } from "react";
import { Switch, Route, useLocation, useSearch } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SiteShell } from "@/components/site-shell";
import { LocaleProvider, TRANSLATED_LOCALES } from "@/i18n";

// Public marketing pages — eager (kept in the main bundle for fast first paint).
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import OtherBusinessesPage from "@/pages/other-businesses";
import AboutPage from "@/pages/about";
import E2FitPage from "@/pages/e2-fit";
import E2VisaFranchisePage from "@/pages/e2-visa-franchise";
import E2VisaProcessPage from "@/pages/e2-visa-process";
import PartnerReviewPage from "@/pages/partner-review";
import RequestFddPage from "@/pages/request-fdd";
import LegalPage from "@/pages/legal";
import TerritoriesPage from "@/pages/territories";
import ContactPage from "@/pages/contact";
import QuizPage from "@/pages/quiz";
import TeamPage from "@/pages/team";
import BlogPage from "@/pages/blog";
import BlogPostPage from "@/pages/blog-post";
import ProcessPage from "@/pages/process";
import MarketingPage from "@/pages/marketing";
import RealEstatePage from "@/pages/real-estate";
import TelecomPage from "@/pages/telecom";
import PropertyManagementPage from "@/pages/property-management";
import InsurancePage from "@/pages/insurance";
import WhyNewDawnPage from "@/pages/why-new-dawn";
import PartnersPage from "@/pages/partners";
import PrivacyPolicyPage from "@/pages/privacy-policy";
import TermsPage from "@/pages/terms";

// Heavy / authenticated app pages (CRM, portals, agent, SEO — many pull in
// recharts and large dependencies). Lazy-loaded so public visitors never
// download them, which keeps the homepage bundle small.
const BrokerPortalPage = lazy(() => import("@/pages/broker-portal"));
const LoginPage = lazy(() => import("@/pages/login"));
const AdminWorkspace = lazy(() => import("@/pages/admin-workspace"));
const CrmPage = lazy(() => import("@/pages/crm"));
const CrmContactsPage = lazy(() => import("@/pages/crm-contacts"));
const CrmContactProfilePage = lazy(() => import("@/pages/crm-contact-profile"));
const PipelineLeadPage = lazy(() => import("@/pages/pipeline-lead-preview").then(m => ({default:m.PipelineLeadPage})));
const CrmPipelinePage = lazy(() => import("@/pages/crm-pipeline"));
const CrmSegmentsPage = lazy(() => import("@/pages/crm-segments"));
const CrmTasksPage = lazy(() => import("@/pages/crm-tasks"));
const CrmTestsPage = lazy(() => import("@/pages/crm-tests"));
const SignDocumentPage = lazy(() => import("@/pages/sign-document"));
const SeoPage = lazy(() => import("@/pages/seo"));
const AgentPage = lazy(() => import("@/pages/agent"));
const ApprovePage = lazy(() => import("@/pages/approve"));
const TrainingPortal = lazy(() => import("@/pages/training-portal"));
const MarketingPortalPage = lazy(() => import("@/pages/marketing-portal-page"));
const VerifyCertificate = lazy(() => import("@/pages/verify-certificate"));
const HeygenSettingsPage = lazy(() => import("@/pages/heygen-settings"));

// Public pages that exist in every language. Keep in sync with LOCALIZED_PATHS in
// client/src/i18n/locales.ts (the language switcher and the server SEO read that list).
const localizedRoutes = [
  <Route key="/" path="/" component={Home} />,
  <Route key="/other-businesses" path="/other-businesses" component={OtherBusinessesPage} />,
  <Route key="/about" path="/about" component={AboutPage} />,
  <Route key="/e-2-visa-process" path="/e-2-visa-process" component={E2VisaProcessPage} />,
  <Route key="/partner-review" path="/partner-review" component={PartnerReviewPage} />,
  <Route key="/request-fdd" path="/request-fdd" component={RequestFddPage} />,
  <Route key="/legal" path="/legal" component={LegalPage} />,
  <Route key="/e2-fit" path="/e2-fit" component={E2FitPage} />,
  <Route key="/e2-visa-franchise" path="/e2-visa-franchise" component={E2VisaFranchisePage} />,
  <Route key="/territories" path="/territories" component={TerritoriesPage} />,
  <Route key="/quiz" path="/quiz" component={QuizPage} />,
  <Route key="/team" path="/team" component={TeamPage} />,
  <Route key="/blog" path="/blog" component={BlogPage} />,
  <Route key="/blog/:slug" path="/blog/:slug" component={BlogPostPage} />,
  <Route key="/login" path="/login" component={LoginPage} />,
  <Route key="/process" path="/process" component={ProcessPage} />,
  <Route key="/marketing" path="/marketing" component={MarketingPage} />,
  <Route key="/real-estate" path="/real-estate" component={RealEstatePage} />,
  <Route key="/telecom" path="/telecom" component={TelecomPage} />,
  <Route key="/property-management" path="/property-management" component={PropertyManagementPage} />,
  <Route key="/insurance" path="/insurance" component={InsurancePage} />,
  <Route key="/why-new-dawn" path="/why-new-dawn" component={WhyNewDawnPage} />,
  <Route key="/partners" path="/partners" component={PartnersPage} />,
  <Route key="/contact" path="/contact" component={ContactPage} />,
  <Route key="/privacy-policy" path="/privacy-policy" component={PrivacyPolicyPage} />,
  <Route key="/terms" path="/terms" component={TermsPage} />,
];

// Shown in the page area (header and footer stay) while a page or its translation loads.
function PageFallback() {
  return <div className="min-h-[70vh]" />;
}

function CrmRoutes() {
  const [location] = useLocation();
  const path = location.replace(/\/$/, "");
  const search = useSearch();
  const legacyTab = path === "/crm" && new URLSearchParams(search).has("tab");
  const workspaceHome = (path === "/crm" && !legacyTab) || ["/crm/team", "/crm/shared-drafts", "/crm/outbox", "/crm/texts", "/crm/mailboxes", "/crm/calendar", "/crm/mail-preferences"].includes(path);

  return (
    <LocaleProvider locale="en">
      <AdminWorkspace>
        {workspaceHome ? undefined : (
          <Switch>
            <Route path="/crm" component={CrmPage} />
            <Route path="/crm/tools" component={CrmPage} />
            <Route path="/crm/contacts/:id" component={CrmContactProfilePage} />
            <Route path="/crm/contacts" component={CrmContactsPage} />
            <Route path="/crm/pipeline/lead" component={PipelineLeadPage} />
            <Route path="/crm/pipeline" component={CrmPipelinePage} />
            <Route path="/crm/segments" component={CrmSegmentsPage} />
            <Route path="/crm/tasks" component={CrmTasksPage} />
            <Route path="/crm/tests" component={CrmTestsPage} />
            <Route component={NotFound} />
          </Switch>
        )}
      </AdminWorkspace>
    </LocaleProvider>
  );
}

function Router() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Switch>
        {/* Standalone pages — no nav/footer */}
        <Route path="/brokers" component={BrokerPortalPage} />
        <Route path={/^\/crm(?:\/.*)?$/} component={CrmRoutes} />
        <Route path="/approve/seo/:token" component={ApprovePage} />
        <Route path="/approve/outreach/:token" component={ApprovePage} />
        <Route path="/approve/outreach-plan/:token" component={ApprovePage} />
        <Route path="/approve/forum/:token" component={ApprovePage} />
        <Route path="/approve/linkedin/:token" component={ApprovePage} />
        <Route path="/sign/:token" component={SignDocumentPage} />
        <Route path="/seo" component={SeoPage} />
        <Route path="/agent" component={AgentPage} />
        <Route path="/heygen" component={HeygenSettingsPage} />
        <Route path="/training" component={TrainingPortal} />
        <Route path="/training/:rest*" component={TrainingPortal} />
        <Route path="/marketing-portal" component={MarketingPortalPage} />
        <Route path="/marketing-portal/:rest*" component={MarketingPortalPage} />
        <Route path="/verify/:verificationId" component={VerifyCertificate} />

        {/* Translated public site: /es, /fr, … Inside these nested routes every
            wouter <Link href="/process"> resolves to /es/process automatically. */}
        {TRANSLATED_LOCALES.map((code) => (
          <Route key={code} path={`/${code}`} nest>
            <LocaleProvider locale={code}>
              <SiteShell>
                <Suspense fallback={<PageFallback />}>
                  <Switch>
                    {localizedRoutes}
                    <Route component={NotFound} />
                  </Switch>
                </Suspense>
              </SiteShell>
            </LocaleProvider>
          </Route>
        ))}

        {/* English public site, plus the English-only pages that share its shell */}
        <Route>
          <LocaleProvider locale="en">
            <SiteShell>
              <Suspense fallback={<PageFallback />}>
                <Switch>
                  {localizedRoutes}
                  <Route component={NotFound} />
                </Switch>
              </Suspense>
            </SiteShell>
          </LocaleProvider>
        </Route>
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
