import {
  Activity,
  BarChart2,
  BookOpen,
  Bot,
  Building2,
  CheckSquare,
  CircleDot,
  ContactRound,
  Crosshair,
  FlaskConical,
  FolderKanban,
  Globe,
  Headphones,
  Inbox,
  Layers3,
  CalendarDays,
  MailCheck,
  MessageCircle,
  SlidersHorizontal,
  SendToBack,
  Mail,
  MessagesSquare,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

export type WorkspaceLink = {
  label: string;
  href: string;
  icon: LucideIcon;
  testId?: string;
};

function tool(tab: string, label: string, icon: LucideIcon): WorkspaceLink {
  return {
    label,
    href: "/crm/tools?tab=" + tab,
    icon,
    testId: "tab-crm-" + tab,
  };
}

export const workLinks: WorkspaceLink[] = [
  { label: "Inbox", href: "/crm", icon: Inbox },
  { label: "Sent", href: "/crm?view=sent", icon: Send },
  { label: "Mailboxes", href: "/crm/mailboxes", icon: MailCheck },
  { label: "Shared drafts", href: "/crm/shared-drafts", icon: BookOpen },
  { label: "Outbox", href: "/crm/outbox", icon: SendToBack },
  { label: "Texts", href: "/crm/texts", icon: MessageCircle },
  { label: "Team chat", href: "/crm/team", icon: MessagesSquare },
];

export const crmLinks: WorkspaceLink[] = [
  { label: "Calendar", href: "/crm/calendar", icon: CalendarDays },
  { label: "Contacts", href: "/crm?view=contacts", icon: ContactRound },
  { label: "Pipeline", href: "/crm/pipeline", icon: FolderKanban },
  { label: "Tasks", href: "/crm/tasks", icon: CheckSquare },
];

export const toolLinks: WorkspaceLink[] = [
  {
    label: "Mail preferences",
    href: "/crm/mail-preferences",
    icon: SlidersHorizontal,
  },
  tool("outreach-desk", "Outreach desk", Headphones),
  tool("clients", "Investor CRM", Users),
  tool("prospects", "Lead research", Crosshair),
  tool("emails", "Campaigns", Mail),
  tool("reports", "Reports", BarChart2),
  tool("call-queue", "Call queue", Headphones),
  tool("phone-calls", "Phone calls", Phone),
  tool("franchisees", "Franchisees", Building2),
  tool("facebook", "Paid marketing", Globe),
  tool("ai-insights", "AI insights", Sparkles),
  tool("deliverability", "Deliverability", ShieldCheck),
  tool("api-status", "API status", Activity),
  { label: "Attorney contacts", href: "/crm/contacts", icon: BookOpen },
  { label: "Segments", href: "/crm/segments", icon: Layers3 },
  { label: "CRM tests", href: "/crm/tests", icon: FlaskConical },
  { label: "SEO", href: "/seo", icon: Search, testId: "tab-crm-seo" },
  { label: "AI agent", href: "/agent", icon: Bot, testId: "tab-crm-agent" },
];

export function currentWorkspaceLink(
  path: string,
  params: URLSearchParams,
): WorkspaceLink {
  if (path === "/crm/tools" || (path === "/crm" && params.has("tab"))) {
    const href = "/crm/tools?tab=" + params.get("tab");
    return (
      toolLinks.find((link) => link.href === href) ??
      toolLinks.find((link) => link.href === "/crm/tools?tab=outreach-desk")!
    );
  }
  if (path === "/crm") {
    if (params.get("view") === "sent") return workLinks[1];
    if (params.get("view") === "contacts")
      return crmLinks.find((link) => link.href === "/crm?view=contacts")!;
    return workLinks[0];
  }
  if (path.startsWith("/crm/contacts/"))
    return toolLinks.find((link) => link.href === "/crm/contacts")!;
  return (
    [...workLinks, ...crmLinks, ...toolLinks].find(
      (link) => link.href === path,
    ) ?? { href: path, label: "Workspace", icon: CircleDot }
  );
}
