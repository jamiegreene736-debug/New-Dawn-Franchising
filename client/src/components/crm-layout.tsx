import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Kanban,
  Target,
  CheckSquare,
  Inbox,
  LayoutDashboard,
  FlaskConical,
  Loader2,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PortalShell, type PortalNavSection } from "@/components/portal/portal-shell";

interface AuthMe {
  role?: string;
  name?: string;
  email?: string;
}

function getSectionTitle(loc: string): string {
  if (loc.startsWith("/crm/contacts")) return "Contacts";
  if (loc.startsWith("/crm/pipeline")) return "Pipeline";
  if (loc.startsWith("/crm/segments")) return "Segments";
  if (loc.startsWith("/crm/tasks")) return "Tasks";
  if (loc.startsWith("/crm/tests")) return "Run Tests";
  return "Attorney CRM";
}

export function CrmLayout({ children }: { children: React.ReactNode }) {
  const [loc, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: auth, isLoading, isFetching } = useQuery<AuthMe>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  useEffect(() => {
    if (!isLoading && !isFetching && (!auth || auth.role !== "admin")) {
      setLocation("/login?portal=staff");
    }
  }, [auth, isLoading, isFetching, setLocation]);

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      queryClient.removeQueries({ queryKey: ["/api/auth/me"] });
      setLocation("/login?portal=staff");
    } catch {
      toast({ title: "Logout failed", variant: "destructive" });
    }
  };

  if (isLoading || (isFetching && !auth)) {
    return (
      <div className="nd-portal flex h-screen items-center justify-center bg-white">
        <Loader2 className="size-5 animate-spin text-[#707277]" />
      </div>
    );
  }

  if (!auth || auth.role !== "admin") return null;

  const sections: PortalNavSection[] = [
    {
      title: "Inbox & Pipeline",
      items: [
        {
          id: "lead-inbox",
          label: "Lead Inbox",
          href: "/crm",
          icon: Inbox,
          active: loc === "/crm",
          testId: "nav-crm-investor-crm",
        },
        {
          id: "crm-workspace",
          label: "CRM Workspace",
          href: "/crm/tools?tab=clients",
          icon: LayoutDashboard,
          active: loc.startsWith("/crm/tools"),
          testId: "nav-crm-workspace",
        },
      ],
    },
    {
      title: "Attorney CRM",
      items: [
        {
          id: "contacts",
          label: "Contacts",
          href: "/crm/contacts",
          icon: Users,
          active: loc.startsWith("/crm/contacts"),
          testId: "nav-crm-contacts",
        },
        {
          id: "pipeline",
          label: "Pipeline",
          href: "/crm/pipeline",
          icon: Kanban,
          active: loc.startsWith("/crm/pipeline"),
          testId: "nav-crm-pipeline",
        },
        {
          id: "segments",
          label: "Segments",
          href: "/crm/segments",
          icon: Target,
          active: loc.startsWith("/crm/segments"),
          testId: "nav-crm-segments",
        },
        {
          id: "tasks",
          label: "Tasks",
          href: "/crm/tasks",
          icon: CheckSquare,
          active: loc.startsWith("/crm/tasks"),
          testId: "nav-crm-tasks",
        },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          id: "run-tests",
          label: "Run Tests",
          href: "/crm/tests",
          icon: FlaskConical,
          active: loc.startsWith("/crm/tests"),
          testId: "nav-crm-run-tests",
        },
      ],
    },
  ];

  const pageLabel = getSectionTitle(loc);
  const displayName = auth.name || auth.email || "Staff Admin";

  return (
    <PortalShell
      brandLabel="New Dawn"
      brandSublabel="Staff Workspace"
      sections={sections}
      breadcrumbs={[
        { label: "Staff Workspace", href: "/crm" },
        { label: pageLabel },
      ]}
      user={{
        name: displayName,
        subtitle: "New Dawn Staff",
      }}
      onLogout={handleLogout}
      logoutTestId="button-crm-logout"
      fullBleed
    >
      {children}
    </PortalShell>
  );
}
