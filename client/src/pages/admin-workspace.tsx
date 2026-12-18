import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Redirect, useLocation, useSearch } from "wouter";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  CalendarDays,
  Inbox,
  Mail,
  Menu,
  CornerDownLeft,
  Hash,
  LogOut,
  Layers,
  SquarePen,
  Search,
  SlidersHorizontal,
  Command as CommandIcon,
  Zap,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { BrandLogo } from "@/components/brand-logo";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  crmLinks,
  mailFolders,
  leadInbox,
  personalInbox,
  staffHome,
  personalCompose,
  currentWorkspaceLink,
  toolLinks,
  workLinks,
  type WorkspaceLink,
} from "./admin-workspace-nav";
import { useTeamChatEvents } from "./use-team-chat-events";
import { useTeamWorkspace } from "./team-workspace-data";
import { MailCommandsContext, type MailCommand } from "./mail-commands";
import { useMailAppearance } from "./mail-appearance";
import { useMailPreferences, MailSettings } from "./mail-personalization";
import { WorkspaceNotificationListener } from "./notification-preferences";
import OfflineMail from "./offline-mail";
import {
  clearPrivateMail,
  lockPrivateMail,
  onOtherStaffSession,
  privateSessionChanged,
  rememberVerifiedStaff,
  replayOfflineMoves,
  replayOfflineSends,
  rotateStaffSession,
} from "@/lib/offline-mail";
import "./admin-workspace.css";

const LeadInbox = lazy(() => import("./lead-inbox"));
const TeamWorkspace = lazy(() => import("./team-workspace"));

const MailOutbox = lazy(() => import("./mail-outbox"));
const TextWorkspace = lazy(() => import("./text-workspace"));
const SharedDraftPage = lazy(() => import("./shared-drafts"));
const StaffMailboxes = lazy(() => import("./staff-mailboxes"));
const WorkspaceCalendar = lazy(() => import("./workspace-calendar"));

type Session = { role: string; email: string };

function LoadingView() {
  return (
    <div className="ndw-loading" role="status">
      <span />
      Loading workspace…
    </div>
  );
}

export function AdminWorkspace({ children }: { children?: ReactNode }) {
  const [, navigate] = useLocation();
  const cache = useQueryClient();
  const [online, setOnline] = useState(navigator.onLine);
  const [verifying, setVerifying] = useState(false);
  const auth = useQuery<Session | null>({
    queryKey: ["/api/auth/me"],
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/auth/me", {
        signal,
        credentials: "same-origin",
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        lockPrivateMail();
        return null;
      }
      if (!response.ok) throw new Error("Couldn’t verify your session.");
      const session: Session = await response.json();
      const previous = cache.getQueryData<Session | null>(["/api/auth/me"]);
      if (
        previous &&
        (previous.email !== session.email || previous.role !== session.role)
      ) {
        cache.removeQueries({
          predicate: (query) => query.queryKey[0] !== "/api/auth/me",
        });
      }
      if (session.role === "admin" && session.email)
        rememberVerifiedStaff(session.email);
      else clearPrivateMail();
      return session;
    },
    networkMode: "always",
    enabled: online,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    const disconnected = () => setOnline(false);
    const connected = async () => {
      setVerifying(true);
      setOnline(true);
      window.dispatchEvent(new Event(privateSessionChanged));
      await auth.refetch();
      setVerifying(false);
    };
    window.addEventListener("offline", disconnected);
    window.addEventListener("online", connected);
    const cleanup = onOtherStaffSession(() => {
      cache.clear();
      location.reload();
    });
    return () => {
      window.removeEventListener("offline", disconnected);
      window.removeEventListener("online", connected);
      cleanup();
    };
  }, [auth.refetch, cache]);

  useEffect(() => {
    if (online && auth.isSuccess && auth.data?.role !== "admin") {
      const next = window.location.pathname + window.location.search;
      navigate(
        next === "/crm"
          ? "/login?portal=staff"
          : "/login?portal=staff&next=" + encodeURIComponent(next),
        { replace: true },
      );
    }
  }, [auth.data, auth.isSuccess, online, navigate]);

  if (!online || (auth.isError && auth.error instanceof TypeError))
    return <OfflineMail />;
  if (verifying) return <LoadingView />;
  if (auth.isError)
    return (
      <div className="ndw-loading" role="alert">
        Couldn’t check your session.{" "}
        <button onClick={() => auth.refetch()}>Try again</button>
      </div>
    );
  if (auth.data?.role !== "admin") return <LoadingView />;
  return (
    <SignedInWorkspace key={auth.data.email} email={auth.data.email}>
      {children}
    </SignedInWorkspace>
  );
}

