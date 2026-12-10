import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useSearch } from "wouter";
import {
  ArrowDown, ArrowUp, Check, ChevronDown, CornerDownLeft, Hash, LogOut,
  Menu, Search, SlidersHorizontal, Sunrise,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { crmLinks, currentWorkspaceLink, toolLinks, workLinks, type WorkspaceLink } from "./admin-workspace-nav";
import { useTeamChatEvents } from "./use-team-chat-events";
import { useTeamWorkspace } from "./team-workspace-data";
import "./admin-workspace.css";

const LeadInbox = lazy(() => import("./lead-inbox"));
const TeamWorkspace = lazy(() => import("./team-workspace"));

type Session = { role: string; email: string };

function LoadingView() {
  return <div className="ndw-loading" role="status"><span />Loading workspace…</div>;
}

export function AdminWorkspace({ children }: { children?: ReactNode }) {
  const [, navigate] = useLocation();
  const auth = useQuery<Session | null>({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (auth.isSuccess && auth.data?.role !== "admin") {
      const next = window.location.pathname + window.location.search;
      navigate(next === "/crm" ? "/login?portal=staff" : "/login?portal=staff&next=" + encodeURIComponent(next), { replace: true });
    }
  }, [auth.data, auth.isSuccess, navigate]);

  if (auth.isError) return <div className="ndw-loading" role="alert">Couldn’t check your session. <button onClick={() => auth.refetch()}>Try again</button></div>;
  if (auth.data?.role !== "admin") return <LoadingView />;
  return <SignedInWorkspace email={auth.data.email}>{children}</SignedInWorkspace>;
}

function SignedInWorkspace({ children, email }: { children?: ReactNode; email: string }) {
  const [location, navigate] = useLocation();
  const path = location.replace(/\/$/, "");
  const search = useSearch();
  const params = new URLSearchParams(search);
  const current = currentWorkspaceLink(path, params);
  const [palette, setPalette] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(() => toolLinks.includes(current));
  const cache = useQueryClient();
  const { toast } = useToast();
  useTeamChatEvents(email);
  const overview = useTeamWorkspace(email);
  const channels = (overview.data?.rooms ?? []).filter((room) => room.kind === "channel");
  const roomLinks = channels.map((room) => {
    const target = new URLSearchParams({ room: room.id });
    // Keep an attached lead when choosing its discussion channel from the rail.
    if (path === "/crm/team" && params.get("lead")) {
      target.set("lead", params.get("lead")!);
      if (params.get("name")) target.set("name", params.get("name")!);
    }
    return { label: room.name, href: "/crm/team?" + target, icon: Hash, unread: room.unread };
  });
  const unread = (overview.data?.rooms ?? []).reduce((count, room) => count + room.unread, 0);
  const emailName = email?.split("@")[0] || "Workspace admin";
  const name = emailName.split(/[._-]+/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  const initials = name.split(" ").slice(0, 2).map((part) => part[0]).join("");
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
  const view = params.get("view");
  const isTool = toolLinks.includes(current);

  useEffect(() => {
    if (isTool) setToolsOpen(true);
    setMobileOpen(false);
    setPalette(false);
    document.title = current.label + " · New Dawn Franchising";
  }, [path, search, current.label, isTool]);

  useEffect(() => {
    const openCommands = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMobileOpen(false);
        setPalette((open) => !open);
      }
    };
    window.addEventListener("keydown", openCommands);
    return () => window.removeEventListener("keydown", openCommands);
  }, []);

  const logout = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      cache.clear();
      navigate("/login?portal=staff", { replace: true });
    },
    onError: () => toast({ title: "Couldn’t sign out. Please try again.", variant: "destructive" }),
  });

  function openPalette() {
    setMobileOpen(false);
    setPalette(true);
  }

  function link(item: WorkspaceLink, active = current.href === item.href, count = 0) {
    const Icon = item.icon;
    return <Link key={item.href} href={item.href} className="ndw-navlink"
      aria-current={active ? "page" : undefined} data-testid={item.testId}
      onClick={() => setMobileOpen(false)}>
      <Icon size={17} aria-hidden="true" /><span>{item.label}</span>
      {count > 0 && <b aria-label={count + " unread messages"}>{count > 99 ? "99+" : count}</b>}
    </Link>;
  }

  const sidebar = <>
    <div className="ndw-brand">
      <span className="ndw-mark"><Sunrise size={23} strokeWidth={1.65} /></span>
      <div><strong data-testid="crm-title">New Dawn</strong><small>Franchising</small></div>
    </div>
    <button type="button" className="ndw-search" aria-label="Open command menu" onClick={openPalette}>
      <Search size={15} /><span>Quick jump</span><kbd>{shortcut}</kbd>
    </button>
    <nav aria-label="Workspace navigation" className="ndw-navigation">
      <div className="ndw-group">
        <h2>Workspace</h2>
        {workLinks.map((item) => link(item, item.href === current.href, item.href === "/crm/team" ? unread : 0))}
      </div>
      {path !== "/crm/team" && roomLinks.length > 0 && <div className="ndw-group ndw-channels">
        <h2>Channels</h2>
        {roomLinks.slice(0, 5).map((room) => link(room, false, room.unread))}
        {roomLinks.length > 5 && <Link href="/crm/team" className="ndw-allchannels" onClick={() => setMobileOpen(false)}>View all channels</Link>}
      </div>}
      <div className="ndw-group">
        <h2>Sales CRM</h2>
        {crmLinks.map((item) => link(item))}
        <button type="button" className="ndw-navlink ndw-tools-toggle" aria-expanded={toolsOpen}
          onClick={() => setToolsOpen((open) => !open)}>
          <SlidersHorizontal size={17} /><span>CRM tools</span><ChevronDown className={toolsOpen ? "ndw-flip" : ""} size={14} />
        </button>
        {toolsOpen && <div className="ndw-tool-links">{toolLinks.map((item) => link(item))}</div>}
      </div>
    </nav>
    <div className="ndw-account">
      <span className="ndw-avatar" aria-hidden="true">{initials}</span>
      <div title={email}><strong>{name}</strong><small>Administrator</small></div>
      <button type="button" title="Sign out" aria-label="Sign out" data-testid="button-admin-logout" onClick={() => logout.mutate()} disabled={logout.isPending}><LogOut size={16} /></button>
    </div>
  </>;

  return <div className="ndw-shell" data-testid="page-crm">
    <aside className="ndw-sidebar ndw-desktop">{sidebar}</aside>
    <div className="ndw-main">
      <header className="ndw-mobilebar">
        <button type="button" aria-label="Open workspace navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={21} /></button>
        <span><Sunrise size={17} />New Dawn</span>
        <button type="button" aria-label="Open command menu" onClick={openPalette}><Search size={19} /></button>
      </header>
      <div className="ndw-content">
        <Suspense fallback={<LoadingView />}>
          {children ?? (path === "/crm/team" ? <TeamWorkspace userId={email} /> : <LeadInbox userId={email} view={view === "sent" || view === "contacts" ? view : "inbox"} />)}
        </Suspense>
      </div>
    </div>
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <SheetContent side="left" className="ndw-sidebar ndw-drawer" aria-describedby={undefined}>
        <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
        {sidebar}
      </SheetContent>
    </Sheet>
    <Dialog open={palette} onOpenChange={setPalette}>
      <DialogContent className="ndw-palette" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <Command label="Command menu">
          <CommandInput placeholder="Go to a page…" />
          <CommandList>
            <CommandEmpty>No matching pages.</CommandEmpty>
            {[
              { name: "Workspace", links: workLinks },
              { name: "Channels", links: roomLinks },
              { name: "Sales CRM", links: crmLinks },
              { name: "CRM tools", links: toolLinks },
            ].filter((group) => group.links.length > 0).map((group) =>
              <CommandGroup key={group.name} heading={group.name}>
                {group.links.map(({ href, label, icon: Icon }) => <CommandItem
                  key={href} value={group.name + " " + label}
                  onSelect={() => { setPalette(false); navigate(href); }}>
                  <Icon /><span>{label}</span>{current.href === href && <Check className="ml-auto" />}
                </CommandItem>)}
              </CommandGroup>
            )}
          </CommandList>
          <div className="ndw-palette-footer"><span><kbd><ArrowUp /></kbd><kbd><ArrowDown /></kbd> Navigate</span><span><kbd><CornerDownLeft /></kbd> Open</span></div>
        </Command>
      </DialogContent>
    </Dialog>
  </div>;
}

export default AdminWorkspace;
