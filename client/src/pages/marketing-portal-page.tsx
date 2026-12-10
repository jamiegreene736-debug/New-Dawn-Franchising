import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  GitMerge,
  Users,
  Send,
  Mail,
  BarChart2,
  Settings,
  Lock,
  GraduationCap,
  Loader2,
  TrendingUp,
  BookOpen,
  Globe,
  Megaphone,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  PortalShell,
  type PortalNavSection,
  type PortalBreadcrumb,
} from "@/components/portal/portal-shell";
import {
  PortalChip,
  PortalPanel,
  PortalTaskRow,
} from "@/components/portal/portal-primitives";
import { MpOverview } from "./mp-overview";
import { MpPipeline } from "./mp-pipeline";
import { MpReports } from "./mp-reports";
import { MpPaidMarketing } from "./mp-paid-marketing";
import { MpPlaybook } from "./mp-playbook";
import { MpBlogsForums } from "./mp-blogs-forums";

async function api<T = unknown>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`/api/franchisee${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw data;
  return data as T;
}

export type MarketingView =
  | "overview"
  | "playbook"
  | "pipeline"
  | "leads"
  | "outreach"
  | "letters"
  | "reports"
  | "paid"
  | "blogs-forums"
  | "settings";

// ─── Nav config ───────────────────────────────────────────────────────────────

const VIEW_LABELS: Record<MarketingView, string> = {
  overview: "Overview",
  playbook: "Playbook",
  pipeline: "Pipeline",
  leads: "Leads",
  outreach: "Outreach",
  letters: "Letters",
  reports: "Reports",
  paid: "Paid Marketing",
  "blogs-forums": "Blogs & Forums",
  settings: "Settings",
};

// ─── Minimal Header for Standalone States ─────────────────────────────────────

function StandaloneHeader() {
  return (
    <header className="h-12 shrink-0 border-b border-[#ebecee] bg-white px-5 flex items-center justify-between">
      <a href="/" className="flex items-center gap-2.5 text-[#101112] hover:opacity-80 transition-opacity">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#101112] text-[11px] font-semibold tracking-tight text-white">
          ND
        </span>
        <span className="text-[13px] font-semibold tracking-[-0.015em]">New Dawn</span>
        <span className="text-[#cfd2d7]">/</span>
        <span className="text-[13px] text-[#707277]">Marketing Academy</span>
      </a>
      <a
        href="/training"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#707277] transition-colors hover:text-[#101112]"
      >
        <GraduationCap className="size-3.5" strokeWidth={1.7} />
        Training Academy
      </a>
    </header>
  );
}

// ─── Locked State ─────────────────────────────────────────────────────────────

function LockedState({
  checklistComplete,
  track1Complete,
}: {
  checklistComplete: boolean;
  track1Complete: boolean;
}) {
  return (
    <div className="nd-portal min-h-screen bg-[#f7f7f8] flex flex-col">
      <StandaloneHeader />
      <div className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-[460px] space-y-4">
          <div className="rounded-xl border border-[#ebecee] bg-white overflow-hidden">
            <div className="px-6 pt-6 pb-5 border-b border-[#ebecee]">
              <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                <Lock className="size-5" strokeWidth={1.7} />
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-[19px] font-semibold tracking-[-0.025em] text-[#101112]">
                  Marketing Academy Locked
                </h1>
              </div>
              <p className="mt-1.5 text-[13.5px] text-[#707277] leading-relaxed">
                Complete your Business Setup checklist and Track 1 foundations training to unlock your lead pipeline and outreach tools.
              </p>
            </div>

            <div className="divide-y divide-[#ebecee]">
              <PortalTaskRow
                done={checklistComplete}
                inProgress={!checklistComplete}
                title="Business Setup Checklist"
                subtitle="All 7 pre-launch items confirmed"
                right={
                  <PortalChip tone={checklistComplete ? "green" : "orange"} dot>
                    {checklistComplete ? "Complete" : "Required"}
                  </PortalChip>
                }
              />
              <PortalTaskRow
                done={track1Complete}
                inProgress={checklistComplete && !track1Complete}
                title="Track 1: Welcome & Foundations"
                subtitle="Complete the first training track (3 modules)"
                right={
                  <PortalChip tone={track1Complete ? "green" : "grey"} dot={track1Complete}>
                    {track1Complete ? "Complete" : checklistComplete ? "Up Next" : "Locked"}
                  </PortalChip>
                }
              />
            </div>

            <div className="border-t border-[#ebecee] bg-[#fafafb] px-6 py-4">
              <a
                href="/training"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#101112] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b]"
              >
                <GraduationCap className="size-4" strokeWidth={1.7} />
                Go to Training Academy
                <ArrowRight className="size-3.5" strokeWidth={1.8} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Stub View ────────────────────────────────────────────────────────────────

function StubView({
  title,
  icon: Icon,
  description,
}: {
  title: string;
  icon: LucideIcon;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-[540px] px-5 py-16">
      <PortalPanel className="text-center" bodyClassName="px-8 py-10">
        <div className="mx-auto mb-4 inline-flex size-11 items-center justify-center rounded-xl border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
          <Icon className="size-5" strokeWidth={1.7} />
        </div>
        <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[#101112]">{title}</h1>
        <p className="mt-2 text-[13.5px] text-[#707277] leading-relaxed">{description}</p>
        <div className="mt-5 flex justify-center">
          <PortalChip tone="grey" size="md">
            Full functionality launching in the next update
          </PortalChip>
        </div>
      </PortalPanel>
    </div>
  );
}

// ─── Marketing Workspace Shell ────────────────────────────────────────────────

function MarketingShell({
  franchisee,
  view,
  onNavigate,
  onLogout,
  children,
}: {
  franchisee: any;
  view: MarketingView;
  onNavigate: (v: MarketingView) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const sections: PortalNavSection[] = [
    {
      title: "Overview",
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: LayoutDashboard,
          active: view === "overview",
          testId: "marketing-nav-overview",
          onClick: () => onNavigate("overview"),
        },
        {
          id: "playbook",
          label: "Playbook",
          icon: BookOpen,
          active: view === "playbook",
          testId: "marketing-nav-playbook",
          onClick: () => onNavigate("playbook"),
        },
      ],
    },
    {
      title: "Acquisition",
      items: [
        {
          id: "pipeline",
          label: "Pipeline",
          icon: GitMerge,
          active: view === "pipeline",
          testId: "marketing-nav-pipeline",
          onClick: () => onNavigate("pipeline"),
        },
        {
          id: "leads",
          label: "Leads",
          icon: Users,
          active: view === "leads",
          testId: "marketing-nav-leads",
          onClick: () => onNavigate("leads"),
        },
        {
          id: "outreach",
          label: "Outreach",
          icon: Send,
          active: view === "outreach",
          testId: "marketing-nav-outreach",
          onClick: () => onNavigate("outreach"),
        },
        {
          id: "letters",
          label: "Letters",
          icon: Mail,
          active: view === "letters",
          testId: "marketing-nav-letters",
          onClick: () => onNavigate("letters"),
        },
        {
          id: "paid",
          label: "Paid Marketing",
          icon: TrendingUp,
          active: view === "paid",
          testId: "marketing-nav-paid",
          onClick: () => onNavigate("paid"),
        },
        {
          id: "blogs-forums",
          label: "Blogs & Forums",
          icon: Globe,
          active: view === "blogs-forums",
          testId: "marketing-nav-blogs-forums",
          onClick: () => onNavigate("blogs-forums"),
        },
      ],
    },
    {
      title: "Analytics",
      items: [
        {
          id: "reports",
          label: "Reports",
          icon: BarChart2,
          active: view === "reports",
          testId: "marketing-nav-reports",
          onClick: () => onNavigate("reports"),
        },
        {
          id: "settings",
          label: "Settings",
          icon: Settings,
          active: view === "settings",
          testId: "marketing-nav-settings",
          onClick: () => onNavigate("settings"),
        },
      ],
    },
  ];

  const breadcrumbs: PortalBreadcrumb[] = [
    { label: "Marketing Academy", onClick: () => onNavigate("overview") },
    { label: VIEW_LABELS[view] },
  ];

  const topBarActions = (
    <a
      href="/training"
      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#4c4e52] transition-colors hover:bg-[#f7f7f8] hover:text-[#101112]"
    >
      <GraduationCap className="size-3.5 text-[#707277]" strokeWidth={1.7} />
      <span className="hidden sm:inline">Training Academy</span>
      <ArrowUpRight className="size-3 text-[#898a8d]" strokeWidth={1.7} />
    </a>
  );

  return (
    <PortalShell
      brandLabel="New Dawn"
      brandSublabel="Marketing Academy"
      sections={sections}
      breadcrumbs={breadcrumbs}
      topBarActions={topBarActions}
      user={{
        name: `${franchisee.firstName ?? ""} ${franchisee.lastName ?? ""}`.trim() || franchisee.email,
        subtitle: franchisee.territory || franchisee.email,
      }}
      onLogout={onLogout}
      fullBleed
    >
      {children}
    </PortalShell>
  );
}

// ─── Main Marketing Academy ────────────────────────────────────────────────────

export default function MarketingPortalPage() {
  const [, setLocation] = useLocation();
  const [franchisee, setFranchisee] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [view, setView] = useState<MarketingView>("overview");

  useEffect(() => {
    api<any>("/me")
      .then((f) => setFranchisee(f))
      .catch(() => {
        setFranchisee(null);
        setLocation("/login?portal=franchisee");
      })
      .finally(() => setAuthChecked(true));
  }, [setLocation]);

  const { data: tracks = [] } = useQuery({
    queryKey: ["marketing-tracks"],
    queryFn: () => api<any[]>("/training/tracks"),
    enabled: !!franchisee?.checklistComplete,
  });

  const handleLogout = async () => {
    await api("/logout", { method: "POST" }).catch(() => {});
    setFranchisee(null);
    setLocation("/login?portal=franchisee");
  };

  if (!authChecked) {
    return (
      <div className="nd-portal min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="size-5 animate-spin text-[#707277]" />
      </div>
    );
  }

  if (!franchisee) {
    return null;
  }

  const track1Keys = ["1.1", "1.2", "1.3"];
  const track1Complete = track1Keys.every((key) =>
    (tracks as any[]).some((t: any) =>
      t.modules.some((m: any) => m.key === key && m.progress?.status === "completed"),
    ),
  );

  if (!franchisee.checklistComplete || (!track1Complete && tracks.length > 0)) {
    return (
      <LockedState
        checklistComplete={franchisee.checklistComplete}
        track1Complete={track1Complete}
      />
    );
  }

  const navigate = (v: string) => setView(v as MarketingView);

  const viewContent: Record<MarketingView, React.ReactNode> = {
    overview: <MpOverview franchisee={franchisee} onNavigate={navigate} />,
    playbook: <MpPlaybook onNavigate={navigate} />,
    pipeline: <MpPipeline />,
    leads: (
      <StubView
        title="Leads"
        icon={Users}
        description="Full lead discovery, individual lead records, and scoring details."
      />
    ),
    outreach: (
      <StubView
        title="Outreach"
        icon={Send}
        description="Today's staged messages, sent log, email sequences, and daily brief management."
      />
    ),
    letters: (
      <StubView
        title="Physical Mail"
        icon={Mail}
        description="Physical letter recommendations for high-scoring leads (80+). Review and approve letters here."
      />
    ),
    reports: <MpReports />,
    paid: <MpPaidMarketing />,
    "blogs-forums": <MpBlogsForums />,
    settings: (
      <StubView
        title="Settings"
        icon={Settings}
        description="Voice profile, Calendly link, notification preferences, and agent configuration."
      />
    ),
  };

  return (
    <MarketingShell
      franchisee={franchisee}
      view={view}
      onNavigate={(v) => setView(v)}
      onLogout={handleLogout}
    >
      {viewContent[view]}
    </MarketingShell>
  );
}