function SignedInWorkspace({
  children,
  email,
}: {
  children?: ReactNode;
  email: string;
}) {
  const [location, navigate] = useLocation();
  const path = location.replace(/\/$/, "");
  const search = useSearch();
  const params = new URLSearchParams(search);
  const current = currentWorkspaceLink(path, params);
  const [palette, setPalette] = useState(false);
  const inboxCommands = useRef<MailCommand[]>([]);
  const appearance = useMailAppearance(email);
  const preferences = useMailPreferences(email);
  const splits = (preferences.data ?? [])
    .filter((item) => item.kind === "split")
    .map((item) => ({
      label: item.name,
      href: "/crm?split=" + item.id,
      icon: Layers,
    }));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(() => toolLinks.includes(current));
  const cache = useQueryClient();
  const { toast } = useToast();
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/crm-offline-worker.js", { scope: "/crm" })
        .catch(() => {});
    }
    let active = true;
    const syncSends = (notifyOnError: boolean) => {
      void replayOfflineSends(email).then(({queued, review, waiting}) => {
        if (!active || (!queued && !review && !(waiting && notifyOnError))) return;
        void cache.invalidateQueries({queryKey:["/api/crm/inbox/outbox"]});
        toast({title: review ? "Review offline email in Outbox" : queued ? "Offline email synced to Outbox" : "Waiting for Outbox confirmation",
          description: [queued && queued + " confirmed by Outbox.", review && review + " need review.", waiting && waiting + " awaiting confirmation."].filter(Boolean).join(" ")});
      }).catch(() => { if (active && notifyOnError) toast({title:"Offline email is waiting for outbox confirmation."}); });
    };
    const sync = () => {
      syncSends(true);
      void replayOfflineMoves(email)
        .then(({ applied, skipped }) => {
          if (!active || (!applied && !skipped)) return;
          void cache.invalidateQueries({ queryKey: ["lead-inbox"] });
          void cache.invalidateQueries({ queryKey: ["lead-conversation"] });
          toast({
            title: skipped
              ? "Review offline inbox changes"
              : "Offline inbox changes synced",
            description: [
              applied && applied + " applied.",
              skipped &&
                skipped + " expired or changed since you went offline.",
            ]
              .filter(Boolean)
              .join(" "),
          });
        })
        .catch(() => {
          if (active) toast({ title: "Offline changes are waiting to sync." });
        });
    };
    sync();
    window.addEventListener("focus", sync);
    const confirmationTimer = window.setInterval(() => syncSends(false), 30000);
    return () => {
      active = false;
      window.clearInterval(confirmationTimer);
      window.removeEventListener("focus", sync);
    };
  }, [email, cache, toast]);
  useTeamChatEvents(email);
  const overview = useTeamWorkspace(email);
  const channels = (overview.data?.rooms ?? []).filter(
    (room) => room.kind === "channel",
  );
  const roomLinks = channels.map((room) => {
    const target = new URLSearchParams({ room: room.id });
    // Keep an attached lead when choosing its discussion channel from the rail.
    if (path === "/crm/team" && params.get("lead")) {
      target.set("lead", params.get("lead")!);
      if (params.get("name")) target.set("name", params.get("name")!);
    }
    return {
      label: room.name,
      href: "/crm/team?" + target,
      icon: Hash,
      unread: room.unread,
    };
  });
  const unread = (overview.data?.rooms ?? []).reduce(
    (count, room) => count + room.unread,
    0,
  );
  const emailName = email?.split("@")[0] || "Workspace admin";
  const name = emailName
    .split(/[._-]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform)
    ? "⌘ K"
    : "Ctrl K";
  const personalMail = path === personalInbox;
  const mailRail = personalMail || path === "/crm/calendar";
  const composeParams = new URLSearchParams(params);
  composeParams.set("compose", "1");
  const composeFromCurrentPage = path === "/crm" && search && !params.has("tab")
    ? "/crm?" + composeParams
    : personalCompose;
  const view = params.get("view");
  const isTool = toolLinks.includes(current);

  useEffect(() => {
    if (isTool) setToolsOpen(true);
    setMobileOpen(false);
    setPalette(false);
    document.title = current.label + " · New Dawn Franchising";
  }, [path, search, current.label, isTool]);

  useEffect(() => {
    const showCommands = () => {
      setMobileOpen(false);
      setPalette(true);
    };
    const openCommands = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setMobileOpen(false);
        setPalette((open) => !open);
        return;
      }
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        document.querySelector('[role="dialog"],dialog[open]') ||
        (event.target instanceof Element &&
          event.target.closest(
            'input,textarea,select,[contenteditable="true"]',
          ))
      )
        return;
      if (event.key === "ArrowLeft" && personalMail) {
        event.preventDefault();
        setMobileOpen(true);
        return;
      }
      if (event.key === "c") {
        event.preventDefault();
        navigate(composeFromCurrentPage);
      }
    };
    window.addEventListener("keydown", openCommands);
    window.addEventListener("new-dawn:open-mail-commands", showCommands);
    return () => {
      window.removeEventListener("keydown", openCommands);
      window.removeEventListener("new-dawn:open-mail-commands", showCommands);
    };
  }, [navigate, personalMail, composeFromCurrentPage]);

  const logout = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      rotateStaffSession();
      cache.clear();
      navigate("/login?portal=staff", { replace: true });
    },
    onError: () =>
      toast({
        title: "Couldn’t sign out. Please try again.",
        variant: "destructive",
      }),
  });

  function openPalette() {
    setMobileOpen(false);
    setPalette(true);
  }

  function link(
    item: WorkspaceLink,
    active = current.href === item.href,
    count = 0,
  ) {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        className="ndw-navlink"
        aria-current={active ? "page" : undefined}
        data-testid={item.testId}
        onClick={() => setMobileOpen(false)}
      >
        <Icon size={17} aria-hidden="true" />
        <span>{item.label}</span>
        {count > 0 && (
          <b aria-label={count + " unread messages"}>
            {count > 99 ? "99+" : count}
          </b>
        )}
      </Link>
    );
  }

  const sidebar = (
    <>
      <Link href={staffHome} className="ndw-brand" aria-label="New Dawn Franchising home" onClick={() => setMobileOpen(false)}>
        <BrandLogo />
      </Link>
      <button
        type="button"
        className="ndw-search"
        aria-label="Open command menu"
        onClick={openPalette}
      >
        <Search size={15} />
        <span>Commands</span>
        <kbd>{shortcut}</kbd>
      </button>
      <Link
        className="ndw-compose"
        href={personalCompose}
        onClick={(event) => {
          const local = inboxCommands.current.find(
            (command) => command.label === "Compose email",
          );
          if (
            personalMail && local &&
            !event.metaKey &&
            !event.ctrlKey &&
            !event.shiftKey &&
            !event.altKey
          ) {
            event.preventDefault();
            local.execute();
          }
          setMobileOpen(false);
        }}
      >
        <SquarePen size={16} />
        Compose email<kbd>C</kbd>
      </Link>
      <nav aria-label="Workspace navigation" className="ndw-navigation">
        <div className="ndw-group">
          <h2>Mail</h2>
          {mailFolders.map(item => link(item))}
        </div>
        <div className="ndw-group">
          <h2>Workspace</h2>
          {workLinks.map((item) =>
            link(
              item,
              item.href === current.href && !(item.href === leadInbox && params.has("split")),
              item.href === "/crm/team" ? unread : 0,
            ),
          )}
        </div>
        {splits.length > 0 && (
          <div className="ndw-group">
            <h2>Lead inbox splits</h2>
            {splits.map((item) =>
              link(
                item,
                path === "/crm" &&
                  item.href === "/crm?split=" + params.get("split"),
              ),
            )}
          </div>
        )}
        {path !== "/crm/team" && roomLinks.length > 0 && (
          <div className="ndw-group ndw-channels">
            <h2>Channels</h2>
            {roomLinks
              .slice(0, 5)
              .map((room) => link(room, false, room.unread))}
            {roomLinks.length > 5 && (
              <Link
                href="/crm/team"
                className="ndw-allchannels"
                onClick={() => setMobileOpen(false)}
              >
                View all channels
              </Link>
            )}
          </div>
        )}
        <div className="ndw-group">
          <h2>Sales CRM</h2>
          {crmLinks.map((item) => link(item))}
          <button
            type="button"
            className="ndw-navlink ndw-tools-toggle"
            aria-expanded={toolsOpen}
            onClick={() => setToolsOpen((open) => !open)}
          >
            <SlidersHorizontal size={17} />
            <span>CRM tools</span>
            <ChevronDown className={toolsOpen ? "ndw-flip" : ""} size={14} />
          </button>
          {toolsOpen && (
            <div className="ndw-tool-links">
              {toolLinks.map((item) => link(item))}
            </div>
          )}
        </div>
      </nav>
      <div className="ndw-account">
        <span className="ndw-avatar" aria-hidden="true">
          {initials}
        </span>
        <div title={email}>
          <strong>{name}</strong>
          <small>{email}</small>
        </div>
        <button
          type="button"
          title="Sign out"
          aria-label="Sign out"
          data-testid="button-admin-logout"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut size={16} />
        </button>
      </div>
    </>
  );

  return (
    <div className={"ndw-shell" + (mailRail ? " ndw-personal" : "")} data-testid="page-crm" data-mail-theme={appearance.resolved} data-mail-density={appearance.density}>
      <WorkspaceNotificationListener userId={email} />
      {mailRail ? (
        <nav className="ndw-mail-rail" aria-label="Mail and calendar">
          <Link href={staffHome} className="ndw-rail-brand" aria-label="New Dawn Franchising home" title="New Dawn Franchising">
            <BrandLogo className="ndw-rail-logo" data-testid="workspace-rail-logo" />
          </Link>
          <div className="ndw-rail-views">
            <Link href={personalInbox} aria-label="Mail" title="Mail" aria-current={personalMail ? "page" : undefined}><Mail size={15} /></Link>
            <Link href="/crm/calendar" aria-label="Calendar" title="Calendar" aria-current={path === "/crm/calendar" ? "page" : undefined}><CalendarDays size={15} /></Link>
          </div>
          <div className="ndw-rail-account">
            <button aria-label="Open account navigation" title={email} onClick={() => setMobileOpen(true)}>{initials}</button>
          </div>
        </nav>
      ) : <aside className="ndw-sidebar ndw-desktop">{sidebar}</aside>}
      <div className="ndw-main">
        <header className="ndw-mobilebar">
          <button
            type="button"
            aria-label="Open workspace navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <span className="ndw-mobile-brand"><BrandLogo data-testid="workspace-header-logo" /><ChevronDown size={13} aria-hidden="true" /></span>
            <Menu className="ndw-folder-toggle" size={17} aria-hidden="true" />
          </button>
          {personalMail && <div id="workspace-mail-tools" />}
          <button
            type="button"
            aria-label="Open command menu"
            onClick={openPalette}
          >
            <CommandIcon size={17} />
            <span>Command</span>
          </button>
        </header>
        <div className="ndw-content">
          <Suspense fallback={<LoadingView />}>
            <MailCommandsContext.Provider value={inboxCommands}>
              {path === "/crm" && !search ? <Redirect to={staffHome} replace /> : children ??
                {
                  "/crm/team": <TeamWorkspace userId={email} />,
                  "/crm/outbox": <MailOutbox email={email} />,
                  "/crm/texts": <TextWorkspace userId={email} />,
                  "/crm/shared-drafts": <SharedDraftPage userId={email} />,
                  "/crm/mailboxes": <StaffMailboxes userId={email} />,
                  "/crm/calendar": <WorkspaceCalendar userId={email} />,
                  "/crm/mail-preferences": <MailSettings userId={email} appearance={appearance} />,
                }[path] ?? (
                  <LeadInbox
                    userId={email}
                    view={
                      view === "sent" || view === "contacts" ? view : "inbox"
                    }
                  />
                )}
            </MailCommandsContext.Provider>
          </Suspense>
        </div>
      </div>
      {personalMail && <div id="workspace-mail-context" />}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="ndw-sidebar ndw-drawer"
          aria-describedby={undefined}
        >
          <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>
      <Dialog open={palette} onOpenChange={setPalette}>
        <DialogContent className="ndw-palette" data-mail-theme={appearance.resolved} aria-describedby={undefined}>
          <DialogTitle className="sr-only">Command menu</DialogTitle>
          <Command label="Command menu">
            <div className="ndw-command-heading"><Zap size={13} /> Command</div>
            <CommandInput placeholder="What would you like to do?" />
            <CommandList>
              <CommandEmpty>No matching commands or pages.</CommandEmpty>
              <CommandGroup heading="Actions">
                {[
                  ...inboxCommands.current,
                  { label: "Light mode", execute: () => appearance.change({ theme: "light" }) },
                  { label: "Dark mode", execute: () => appearance.change({ theme: "dark" }) },
                  { label: "Match system theme", execute: () => appearance.change({ theme: "system" }) },
                  { label: "Inbox density", execute: () => navigate("/crm/mail-preferences") },
                  ...(inboxCommands.current.some(
                    (command) => command.label === "Compose email",
                  )
                    ? []
                    : [
                        {
                          label: "Compose email",
                          shortcut: "C",
                          execute: () => navigate(composeFromCurrentPage),
                        },
                      ]),
                ].map((action) => (
                  <CommandItem
                    key={action.label}
                    value={"Action " + action.label}
                    onSelect={() => {
                      setPalette(false);
                      requestAnimationFrame(action.execute);
                    }}
                  >
                    <span>{action.label}</span>
                    {action.shortcut && (
                      <kbd className="ml-auto">{action.shortcut}</kbd>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
              {[
                { name: "Go to", links: mailFolders },
                { name: "Workspace", links: workLinks },
                { name: "Lead inbox splits", links: splits },
                { name: "Channels", links: roomLinks },
                { name: "Sales CRM", links: crmLinks },
                { name: "CRM tools", links: toolLinks },
              ]
                .filter((group) => group.links.length > 0)
                .map((group) => (
                  <CommandGroup key={group.name} heading={group.name}>
                    {group.links.map(({ href, label, icon: Icon }) => (
                      <CommandItem
                        key={href}
                        value={group.name + " " + label}
                        onSelect={() => {
                          setPalette(false);
                          navigate(href);
                        }}
                      >
                        <Icon />
                        <span>{label}</span>
                        {current.href === href && <Check className="ml-auto" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))}
            </CommandList>
            <div className="ndw-palette-footer">
              <span>
                <kbd>
                  <ArrowUp />
                </kbd>
                <kbd>
                  <ArrowDown />
                </kbd>{" "}
                Navigate
              </span>
              <span>
                <kbd>
                  <CornerDownLeft />
                </kbd>{" "}
                Open
              </span>
            </div>
          </Command>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminWorkspace;
