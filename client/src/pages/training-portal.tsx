import { useState, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Award,
  GraduationCap,
  LogOut,
  Home,
  AlertTriangle,
  Loader2,
  Lock,
  FileText,
  Upload,
  AlertCircle,
  Trophy,
  Bell,
  HelpCircle,
  FlaskConical,
  Building2,
  Landmark,
  ClipboardCheck,
  Shield,
  ShieldCheck,
  MapPin,
  Megaphone,
  Calendar,
  ExternalLink,
  ArrowUpRight,
  ArrowRight,
  X,
  UserCheck,
  Check,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CHECKLIST_ITEMS, TRAINING_TRACKS, TrainingModule } from "@shared/training-content";
import {
  PortalShell,
  type PortalNavSection,
  type PortalBreadcrumb,
} from "@/components/portal/portal-shell";
import {
  PortalAvatar,
  PortalChip,
  PortalMetaPill,
  PortalPanel,
  PortalJourneyBar,
  PortalStatStrip,
  PortalTaskRow,
  type JourneyStep,
  type StatItem,
} from "@/components/portal/portal-primitives";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type View =
  | "login"
  | "checklist"
  | "dashboard"
  | "modules"
  | "module-detail"
  | "certificates";

interface Franchisee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  territory?: string;
  checklistComplete: boolean;
  calendlyUrl?: string;
}

const SHORT_TRACK_NAMES: Record<number, string> = {
  1: "Foundations",
  2: "Operations",
  3: "Client Acquisition",
  4: "Property Ops",
  5: "Marketing",
  6: "Compliance",
};

// ─── Demo Mode Engine ─────────────────────────────────────────────────────────

const DEMO_FRANCHISEE: Franchisee = {
  id: "demo-user",
  firstName: "Alex",
  lastName: "Rivera",
  email: "demo@newdawnfranchising.com",
  territory: "El Paso West Territory",
  checklistComplete: true,
  calendlyUrl: "https://calendly.com/dylan-newdawnfranchising",
};

function buildDemoState() {
  const now = new Date().toISOString();
  const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const mkProg = (key: string, status: "in_progress" | "completed", at?: string) => ({
    id: `demo-prog-${key}`,
    franchiseeId: "demo-user",
    moduleKey: key,
    status,
    quizScore: status === "completed" ? 80 : null,
    quizAttempts: status === "completed" ? 1 : 0,
    lastLessonIndex: 0,
    completedAt: at ?? null,
    updatedAt: now,
  });

  return {
    checklist: CHECKLIST_ITEMS.map((ci, i) => ({
      id: `demo-cl-${ci.key}`,
      franchiseeId: "demo-user",
      itemKey: ci.key,
      status: "confirmed",
      notes:
        i === 0
          ? "LexTex LLC registered with Texas Secretary of State"
          : i === 1
            ? "Business account opened at Wells Fargo, El Paso"
            : "",
      confirmedAt: twoWeeksAgo,
      overriddenBy: null,
    })),
    progress: {
      "1.1": mkProg("1.1", "completed", twoWeeksAgo),
      "1.2": mkProg("1.2", "completed", twoWeeksAgo),
      "1.3": mkProg("1.3", "completed", oneWeekAgo),
      "2.1": mkProg("2.1", "completed", oneWeekAgo),
      "2.4": mkProg("2.4", "in_progress"),
    } as Record<string, ReturnType<typeof mkProg>>,
    certificates: [
      {
        id: "demo-cert-1",
        franchiseeId: "demo-user",
        type: "track_1",
        issuedAt: oneWeekAgo,
        verificationId: "DEMO-TRACK1-VERIFY",
      },
    ],
    announcements: [
      {
        id: "demo-ann-1",
        title: "Welcome to the Franchisee Training Academy",
        body: "Explore your training modules, complete quizzes, and earn certificates at your own pace. Your dedicated territory manager is here to support you every step of the way.",
        isUrgent: false,
        publishedAt: twoWeeksAgo,
      },
    ],
    acknowledgedDisclaimers: [] as string[],
  };
}

let _isDemoMode = false;
let _demoState: ReturnType<typeof buildDemoState> | null = null;

function enableDemoMode() {
  _isDemoMode = true;
  _demoState = buildDemoState();
}

function disableDemoMode() {
  _isDemoMode = false;
  _demoState = null;
}

function handleDemoRequest(path: string, opts?: RequestInit): unknown {
  const method = (opts?.method ?? "GET").toUpperCase();
  const body: Record<string, any> = opts?.body ? JSON.parse(opts.body as string) : {};
  const ds = _demoState!;

  if (path === "/me") return DEMO_FRANCHISEE;
  if (path === "/logout") return {};
  if (path === "/login") return { franchisee: DEMO_FRANCHISEE };

  if (path === "/checklist") return ds.checklist;
  if (path.startsWith("/checklist/") && method === "PUT") {
    const key = path.split("/")[2];
    const item = ds.checklist.find((i) => i.itemKey === key);
    if (item) {
      item.status = body.status ?? "confirmed";
      item.notes = body.notes ?? "";
    }
    return {};
  }

  if (path === "/training/tracks") {
    return TRAINING_TRACKS.map((track) => ({
      number: track.number,
      title: track.title,
      subtitle: track.subtitle,
      showDisclaimer: track.showDisclaimer ?? false,
      disclaimerBanner: track.disclaimerBanner,
      modules: track.modules.map((mod) => ({
        key: mod.key,
        track: mod.track,
        title: mod.title,
        description: mod.description,
        passMark: mod.passMark,
        requiresDisclaimerAck: mod.requiresDisclaimerAck,
        progress: ds.progress[mod.key] ?? null,
      })),
    }));
  }

  if (path.startsWith("/training/module/")) {
    const key = path.replace("/training/module/", "");
    const track = TRAINING_TRACKS.find((t) => t.modules.some((m) => m.key === key));
    const module = track?.modules.find((m) => m.key === key);
    if (!module) throw { error: "not_found" };
    return { module, progress: ds.progress[key] ?? null };
  }

  if (path.startsWith("/training/progress/") && method === "POST") {
    const key = path.replace("/training/progress/", "");
    const status = body.status ?? "in_progress";
    if (!ds.progress[key]) {
      ds.progress[key] = {
        id: `demo-prog-${key}`,
        franchiseeId: "demo-user",
        moduleKey: key,
        status,
        quizScore: null,
        quizAttempts: 0,
        lastLessonIndex: 0,
        completedAt: null,
        updatedAt: new Date().toISOString(),
      };
    } else if (status === "in_progress" && ds.progress[key].status !== "completed") {
      ds.progress[key].status = status;
    }
    return {};
  }

  if (path.startsWith("/training/quiz/") && method === "POST") {
    const key = path.replace("/training/quiz/", "");
    const track = TRAINING_TRACKS.find((t) => t.modules.some((m) => m.key === key));
    const module = track?.modules.find((m) => m.key === key);
    if (!module) return { score: 0, passed: false, correct: 0, total: 0, passMark: 80 };
    const answers: Record<string, number> = body.answers ?? {};
    let correct = 0;
    module.quiz.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct++;
    });
    const total = module.quiz.length;
    const score = Math.round((correct / total) * 100);
    const passMark = module.passMark ?? 80;
    const passed = score >= passMark;
    const alreadyPassed = ds.progress[key]?.status === "completed";
    if (passed && !alreadyPassed) {
      ds.progress[key] = {
        id: `demo-prog-${key}`,
        franchiseeId: "demo-user",
        moduleKey: key,
        status: "completed",
        quizScore: score,
        quizAttempts: (ds.progress[key]?.quizAttempts ?? 0) + 1,
        lastLessonIndex: 0,
        completedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const allDone = track!.modules.every((m) => ds.progress[m.key]?.status === "completed");
      if (allDone) {
        const certType = `track_${track!.number}`;
        if (!ds.certificates.some((c) => c.type === certType)) {
          ds.certificates.push({
            id: `demo-cert-${track!.number}`,
            franchiseeId: "demo-user",
            type: certType,
            issuedAt: new Date().toISOString(),
            verificationId: `DEMO-${certType.toUpperCase()}-${Date.now()}`,
          });
        }
      }
    }
    return { score, passed, correct, total, passMark, alreadyPassed };
  }

  if (path === "/certificates") return ds.certificates;
  if (path === "/announcements") return ds.announcements;
  if (path.includes("/announcements/")) {
    const parts = path.split("/");
    const annId = parts[2];
    if (annId) {
      ds.announcements = ds.announcements.filter((a) => a.id !== annId);
    }
    return {};
  }
  if (path === "/disclaimer/status") return { acknowledged: ds.acknowledgedDisclaimers };
  if (path === "/disclaimer/acknowledge" && method === "POST") {
    const type = body.disclaimerType;
    if (type && !ds.acknowledgedDisclaimers.includes(type)) {
      ds.acknowledgedDisclaimers.push(type);
    }
    return {};
  }
  return {};
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function api<T = unknown>(path: string, opts?: RequestInit): Promise<T> {
  if (_isDemoMode) return handleDemoRequest(path, opts) as T;
  const res = await fetch(`/api/franchisee${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw data;
  return data as T;
}

// ─── Checklist Icon Map ───────────────────────────────────────────────────────

const CHECKLIST_ICON_MAP: Record<string, LucideIcon> = {
  building: Building2,
  banknote: Landmark,
  "file-check": ClipboardCheck,
  award: Award,
  shield: Shield,
  "shield-check": ShieldCheck,
  "map-pin": MapPin,
};

// ─── Checklist View ───────────────────────────────────────────────────────────

function ChecklistView({
  onComplete,
}: {
  franchisee: Franchisee;
  onComplete: () => void;
}) {
  const qc = useQueryClient();
  const { data: checklistItems = [], isLoading } = useQuery({
    queryKey: ["checklist"],
    queryFn: () => api<any[]>("/checklist"),
  });

  const [expanded, setExpanded] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedNoticeKey, setSavedNoticeKey] = useState<string | null>(null);
  const [showComplete, setShowComplete] = useState(false);

  const confirmedCount = checklistItems.filter((i) => i.status === "confirmed").length;
  const allConfirmed = confirmedCount === CHECKLIST_ITEMS.length && confirmedCount > 0;
  const pct = Math.round((confirmedCount / CHECKLIST_ITEMS.length) * 100);

  const markConfirmed = async (key: string) => {
    setSavingKey(key);
    setSavedNoticeKey(null);
    try {
      const itemNotes = notes[key] ?? checklistItems.find((i) => i.itemKey === key)?.notes ?? "";
      await api(`/checklist/${key}`, {
        method: "PUT",
        body: JSON.stringify({ status: "confirmed", notes: itemNotes }),
      });
      await qc.invalidateQueries({ queryKey: ["checklist"] });
      setSavedNoticeKey(key);
      const nextConfirmed = checklistItems.filter(
        (i) => i.status === "confirmed" || i.itemKey === key,
      ).length;
      if (nextConfirmed >= CHECKLIST_ITEMS.length) {
        setTimeout(() => setShowComplete(true), 250);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingKey(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="size-5 animate-spin text-[#707277]" />
      </div>
    );
  }

  if (showComplete) {
    return (
      <div className="mx-auto max-w-[540px] py-12">
        <PortalPanel className="text-center" bodyClassName="px-8 py-10">
          <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full bg-[#e7f9f0] text-[#06764c] ring-1 ring-inset ring-[#c8f2dd]">
            <CheckCircle2 className="size-6" strokeWidth={1.7} />
          </div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#101112]">
            Your franchise is ready to launch
          </h2>
          <p className="mt-2 text-[13.5px] text-[#4c4e52]">
            All {CHECKLIST_ITEMS.length} pre-training business setup requirements are confirmed.
          </p>
          <p className="mt-1 text-[13px] text-[#707277]">
            Your training modules are now unlocked. Let&apos;s build your business.
          </p>
          <div className="mt-7 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowComplete(false)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-3.5 text-[13px] font-medium text-[#4c4e52] transition-colors hover:bg-[#f7f7f8] hover:text-[#101112]"
            >
              Review checklist
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b]"
            >
              Start Training
              <ArrowRight className="size-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </PortalPanel>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[820px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[#101112]">
            Business Setup Checklist
          </h1>
          <p className="mt-1 text-[13.5px] text-[#707277]">
            Confirm all {CHECKLIST_ITEMS.length} foundational items to unlock your training modules.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <PortalChip tone={allConfirmed ? "green" : "orange"} dot size="md">
            <span className="tabular-nums">
              {confirmedCount}/{CHECKLIST_ITEMS.length} confirmed ({pct}%)
            </span>
          </PortalChip>
        </div>
      </div>

      {/* Slim progress track */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ebecee]">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            allConfirmed ? "bg-[#02ad6e]" : "bg-[#101112]",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      <PortalPanel
        title="Pre-launch requirements"
        meta={`${confirmedCount} of ${CHECKLIST_ITEMS.length} complete`}
        flush
      >
        <div className="divide-y divide-[#ebecee]">
          {CHECKLIST_ITEMS.map((ci, index) => {
            const dbItem = checklistItems.find((i) => i.itemKey === ci.key);
            const isConfirmed = dbItem?.status === "confirmed";
            const isExpanded = expanded === ci.key;
            const isOverridden = !!dbItem?.overriddenBy;
            const Icon = (ci.icon && CHECKLIST_ICON_MAP[ci.icon]) || FileText;
            const currentNotesValue = notes[ci.key] ?? dbItem?.notes ?? "";

            return (
              <div key={ci.key} data-testid={`card-checklist-${ci.key}`}>
                <button
                  type="button"
                  onClick={() => setExpanded(isExpanded ? null : ci.key)}
                  className="flex w-full items-center gap-3.5 px-5 py-4 text-left transition-colors hover:bg-[#fafafb]"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-[18px] shrink-0 items-center justify-center rounded-full transition-colors",
                      isConfirmed
                        ? "bg-[#02ad6e] text-white"
                        : "border border-[#cfd2d7] bg-white",
                    )}
                  >
                    {isConfirmed && <Check className="size-3" strokeWidth={2.75} />}
                  </span>

                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                    <Icon className="size-4" strokeWidth={1.7} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#898a8d] tabular-nums">
                        Step {index + 1}
                      </span>
                      {dbItem?.notes && !isExpanded && (
                        <span className="hidden sm:inline-block truncate text-[11.5px] text-[#898a8d]">
                          · {dbItem.notes}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13.5px] font-medium text-[#101112] leading-snug">
                      {ci.title}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {isConfirmed ? (
                      <PortalChip tone="green" dot>
                        {isOverridden ? "Admin confirmed" : "Confirmed"}
                      </PortalChip>
                    ) : (
                      <PortalChip tone="grey">Pending</PortalChip>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="size-4 text-[#898a8d]" strokeWidth={1.7} />
                    ) : (
                      <ChevronDown className="size-4 text-[#898a8d]" strokeWidth={1.7} />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-[#ebecee] bg-[#fafafb] px-5 py-5 pl-5 sm:pl-[68px] space-y-4">
                    <p className="text-[13.5px] text-[#4c4e52] leading-relaxed">{ci.description}</p>

                    {ci.warning && (
                      <div className="flex items-start gap-2.5 rounded-lg border border-[#fde5a2] bg-[#fffcf2] px-3.5 py-2.5 text-[13px] text-[#8a5300]">
                        <AlertTriangle className="size-4 shrink-0 mt-0.5 text-[#cf8300]" strokeWidth={1.7} />
                        <span>{ci.warning}</span>
                      </div>
                    )}

                    {ci.extra && (
                      <div className="flex items-start gap-2.5 rounded-lg border border-[#d6e5ff] bg-[#edf3ff]/70 px-3.5 py-2.5 text-[12.5px] text-[#1f56bd]">
                        <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={1.7} />
                        <span>{ci.extra}</span>
                      </div>
                    )}

                    {ci.whyItMatters && (
                      <details className="group rounded-lg border border-[#ebecee] bg-white px-3.5 py-2.5 text-[13px]">
                        <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-[#4c4e52] hover:text-[#101112]">
                          <HelpCircle className="size-3.5 text-[#707277]" strokeWidth={1.7} />
                          Why do I need this?
                        </summary>
                        <p className="mt-2 text-[#707277] leading-relaxed pl-5">
                          {ci.whyItMatters}
                        </p>
                      </details>
                    )}

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#4c4e52]">
                        <FileText className="size-3.5 text-[#707277]" strokeWidth={1.7} />
                        {ci.notesLabel || "Notes"}
                      </label>
                      <textarea
                        data-testid={`textarea-checklist-notes-${ci.key}`}
                        rows={2}
                        value={currentNotesValue}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [ci.key]: e.target.value }))
                        }
                        placeholder="Optional reference details, license numbers, or confirmation notes..."
                        className="w-full rounded-lg border border-[#dfe1e5] bg-white px-3 py-2 text-[13px] text-[#101112] placeholder:text-[#898a8d] focus:border-[#101112] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-3 rounded-lg border border-dashed border-[#dfe1e5] bg-white px-4 py-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#f4f5f6] text-[#707277]">
                        <Upload className="size-4" strokeWidth={1.7} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-medium text-[#4c4e52]">
                          {ci.uploadLabel || "Supporting document"}
                        </p>
                        <p className="text-[12px] text-[#898a8d]">
                          Direct uploads coming soon — email documents to{" "}
                          <a
                            href="mailto:franchising@newdawnfranchising.com"
                            className="text-[#4c4e52] underline underline-offset-2 hover:text-[#101112]"
                          >
                            franchising@newdawnfranchising.com
                          </a>
                          .
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {!isConfirmed ? (
                        <button
                          type="button"
                          data-testid={`button-checklist-confirm-${ci.key}`}
                          onClick={() => markConfirmed(ci.key)}
                          disabled={savingKey === ci.key}
                          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:opacity-50"
                        >
                          {savingKey === ci.key ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="size-3.5" strokeWidth={1.8} />
                          )}
                          Mark as Complete
                        </button>
                      ) : (
                        <div className="flex w-full flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#06764c]">
                            <CheckCircle2 className="size-4" strokeWidth={1.7} />
                            {isOverridden
                              ? "Confirmed by administrator"
                              : savedNoticeKey === ci.key
                                ? "Notes saved"
                                : "Item confirmed"}
                          </span>
                          {!isOverridden && notes[ci.key] !== undefined && notes[ci.key] !== (dbItem?.notes ?? "") && (
                            <button
                              type="button"
                              onClick={() => markConfirmed(ci.key)}
                              disabled={savingKey === ci.key}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#101112] px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:opacity-50"
                            >
                              {savingKey === ci.key && <Loader2 className="size-3 animate-spin" />}
                              Save notes
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PortalPanel>

      {allConfirmed && (
        <div className="flex items-center justify-between rounded-xl border border-[#c8f2dd] bg-[#e7f9f0]/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-5 text-[#06764c] shrink-0" strokeWidth={1.7} />
            <div>
              <p className="text-[13.5px] font-medium text-[#101112]">
                All setup requirements are confirmed
              </p>
              <p className="text-[12.5px] text-[#4c4e52]">
                Your full franchisee training curriculum is unlocked.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b]"
          >
            Continue to Overview
            <ArrowRight className="size-3.5" strokeWidth={1.8} />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Module List View ─────────────────────────────────────────────────────────

function ModulesView({
  selectedTrack,
  onSelectTrack,
  onSelectModule,
}: {
  selectedTrack: number | null;
  onSelectTrack: (trackNumber: number | null) => void;
  onSelectModule: (moduleKey: string) => void;
}) {
  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ["training-tracks"],
    queryFn: () => api<any[]>("/training/tracks"),
  });

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="size-5 animate-spin text-[#707277]" />
      </div>
    );
  }

  const totalModules = tracks.reduce((acc: number, t: any) => acc + t.modules.length, 0);
  const completedModules = tracks.reduce(
    (acc: number, t: any) =>
      acc + t.modules.filter((m: any) => m.progress?.status === "completed").length,
    0,
  );
  const overallPct = totalModules ? Math.round((completedModules / totalModules) * 100) : 0;

  const visibleTracks = selectedTrack
    ? tracks.filter((t: any) => t.number === selectedTrack)
    : tracks;

  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[#101112]">
            Training Modules
          </h1>
          <p className="mt-1 text-[13.5px] text-[#707277] tabular-nums">
            {completedModules} of {totalModules} modules completed · {overallPct}% overall progress
          </p>
        </div>
        <div className="w-full sm:w-52">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ebecee]">
            <div
              className="h-full rounded-full bg-[#101112] transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Track filter bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectTrack(null)}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium transition-colors",
            selectedTrack === null
              ? "bg-[#101112] text-white"
              : "border border-[#ebecee] bg-white text-[#4c4e52] hover:bg-[#f7f7f8] hover:text-[#101112]",
          )}
        >
          All Tracks
          <span
            className={cn(
              "text-[11px] tabular-nums",
              selectedTrack === null ? "text-white/70" : "text-[#898a8d]",
            )}
          >
            {tracks.length}
          </span>
        </button>

        {tracks.map((track: any) => {
          const doneCount = track.modules.filter(
            (m: any) => m.progress?.status === "completed",
          ).length;
          const hasInProg = track.modules.some(
            (m: any) => m.progress?.status === "in_progress",
          );
          const isComplete = doneCount === track.modules.length && track.modules.length > 0;
          const isActive = selectedTrack === track.number;
          const dotColor = isComplete
            ? "bg-[#02ad6e]"
            : doneCount > 0 || hasInProg
              ? "bg-[#f97316]"
              : "bg-[#cfd2d7]";

          return (
            <button
              key={track.number}
              type="button"
              onClick={() => onSelectTrack(isActive ? null : track.number)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors",
                isActive
                  ? "bg-[#101112] text-white"
                  : "border border-[#ebecee] bg-white text-[#4c4e52] hover:bg-[#f7f7f8] hover:text-[#101112]",
              )}
            >
              <span aria-hidden className={cn("size-1.5 rounded-full", dotColor)} />
              <span>Track {track.number}</span>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  isActive ? "text-white/70" : "text-[#898a8d]",
                )}
              >
                {doneCount}/{track.modules.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Track panels */}
      <div className="space-y-5">
        {visibleTracks.map((track: any) => {
          const trackIndex = tracks.findIndex((t: any) => t.number === track.number);
          const prevTrackComplete =
            trackIndex === 0 ||
            tracks[trackIndex - 1].modules.every(
              (m: any) => m.progress?.status === "completed",
            );
          const trackComplete = track.modules.every(
            (m: any) => m.progress?.status === "completed",
          );
          const trackModsDone = track.modules.filter(
            (m: any) => m.progress?.status === "completed",
          ).length;
          const trackInProgress =
            !trackComplete &&
            (trackModsDone > 0 ||
              track.modules.some((m: any) => m.progress?.status === "in_progress"));
          const trackPct = track.modules.length
            ? Math.round((trackModsDone / track.modules.length) * 100)
            : 0;

          return (
            <PortalPanel key={track.number} flush>
              {/* Track header */}
              <div className="border-b border-[#ebecee] bg-[#fafafb] px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">
                        Track {track.number}
                      </span>
                      {trackComplete ? (
                        <PortalChip tone="green" dot>
                          Completed
                        </PortalChip>
                      ) : !prevTrackComplete ? (
                        <PortalChip tone="grey" icon={Lock}>
                          Locked
                        </PortalChip>
                      ) : trackInProgress ? (
                        <PortalChip tone="orange" dot>
                          In Progress
                        </PortalChip>
                      ) : (
                        <PortalChip tone="blue" dot>
                          Unlocked
                        </PortalChip>
                      )}
                    </div>
                    <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.015em] text-[#101112]">
                      {track.title}
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-[#707277]">{track.subtitle}</p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-[12.5px] font-medium text-[#4c4e52] tabular-nums">
                      {trackModsDone}/{track.modules.length} modules
                    </span>
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#e5e7eb]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          trackComplete
                            ? "bg-[#02ad6e]"
                            : trackInProgress
                              ? "bg-[#f97316]"
                              : "bg-[#101112]",
                        )}
                        style={{ width: `${trackPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {track.showDisclaimer && track.disclaimerBanner && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#fde5a2] bg-[#fffcf2] px-3 py-2 text-[12px] text-[#8a5300]">
                    <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-[#cf8300]" strokeWidth={1.7} />
                    <span>{track.disclaimerBanner}</span>
                  </div>
                )}
              </div>

              {/* Module rows */}
              <div className="divide-y divide-[#ebecee]">
                {track.modules.map((mod: any, modIndex: number) => {
                  const prevModComplete =
                    modIndex === 0 ||
                    track.modules[modIndex - 1].progress?.status === "completed";
                  const isComplete = mod.progress?.status === "completed";
                  const isInProgress = mod.progress?.status === "in_progress";
                  const isLocked = !prevTrackComplete || !prevModComplete;

                  return (
                    <button
                      key={mod.key}
                      type="button"
                      data-testid={`button-module-${mod.key}`}
                      onClick={() => !isLocked && onSelectModule(mod.key)}
                      disabled={isLocked}
                      className={cn(
                        "flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors",
                        isLocked
                          ? "cursor-not-allowed opacity-60"
                          : "cursor-pointer hover:bg-[#fafafb]",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold tabular-nums",
                          isComplete
                            ? "bg-[#e7f9f0] text-[#06764c] ring-1 ring-inset ring-[#c8f2dd]"
                            : isInProgress
                              ? "bg-[#fff0e5] text-[#a44106] ring-1 ring-inset ring-[#fdddc4]"
                              : isLocked
                                ? "bg-[#f4f5f6] text-[#898a8d]"
                                : "bg-[#f4f5f6] text-[#4c4e52] ring-1 ring-inset ring-[#e8e9ec]",
                        )}
                      >
                        {isComplete ? (
                          <Check className="size-3.5" strokeWidth={2.5} />
                        ) : isLocked ? (
                          <Lock className="size-3.5" strokeWidth={1.7} />
                        ) : (
                          mod.key
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-medium text-[#101112]">
                            {mod.title}
                          </span>
                          <span className="text-[11.5px] text-[#898a8d] tabular-nums">
                            Module {mod.key}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12.5px] text-[#707277] truncate">
                          {mod.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="hidden sm:inline-block text-[12px] text-[#898a8d] tabular-nums">
                          {mod.progress?.quizScore != null
                            ? `Score ${mod.progress.quizScore}%`
                            : `Pass ${mod.passMark}%`}
                        </span>

                        {isComplete ? (
                          <PortalChip tone="green" dot>
                            Completed
                          </PortalChip>
                        ) : isInProgress ? (
                          <PortalChip tone="orange" dot>
                            In Progress
                          </PortalChip>
                        ) : isLocked ? (
                          <PortalChip tone="grey">Locked</PortalChip>
                        ) : (
                          <PortalChip tone="grey">Start</PortalChip>
                        )}

                        {!isLocked && (
                          <ChevronRight className="size-4 text-[#898a8d]" strokeWidth={1.7} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </PortalPanel>
          );
        })}
      </div>
    </div>
  );
}

// ─── Module Detail & Quiz View ────────────────────────────────────────────────

function ModuleDetailView({
  moduleKey,
  onBack,
  onComplete,
}: {
  moduleKey: string;
  onBack: () => void;
  onComplete: () => void;
}) {
  const qc = useQueryClient();
  const [lessonIndex, setLessonIndex] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<any>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [disclaimerAcked, setDisclaimerAcked] = useState(false);
  const [ackLoading, setAckLoading] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["module", moduleKey],
    queryFn: () =>
      api<{ module: TrainingModule; progress: any }>(`/training/module/${moduleKey}`),
  });

  const { data: disclaimerStatus } = useQuery({
    queryKey: ["disclaimer-status"],
    queryFn: () => api<{ acknowledged: string[] }>("/disclaimer/status"),
  });

  useEffect(() => {
    setLessonIndex(0);
    setShowQuiz(false);
    setQuizAnswers({});
    setQuizResult(null);
  }, [moduleKey]);

  const markProgress = useCallback(
    async (status: string) => {
      try {
        await api(`/training/progress/${moduleKey}`, {
          method: "POST",
          body: JSON.stringify({ status }),
        });
      } catch {}
    },
    [moduleKey],
  );

  useEffect(() => {
    markProgress("in_progress");
  }, [markProgress]);

  const submitQuiz = async () => {
    setSubmittingQuiz(true);
    try {
      const result = await api<any>(`/training/quiz/${moduleKey}`, {
        method: "POST",
        body: JSON.stringify({ answers: quizAnswers }),
      });
      setQuizResult(result);
      if (result.passed) {
        await qc.invalidateQueries({ queryKey: ["training-tracks"] });
        await qc.invalidateQueries({ queryKey: ["module", moduleKey] });
        await qc.invalidateQueries({ queryKey: ["certificates"] });
      }
    } catch (err: any) {
      setQuizResult({ error: err.message || "Failed to submit quiz" });
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const acknowledgeDisclaimer = async (type: string) => {
    setAckLoading(true);
    try {
      await api("/disclaimer/acknowledge", {
        method: "POST",
        body: JSON.stringify({ disclaimerType: type }),
      });
      await qc.invalidateQueries({ queryKey: ["disclaimer-status"] });
      setDisclaimerAcked(true);
    } catch {}
    setAckLoading(false);
  };

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Loader2 className="size-5 animate-spin text-[#707277]" />
      </div>
    );
  }

  if (error || !data) {
    const err = error as any;
    if (err?.error === "module_locked" || err?.error === "track_locked") {
      return (
        <div className="mx-auto max-w-[520px] py-12">
          <PortalPanel className="text-center" bodyClassName="px-8 py-10">
            <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl border border-[#ebecee] bg-[#f7f7f8] text-[#707277]">
              <Lock className="size-5" strokeWidth={1.7} />
            </div>
            <h2 className="text-[18px] font-semibold text-[#101112]">Module Locked</h2>
            <p className="mt-1.5 text-[13.5px] text-[#707277]">
              Complete the preceding modules in sequence to unlock this module.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-4 text-[13px] font-medium text-[#101112] hover:bg-[#f7f7f8]"
            >
              <ChevronLeft className="size-4" strokeWidth={1.7} />
              Back to Modules
            </button>
          </PortalPanel>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-[520px] py-12">
        <PortalPanel className="text-center" bodyClassName="px-8 py-10">
          <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl border border-[#ffd9d9] bg-[#ffefef] text-[#b42323]">
            <AlertCircle className="size-5" strokeWidth={1.7} />
          </div>
          <p className="text-[14px] font-medium text-[#101112]">Failed to load module</p>
          <p className="mt-1 text-[13px] text-[#707277]">Please try again or return to the module list.</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-4 text-[13px] font-medium text-[#101112] hover:bg-[#f7f7f8]"
          >
            <ChevronLeft className="size-4" strokeWidth={1.7} />
            Back
          </button>
        </PortalPanel>
      </div>
    );
  }

  const { module, progress } = data;
  const requiresAck = module.requiresDisclaimerAck;
  const hasAcked = disclaimerStatus?.acknowledged?.includes(requiresAck ?? "") ?? false;
  const alreadyPassed = progress?.status === "completed";

  // Disclaimer acknowledgement gate
  if (requiresAck && !hasAcked && !disclaimerAcked) {
    const disclaimerTexts: Record<string, { title: string; text: string }> = {
      e2_visa_module: {
        title: "Important: General Business Education Only",
        text: "New Dawn Franchising and its franchisees are not immigration attorneys and cannot provide immigration legal advice. Nothing in this training constitutes legal advice. The information in this module is provided for general business education purposes only. For all questions about your E-2 visa application, renewal, consulate interview, eligibility, or any immigration legal matter, you must consult a qualified licensed immigration attorney.",
      },
      compliance_acknowledgement: {
        title: "Compliance Acknowledgement",
        text: "I understand that as a New Dawn Franchising franchisee I am not an immigration attorney, real estate attorney, or legal professional of any kind. I will not provide immigration legal advice, visa application guidance, eviction legal strategy, or any legal interpretation to homeowners, tenants, or any other party. I will always direct parties to a qualified licensed attorney for any legal questions. I understand that failure to comply may result in termination of my franchise agreement.",
      },
    };
    const dt = disclaimerTexts[requiresAck] ?? {
      title: "Acknowledgement Required",
      text: "Please read and acknowledge before proceeding.",
    };

    return (
      <div className="mx-auto max-w-[600px] space-y-5 py-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-[#707277] transition-colors hover:text-[#101112]"
        >
          <ChevronLeft className="size-4" strokeWidth={1.7} />
          Back to Modules
        </button>

        <div className="rounded-xl border border-[#fde5a2] bg-[#fffcf2] p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#fff6dc] text-[#cf8300] ring-1 ring-inset ring-[#fde5a2]">
              <AlertTriangle className="size-4.5" strokeWidth={1.7} />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8a5300]">
                Required Acknowledgement · Module {module.key}
              </span>
              <h2 className="text-[17px] font-semibold text-[#101112]">{dt.title}</h2>
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#4c4e52]">{dt.text}</p>

          <button
            type="button"
            onClick={() => acknowledgeDisclaimer(requiresAck)}
            disabled={ackLoading}
            className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#101112] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:opacity-50"
          >
            {ackLoading && <Loader2 className="size-4 animate-spin" />}
            I understand and agree — Continue to Module
          </button>
        </div>
      </div>
    );
  }

  const currentLesson = module.lessons[lessonIndex];
  const isLastLesson = lessonIndex === module.lessons.length - 1;
  const progressPct = Math.round(((lessonIndex + 1) / module.lessons.length) * 100);

  if (showQuiz) {
    const answeredCount = Object.keys(quizAnswers).length;
    return (
      <div className="mx-auto max-w-[740px] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowQuiz(false)}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#707277] transition-colors hover:text-[#101112]"
          >
            <ChevronLeft className="size-4" strokeWidth={1.7} />
            Back to Lessons
          </button>
          <PortalChip tone="grey" size="md">
            <span className="tabular-nums">{module.passMark}% pass mark</span>
          </PortalChip>
        </div>

        <div>
          <p className="text-[12px] font-medium text-[#898a8d] tabular-nums">
            Module {module.key} · Knowledge Check
          </p>
          <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em] text-[#101112]">
            {module.title} — Quiz
          </h1>
        </div>

        {quizResult ? (
          <div
            className={cn(
              "rounded-xl border p-7 text-center",
              quizResult.passed
                ? "border-[#c8f2dd] bg-[#e7f9f0]/60"
                : quizResult.error
                  ? "border-[#ffd9d9] bg-[#ffefef]/70"
                  : "border-[#fdddc4] bg-[#fff0e5]/60",
            )}
          >
            {quizResult.error ? (
              <>
                <AlertCircle className="mx-auto mb-3 size-8 text-[#b42323]" strokeWidth={1.7} />
                <p className="text-[14px] font-medium text-[#b42323]">{quizResult.error}</p>
              </>
            ) : quizResult.passed ? (
              <>
                <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[#e7f9f0] text-[#06764c] ring-1 ring-inset ring-[#c8f2dd]">
                  <Trophy className="size-6" strokeWidth={1.7} />
                </div>
                <h3 className="text-[19px] font-semibold text-[#101112]">
                  {quizResult.alreadyPassed ? "Module already completed" : "Module passed"}
                </h3>
                <p className="mt-1 text-[14px] font-medium text-[#06764c] tabular-nums">
                  Score: {quizResult.score}% ({quizResult.correct}/{quizResult.total} correct)
                </p>
                <button
                  type="button"
                  onClick={onComplete}
                  className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b]"
                >
                  Continue to Modules
                  <ArrowRight className="size-3.5" strokeWidth={1.8} />
                </button>
              </>
            ) : (
              <>
                <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[#fff0e5] text-[#a44106] ring-1 ring-inset ring-[#fdddc4]">
                  <AlertCircle className="size-6" strokeWidth={1.7} />
                </div>
                <h3 className="text-[18px] font-semibold text-[#101112]">Not quite there yet</h3>
                <p className="mt-1 text-[14px] font-medium text-[#a44106] tabular-nums">
                  Score: {quizResult.score}% (requires {quizResult.passMark}%)
                </p>
                <p className="mt-1.5 text-[13px] text-[#4c4e52]">
                  You answered {quizResult.correct} of {quizResult.total} correctly. Review the lessons and try again.
                </p>
                <div className="mt-6 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setQuizResult(null);
                      setQuizAnswers({});
                      setShowQuiz(false);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-3.5 text-[13px] font-medium text-[#4c4e52] hover:bg-[#f7f7f8] hover:text-[#101112]"
                  >
                    Review Lessons
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizResult(null);
                      setQuizAnswers({});
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white hover:bg-[#26282b]"
                  >
                    Retry Quiz
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {module.quiz.map((q, qi) => (
              <PortalPanel key={q.id} bodyClassName="p-5">
                <p className="text-[14.5px] font-medium text-[#101112] leading-snug mb-3.5">
                  <span className="mr-2 text-[12px] font-semibold text-[#898a8d] tabular-nums">
                    Q{qi + 1}
                  </span>
                  {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, oi) => {
                    const selected = quizAnswers[q.id] === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        data-testid={`button-quiz-option-${q.id}-${oi}`}
                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left text-[13.5px] transition-colors",
                          selected
                            ? "border-[#101112] bg-[#f7f7f8] text-[#101112] font-medium"
                            : "border-[#ebecee] bg-white text-[#4c4e52] hover:border-[#cfd2d7] hover:bg-[#fafafb]",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                            selected
                              ? "border-[#101112] bg-[#101112]"
                              : "border-[#cfd2d7] bg-white",
                          )}
                        >
                          {selected && <span className="size-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </PortalPanel>
            ))}

            <button
              type="button"
              data-testid="button-submit-quiz"
              onClick={submitQuiz}
              disabled={submittingQuiz || answeredCount < module.quiz.length}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#101112] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submittingQuiz && <Loader2 className="size-4 animate-spin" />}
              <span className="tabular-nums">
                Submit Quiz ({answeredCount}/{module.quiz.length} answered)
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[740px] space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#707277] transition-colors hover:text-[#101112]"
          >
            <ChevronLeft className="size-4" strokeWidth={1.7} />
            All Modules
          </button>
          <div className="flex items-center gap-2">
            <PortalChip tone="grey">Module {module.key}</PortalChip>
            {alreadyPassed && (
              <PortalChip tone="green" dot>
                Completed{progress?.quizScore != null ? ` · ${progress.quizScore}%` : ""}
              </PortalChip>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[#101112]">
            {module.title}
          </h1>
          <p className="mt-1 text-[13.5px] text-[#707277]">{module.description}</p>
        </div>
      </div>

      {/* Lesson Stepper + Progress */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[12px] text-[#707277] tabular-nums">
          <span>
            Lesson {lessonIndex + 1} of {module.lessons.length}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ebecee]">
          <div
            className="h-full rounded-full bg-[#101112] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {module.lessons.map((lesson, idx) => {
            const isCurrent = idx === lessonIndex;
            const isVisited = idx < lessonIndex;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setLessonIndex(idx)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors",
                  isCurrent
                    ? "bg-[#101112] text-white"
                    : isVisited
                      ? "bg-[#f4f5f6] text-[#101112] hover:bg-[#ebecee]"
                      : "border border-[#ebecee] bg-white text-[#707277] hover:bg-[#f7f7f8] hover:text-[#101112]",
                )}
              >
                <span className="tabular-nums">{idx + 1}.</span>
                <span className="max-w-[160px] truncate">{lesson.title}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowQuiz(true)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#ebecee] bg-white px-2.5 text-[12px] font-medium text-[#4c4e52] transition-colors hover:bg-[#f7f7f8] hover:text-[#101112]"
          >
            Quiz
          </button>
        </div>
      </div>

      {/* Compliance notice for tracks 2 & 6 */}
      {(module.key.startsWith("2.") || module.key.startsWith("6.")) && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#fde5a2] bg-[#fffcf2] px-3.5 py-2.5 text-[12.5px] text-[#8a5300]">
          <AlertTriangle className="size-4 shrink-0 mt-0.5 text-[#cf8300]" strokeWidth={1.7} />
          <span>
            You are not an immigration attorney or legal professional. Always refer immigration and legal questions to a qualified licensed attorney.
          </span>
        </div>
      )}

      {/* Editorial lesson body */}
      <PortalPanel bodyClassName="px-6 py-6 sm:px-7 sm:py-7">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#ebecee] pb-4">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#101112]">
            {currentLesson.title}
          </h2>
          <span className="shrink-0 text-[12px] text-[#898a8d] tabular-nums">
            {lessonIndex + 1}/{module.lessons.length}
          </span>
        </div>

        {currentLesson.disclaimer && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#d6e5ff] bg-[#edf3ff]/60 px-3.5 py-2.5 text-[12.5px] text-[#1f56bd]">
            <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={1.7} />
            <span>{currentLesson.disclaimer}</span>
          </div>
        )}

        <div className="space-y-2.5 text-[14.5px] leading-[1.7] text-[#3b3d41]">
          {currentLesson.content.split("\n").map((line, i) => {
            if (!line.trim()) return <div key={i} className="h-1.5" />;
            const isBullet = line.startsWith("•") || line.startsWith("-");
            const isNumbered = /^\d+\./.test(line);
            if (isBullet) {
              return (
                <p key={i} className="pl-4 text-[14px] leading-[1.65] text-[#4c4e52]">
                  {line}
                </p>
              );
            }
            if (isNumbered) {
              return (
                <p key={i} className="pl-4 text-[14px] font-medium leading-[1.65] text-[#101112]">
                  {line}
                </p>
              );
            }
            if (line.endsWith(":") || (line.startsWith("**") && line.endsWith("**"))) {
              return (
                <p key={i} className="pt-2 text-[14px] font-semibold text-[#101112]">
                  {line.replace(/\*\*/g, "")}
                </p>
              );
            }
            return <p key={i}>{line}</p>;
          })}
        </div>
      </PortalPanel>

      {/* Resources */}
      {module.resources.length > 0 && lessonIndex === 0 && (
        <PortalPanel title="Module Resources" meta={`${module.resources.length} files`} flush>
          <div className="divide-y divide-[#ebecee]">
            {module.resources.map((r, ri) => (
              <div key={ri} className="flex items-center gap-3 px-5 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                  <FileText className="size-4" strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-[#101112] truncate">{r.title}</p>
                  <p className="text-[12px] text-[#707277] truncate">{r.description}</p>
                </div>
                <PortalChip tone="grey">{r.type.toUpperCase()}</PortalChip>
              </div>
            ))}
          </div>
        </PortalPanel>
      )}

      {/* Footer navigation */}
      <div className="flex items-center justify-between gap-3 border-t border-[#ebecee] pt-4">
        <button
          type="button"
          onClick={() => setLessonIndex((i) => Math.max(0, i - 1))}
          disabled={lessonIndex === 0}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-4 text-[13.5px] font-medium text-[#4c4e52] transition-colors hover:bg-[#f7f7f8] hover:text-[#101112] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="size-4" strokeWidth={1.7} />
          Previous
        </button>

        {isLastLesson ? (
          <button
            type="button"
            data-testid="button-start-quiz"
            onClick={() => setShowQuiz(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#101112] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b]"
          >
            {alreadyPassed ? "Review Quiz" : "Take Quiz"}
            <ArrowRight className="size-4" strokeWidth={1.8} />
          </button>
        ) : (
          <button
            type="button"
            data-testid="button-next-lesson"
            onClick={() => setLessonIndex((i) => i + 1)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#101112] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b]"
          >
            Next Lesson
            <ArrowRight className="size-4" strokeWidth={1.8} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Overview / Dashboard View ────────────────────────────────────────────────

function DashboardView({
  franchisee,
  onNavigate,
}: {
  franchisee: Franchisee;
  onNavigate: (v: View, extra?: string) => void;
}) {
  const qc = useQueryClient();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const { data: tracks = [] } = useQuery({
    queryKey: ["training-tracks"],
    queryFn: () => api<any[]>("/training/tracks"),
  });

  const { data: checklistItems = [] } = useQuery({
    queryKey: ["checklist"],
    queryFn: () => api<any[]>("/checklist"),
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ["certificates"],
    queryFn: () => api<any[]>("/certificates"),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => api<any[]>("/announcements"),
  });

  const confirmedChecklist = checklistItems.length
    ? checklistItems.filter((i: any) => i.status === "confirmed").length
    : franchisee.checklistComplete
      ? CHECKLIST_ITEMS.length
      : 0;
  const setupComplete =
    franchisee.checklistComplete || confirmedChecklist >= CHECKLIST_ITEMS.length;

  const totalModules = tracks.reduce((a: number, t: any) => a + t.modules.length, 0);
  const completedModules = tracks.reduce(
    (a: number, t: any) =>
      a + t.modules.filter((m: any) => m.progress?.status === "completed").length,
    0,
  );
  const overallPct = totalModules ? Math.round((completedModules / totalModules) * 100) : 0;

  const completedTracksCount = tracks.filter(
    (t: any) =>
      t.modules.length > 0 &&
      t.modules.every((m: any) => m.progress?.status === "completed"),
  ).length;

  // Next module to work on
  let nextModule: { trackNumber: number; trackTitle: string; module: any } | null = null;
  for (const track of tracks) {
    for (const mod of track.modules) {
      if (mod.progress?.status !== "completed") {
        nextModule = { trackNumber: track.number, trackTitle: track.title, module: mod };
        break;
      }
    }
    if (nextModule) break;
  }

  // Helper for track completion in Launch Journey
  const getTrackStats = (nums: number[]) => {
    const matching = tracks.filter((t: any) => nums.includes(t.number));
    const total = matching.reduce((acc: number, t: any) => acc + t.modules.length, 0);
    const done = matching.reduce(
      (acc: number, t: any) =>
        acc + t.modules.filter((m: any) => m.progress?.status === "completed").length,
      0,
    );
    const inProg = matching.some((t: any) =>
      t.modules.some((m: any) => m.progress?.status === "in_progress"),
    );
    return { total, done, complete: total > 0 && done === total, inProg: done > 0 || inProg };
  };

  const t1 = getTrackStats([1]);
  const t2 = getTrackStats([2]);
  const t3 = getTrackStats([3]);
  const t456 = getTrackStats([4, 5, 6]);
  const allCertified = totalModules > 0 && completedModules === totalModules;

  const journeySteps: JourneyStep[] = [
    {
      id: "setup",
      label: "Business Setup",
      sublabel: `${confirmedChecklist}/${CHECKLIST_ITEMS.length} done`,
      state: setupComplete ? "completed" : "active",
    },
    {
      id: "t1",
      label: "Foundations (T1)",
      sublabel: t1.total ? `${t1.done}/${t1.total} modules` : "3 modules",
      state: t1.complete ? "completed" : setupComplete ? "active" : "upcoming",
    },
    {
      id: "t2",
      label: "Operations (T2)",
      sublabel: t2.complete
        ? `${t2.done}/${t2.total} modules`
        : t1.complete
          ? `${t2.done}/${t2.total} in progress`
          : "Pending",
      state: t2.complete ? "completed" : t1.complete ? "active" : "upcoming",
    },
    {
      id: "t3",
      label: "Leasing (T3)",
      sublabel: t3.complete
        ? `${t3.done}/${t3.total} modules`
        : t2.complete
          ? `${t3.done}/${t3.total} in progress`
          : "Locked",
      state: t3.complete ? "completed" : t2.complete ? "active" : "upcoming",
    },
    {
      id: "t456",
      label: "Growth (T4–T6)",
      sublabel: t456.complete
        ? `${t456.done}/${t456.total} modules`
        : t3.complete
          ? `${t456.done}/${t456.total} in progress`
          : "Pending",
      state: t456.complete ? "completed" : t3.complete ? "active" : "upcoming",
    },
    {
      id: "certified",
      label: "Certified Owner",
      sublabel: allCertified ? "Certified" : `${overallPct}% overall`,
      state: allCertified ? "completed" : "upcoming",
    },
  ];

  const stats: StatItem[] = [
    {
      label: "Modules Completed",
      value: `${completedModules}/${totalModules}`,
      hint: totalModules ? `${totalModules - completedModules} remaining` : "Curriculum loading",
      tone: "blue",
      onClick: () => onNavigate("modules"),
    },
    {
      label: "Overall Progress",
      value: `${overallPct}%`,
      hint: nextModule ? `Up next: Module ${nextModule.module.key}` : "All modules complete",
      tone: overallPct === 100 ? "green" : "orange",
      onClick: () =>
        nextModule ? onNavigate("module-detail", nextModule.module.key) : onNavigate("modules"),
    },
    {
      label: "Tracks Completed",
      value: `${completedTracksCount}/${tracks.length || 6}`,
      hint: `${(tracks.length || 6) - completedTracksCount} tracks remaining`,
      tone: "green",
      onClick: () => onNavigate("modules"),
    },
    {
      label: "Certificates Earned",
      value: certificates.length,
      hint: certificates.length > 0 ? "Verifiable credentials" : "Complete Track 1 to earn",
      tone: "amber",
      onClick: () => onNavigate("certificates"),
    },
  ];

  const activeAnnouncements = Array.isArray(announcements)
    ? announcements.filter((a: any) => !dismissedIds.includes(a.id))
    : [];

  const handleDismissAnnouncement = (id: string) => {
    setDismissedIds((prev) => [...prev, id]);
    api(`/announcements/${id}/read`, { method: "POST" })
      .then(() => qc.invalidateQueries({ queryKey: ["announcements"] }))
      .catch(() => {});
  };

  // Build ordered task rows for left panel (flatten modules with lock status)
  const moduleTasks = useMemo(() => {
    const list: {
      key: string;
      title: string;
      trackNumber: number;
      trackTitle: string;
      done: boolean;
      inProgress: boolean;
      locked: boolean;
      quizScore: number | null;
    }[] = [];

    tracks.forEach((track: any, trackIndex: number) => {
      const prevTrackComplete =
        trackIndex === 0 ||
        tracks[trackIndex - 1].modules.every((m: any) => m.progress?.status === "completed");
      track.modules.forEach((mod: any, modIndex: number) => {
        const prevModComplete =
          modIndex === 0 ||
          track.modules[modIndex - 1].progress?.status === "completed";
        const done = mod.progress?.status === "completed";
        const inProgress = mod.progress?.status === "in_progress";
        const locked = !prevTrackComplete || !prevModComplete;
        list.push({
          key: mod.key,
          title: mod.title,
          trackNumber: track.number,
          trackTitle: SHORT_TRACK_NAMES[track.number] ?? track.title,
          done,
          inProgress,
          locked,
          quizScore: mod.progress?.quizScore ?? null,
        });
      });
    });

    // Prioritize: current unlocked/in-progress modules first, then upcoming, plus up to 2 recent completed for context
    const incomplete = list.filter((m) => !m.done);
    const completed = list.filter((m) => m.done);
    const recentCompleted = completed.slice(-2);
    return [...incomplete.slice(0, 5), ...recentCompleted].slice(0, 7);
  }, [tracks]);

  const marketingUnlocked = setupComplete && t1.complete;

  return (
    <div className="mx-auto max-w-[1060px] space-y-7">
      {/* Greeting Header — Extraordinary aesthetic */}
      <div>
        <div className="flex items-start gap-4">
          <PortalAvatar
            name={`${franchisee.firstName} ${franchisee.lastName}`}
            size="lg"
            tone="ink"
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[#101112] leading-tight">
              Hey, {franchisee.firstName} {franchisee.lastName}
            </h1>
            <p className="mt-1 text-[13.5px] text-[#707277]">
              Here&apos;s an overview of your franchise setup and training progress.
            </p>
          </div>
        </div>

        {/* Inline Metadata Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {franchisee.territory && (
            <PortalMetaPill icon={MapPin} value={franchisee.territory} />
          )}
          <PortalMetaPill
            dotColor={setupComplete ? "green" : "orange"}
            value={
              setupComplete
                ? `Setup ${confirmedChecklist}/${CHECKLIST_ITEMS.length}`
                : `Setup pending (${confirmedChecklist}/${CHECKLIST_ITEMS.length})`
            }
          />
          {nextModule ? (
            <PortalMetaPill
              dotColor="orange"
              label="Next:"
              value={`Module ${nextModule.module.key}`}
            />
          ) : (
            <PortalMetaPill dotColor="green" value="Curriculum complete" />
          )}
          <PortalMetaPill icon={UserCheck} label="Support:" value="Dylan · NDF" />
        </div>
      </div>

      {/* Hairline divider */}
      <div className="border-t border-[#ebecee]" />

      {/* Launch Journey Bar */}
      <PortalJourneyBar
        title="Launch journey"
        rightMeta={
          <span className="tabular-nums">
            {completedModules} of {totalModules} modules · {overallPct}%
          </span>
        }
        steps={journeySteps}
      />

      {/* Ramp-style 4-column metric strip */}
      <PortalStatStrip items={stats} />

      {/* Announcements strip */}
      {activeAnnouncements.length > 0 && (
        <div className="space-y-2.5">
          {activeAnnouncements.map((a: any) => (
            <div
              key={a.id}
              className={cn(
                "flex items-start gap-3 rounded-xl border px-4 py-3.5",
                a.isUrgent
                  ? "border-[#fde5a2] bg-[#fffcf2]"
                  : "border-[#ebecee] bg-[#fafafb]",
              )}
            >
              <div
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                  a.isUrgent
                    ? "bg-[#fff6dc] text-[#cf8300]"
                    : "bg-white text-[#707277] ring-1 ring-inset ring-[#ebecee]",
                )}
              >
                {a.isUrgent ? (
                  <AlertTriangle className="size-3.5" strokeWidth={1.7} />
                ) : (
                  <Bell className="size-3.5" strokeWidth={1.7} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-medium text-[#101112]">{a.title}</span>
                  {a.isUrgent && <PortalChip tone="amber">Action Required</PortalChip>}
                </div>
                <p className="mt-0.5 text-[13px] text-[#4c4e52] leading-relaxed">{a.body}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => handleDismissAnnouncement(a.id)}
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#898a8d] transition-colors hover:bg-black/[0.05] hover:text-[#101112]"
              >
                <X className="size-3.5" strokeWidth={1.7} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Two-column workspace grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr] items-start">
        {/* Left: Tasks & Next Modules */}
        <PortalPanel
          title="Your tasks & next modules"
          meta={`${completedModules}/${totalModules} complete`}
          actions={
            <button
              type="button"
              onClick={() => onNavigate("modules")}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#4c4e52] transition-colors hover:text-[#101112]"
            >
              All modules
              <ChevronRight className="size-3.5" strokeWidth={1.7} />
            </button>
          }
          flush
        >
          {/* Highlighted Up Next Banner */}
          {nextModule ? (
            <div className="border-b border-[#ebecee] bg-[#fafafb] px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <PortalChip tone="orange" dot>
                      Up Next
                    </PortalChip>
                    <span className="text-[12px] text-[#707277]">
                      Track {nextModule.trackNumber} · Module {nextModule.module.key}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[15px] font-semibold tracking-[-0.015em] text-[#101112]">
                    {nextModule.module.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#707277] truncate">
                    {nextModule.trackTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("module-detail", nextModule!.module.key)}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b]"
                >
                  Continue
                  <ArrowRight className="size-3.5" strokeWidth={1.8} />
                </button>
              </div>
            </div>
          ) : (
            <div className="border-b border-[#ebecee] bg-[#e7f9f0]/40 px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg bg-[#e7f9f0] text-[#06764c] ring-1 ring-inset ring-[#c8f2dd]">
                  <Trophy className="size-4.5" strokeWidth={1.7} />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[#101112]">All training complete</p>
                  <p className="text-[12.5px] text-[#4c4e52]">
                    Congratulations — every module in your academy is passed.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("certificates")}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#101112] px-3 text-[12.5px] font-medium text-white hover:bg-[#26282b]"
              >
                Certificates
              </button>
            </div>
          )}

          {/* Hairline-divided task rows */}
          <div className="divide-y divide-[#ebecee]">
            {moduleTasks.map((task) => {
              const isNext = nextModule?.module.key === task.key;
              return (
                <PortalTaskRow
                  key={task.key}
                  done={task.done}
                  inProgress={!task.done && (task.inProgress || isNext)}
                  title={
                    <span className={cn(task.locked && "text-[#898a8d]")}>
                      <span className="mr-1.5 font-normal text-[#898a8d] tabular-nums">
                        {task.key}
                      </span>
                      {task.title}
                    </span>
                  }
                  subtitle={`Track ${task.trackNumber} · ${task.trackTitle}`}
                  onClick={
                    task.locked ? undefined : () => onNavigate("module-detail", task.key)
                  }
                  className={task.locked ? "opacity-60" : undefined}
                  right={
                    <>
                      {task.done ? (
                        <PortalChip tone="green">Review</PortalChip>
                      ) : task.locked ? (
                        <PortalChip tone="grey" icon={Lock}>
                          Locked
                        </PortalChip>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#101112]">
                          Continue
                          <ArrowRight className="size-3.5 text-[#707277]" strokeWidth={1.7} />
                        </span>
                      )}
                    </>
                  }
                />
              );
            })}
          </div>
        </PortalPanel>

        {/* Right: Quick Access & Resources */}
        <PortalPanel title="Quick access & resources" flush>
          <div className="divide-y divide-[#ebecee]">
            <button
              type="button"
              onClick={() => onNavigate("checklist")}
              className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-[#fafafb]"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                <ClipboardCheck className="size-4" strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium text-[#101112]">Business Setup</p>
                <p className="text-[12.5px] text-[#707277] tabular-nums">
                  {confirmedChecklist} of {CHECKLIST_ITEMS.length} items confirmed
                </p>
              </div>
              <PortalChip tone={setupComplete ? "green" : "orange"} dot>
                {setupComplete ? "Done" : "Pending"}
              </PortalChip>
              <ChevronRight className="size-4 text-[#898a8d] shrink-0" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("certificates")}
              className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-[#fafafb]"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                <Award className="size-4" strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium text-[#101112]">Certificates</p>
                <p className="text-[12.5px] text-[#707277] tabular-nums">
                  {certificates.length}{" "}
                  {certificates.length === 1 ? "credential" : "credentials"} earned
                </p>
              </div>
              <ChevronRight className="size-4 text-[#898a8d] shrink-0" strokeWidth={1.7} />
            </button>

            <a
              href="/marketing-portal"
              className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-[#fafafb]"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                {marketingUnlocked ? (
                  <Megaphone className="size-4" strokeWidth={1.7} />
                ) : (
                  <Lock className="size-4" strokeWidth={1.7} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium text-[#101112]">Marketing Academy</p>
                <p className="text-[12.5px] text-[#707277]">
                  Lead pipeline, outreach briefs &amp; reports
                </p>
              </div>
              <PortalChip tone={marketingUnlocked ? "green" : "grey"}>
                {marketingUnlocked ? "Unlocked" : "Track 1 req."}
              </PortalChip>
              <ArrowUpRight className="size-4 text-[#898a8d] shrink-0" strokeWidth={1.7} />
            </a>

            {franchisee.calendlyUrl ? (
              <a
                href={franchisee.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-[#fafafb]"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                  <Calendar className="size-4" strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-[#101112]">Book Coaching Call</p>
                  <p className="text-[12.5px] text-[#707277]">
                    Schedule 1:1 time with Dylan · NDF Support
                  </p>
                </div>
                <ArrowUpRight className="size-4 text-[#898a8d] shrink-0" strokeWidth={1.7} />
              </a>
            ) : (
              <a
                href="mailto:franchising@newdawnfranchising.com"
                className="flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-[#fafafb]"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#4c4e52]">
                  <Calendar className="size-4" strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-[#101112]">Franchisee Support</p>
                  <p className="text-[12.5px] text-[#707277]">
                    franchising@newdawnfranchising.com
                  </p>
                </div>
                <ArrowUpRight className="size-4 text-[#898a8d] shrink-0" strokeWidth={1.7} />
              </a>
            )}
          </div>
        </PortalPanel>
      </div>
    </div>
  );
}

// ─── Certificates View ────────────────────────────────────────────────────────

function CertificatesView({
  onGoToModules,
}: {
  franchisee: Franchisee;
  onGoToModules: () => void;
}) {
  const { data: certs = [] } = useQuery({
    queryKey: ["certificates"],
    queryFn: () => api<any[]>("/certificates"),
  });

  const certLabels: Record<string, { title: string; desc: string }> = {
    track_1: { title: "Welcome & Foundations", desc: "Track 1 Completion Certificate" },
    track_2: {
      title: "The Property Management Business",
      desc: "Track 2 Completion Certificate",
    },
    track_3: {
      title: "Finding & Winning Homeowner Clients",
      desc: "Track 3 Completion Certificate",
    },
    track_4: {
      title: "Managing Properties & Tenants",
      desc: "Track 4 Completion Certificate",
    },
    track_5: {
      title: "Marketing Your Business",
      desc: "Track 5 Completion Certificate",
    },
    track_6: {
      title: "Compliance, Legal & Professional Standards",
      desc: "Track 6 Completion Certificate",
    },
    final: {
      title: "Certified NDF Property Manager",
      desc: "Full Program Completion Certificate",
    },
  };

  return (
    <div className="mx-auto max-w-[820px] space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[#101112]">
          Certificates
        </h1>
        <p className="mt-1 text-[13.5px] text-[#707277]">
          Verifiable completion credentials issued as you finish each New Dawn Franchising track.
        </p>
      </div>

      {certs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#dfe1e5] bg-white px-6 py-14 text-center">
          <div className="mx-auto mb-3.5 flex size-11 items-center justify-center rounded-xl border border-[#ebecee] bg-[#f7f7f8] text-[#898a8d]">
            <Award className="size-5" strokeWidth={1.7} />
          </div>
          <p className="text-[14.5px] font-medium text-[#101112]">No certificates earned yet</p>
          <p className="mt-1 text-[13px] text-[#707277]">
            Complete all modules in Track 1 to earn your first verifiable certificate.
          </p>
          <button
            type="button"
            onClick={onGoToModules}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13px] font-medium text-white hover:bg-[#26282b]"
          >
            Go to Training Modules
            <ArrowRight className="size-3.5" strokeWidth={1.8} />
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {certs.map((cert: any) => {
            const info = certLabels[cert.type] ?? { title: cert.type, desc: "Certificate" };
            const issuedDate = new Date(cert.issuedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            });

            return (
              <div
                key={cert.id}
                data-testid={`card-cert-${cert.type}`}
                className="flex flex-col gap-4 rounded-xl border border-[#ebecee] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#101112]">
                    <Award className="size-5" strokeWidth={1.7} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#101112]">
                        {info.title}
                      </h2>
                      <PortalChip tone="green" dot>
                        Verified
                      </PortalChip>
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#707277]">{info.desc}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-[#707277]">
                      <span className="tabular-nums">Issued {issuedDate}</span>
                      <span className="text-[#cfd2d7]">·</span>
                      <span className="inline-flex items-center rounded border border-[#ebecee] bg-[#f4f5f6] px-2 py-0.5 font-mono text-[11.5px] text-[#4c4e52]">
                        {cert.verificationId}
                      </span>
                    </div>
                  </div>
                </div>

                <a
                  href={`/verify/${cert.verificationId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-3.5 text-[12.5px] font-medium text-[#101112] transition-colors hover:bg-[#f7f7f8]"
                >
                  Verify credential
                  <ExternalLink className="size-3.5 text-[#707277]" strokeWidth={1.7} />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Authenticated Workspace Shell Wrapper ────────────────────────────────────

function AuthenticatedTrainingWorkspace({
  franchisee,
  view,
  selectedModule,
  selectedTrack,
  isDemoMode,
  onNavigate,
  onSelectTrack,
  onChecklistComplete,
  onLogout,
}: {
  franchisee: Franchisee;
  view: View;
  selectedModule: string | null;
  selectedTrack: number | null;
  isDemoMode: boolean;
  onNavigate: (v: View, extra?: string) => void;
  onSelectTrack: (trackNum: number | null) => void;
  onChecklistComplete: () => void;
  onLogout: () => void;
}) {
  const { data: tracks = [] } = useQuery({
    queryKey: ["training-tracks"],
    queryFn: () => api<any[]>("/training/tracks"),
  });

  const { data: checklistItems = [] } = useQuery({
    queryKey: ["checklist"],
    queryFn: () => api<any[]>("/checklist"),
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ["certificates"],
    queryFn: () => api<any[]>("/certificates"),
  });

  const confirmedChecklist = checklistItems.length
    ? checklistItems.filter((i: any) => i.status === "confirmed").length
    : franchisee.checklistComplete
      ? CHECKLIST_ITEMS.length
      : 0;

  const totalModules = tracks.reduce((acc: number, t: any) => acc + t.modules.length, 0);
  const completedModules = tracks.reduce(
    (acc: number, t: any) =>
      acc + t.modules.filter((m: any) => m.progress?.status === "completed").length,
    0,
  );

  const track1 = tracks.find((t: any) => t.number === 1);
  const track1Complete =
    !!track1 &&
    track1.modules.length > 0 &&
    track1.modules.every((m: any) => m.progress?.status === "completed");
  const marketingUnlocked =
    (franchisee.checklistComplete || confirmedChecklist >= CHECKLIST_ITEMS.length) &&
    track1Complete;

  // Locate active module metadata for breadcrumb & curriculum highlight
  let activeModuleObj: { key: string; title: string; track: number } | null = null;
  if (view === "module-detail" && selectedModule) {
    for (const t of tracks) {
      const found = t.modules.find((m: any) => m.key === selectedModule);
      if (found) {
        activeModuleObj = { key: found.key, title: found.title, track: t.number };
        break;
      }
    }
  }

  const curriculumItems = (tracks.length > 0 ? tracks : TRAINING_TRACKS).map((track: any) => {
    const mods = track.modules ?? [];
    const done = mods.filter((m: any) => m.progress?.status === "completed").length;
    const inProg = mods.some((m: any) => m.progress?.status === "in_progress");
    const isComplete = mods.length > 0 && done === mods.length;
    const dotColor: "green" | "orange" | "grey" = isComplete
      ? "green"
      : done > 0 || inProg
        ? "orange"
        : "grey";

    return {
      id: `track-${track.number}`,
      label: `Track ${track.number} · ${SHORT_TRACK_NAMES[track.number] ?? track.title}`,
      dotColor,
      count: `${done}/${mods.length}`,
      active:
        (view === "modules" && selectedTrack === track.number) ||
        (view === "module-detail" && activeModuleObj?.track === track.number),
      onClick: () => {
        onSelectTrack(track.number);
        onNavigate("modules");
      },
    };
  });

  const sections: PortalNavSection[] = [
    {
      items: [
        {
          id: "dashboard",
          label: "Overview",
          icon: Home,
          active: view === "dashboard",
          testId: "nav-dashboard",
          onClick: () => {
            onSelectTrack(null);
            onNavigate("dashboard");
          },
        },
        {
          id: "checklist",
          label: "Business Setup",
          icon: CheckCircle2,
          count: `${confirmedChecklist}/${CHECKLIST_ITEMS.length}`,
          active: view === "checklist",
          testId: "nav-checklist",
          onClick: () => onNavigate("checklist"),
        },
        {
          id: "modules",
          label: "Training Modules",
          icon: BookOpen,
          count: totalModules ? `${completedModules}/${totalModules}` : undefined,
          active: (view === "modules" && selectedTrack === null) || view === "module-detail",
          testId: "nav-modules",
          onClick: () => {
            onSelectTrack(null);
            onNavigate("modules");
          },
        },
        {
          id: "certificates",
          label: "Certificates",
          icon: Award,
          count: certificates.length,
          active: view === "certificates",
          testId: "nav-certificates",
          onClick: () => onNavigate("certificates"),
        },
      ],
    },
    {
      title: "Curriculum",
      items: curriculumItems,
    },
    {
      title: "Growth",
      items: [
        {
          id: "marketing-portal",
          label: "Marketing Academy",
          icon: marketingUnlocked ? Megaphone : Lock,
          count: marketingUnlocked ? undefined : "Locked",
          href: "/marketing-portal",
        },
      ],
    },
  ];

  const breadcrumbs: PortalBreadcrumb[] = [
    {
      label: "Franchisee Academy",
      onClick: () => {
        onSelectTrack(null);
        onNavigate("dashboard");
      },
    },
  ];

  if (view === "dashboard") {
    breadcrumbs.push({ label: "Overview" });
  } else if (view === "checklist") {
    breadcrumbs.push({ label: "Business Setup" });
  } else if (view === "modules") {
    if (selectedTrack !== null) {
      breadcrumbs.push({
        label: "Training Modules",
        onClick: () => onSelectTrack(null),
      });
      breadcrumbs.push({
        label: `Track ${selectedTrack} · ${SHORT_TRACK_NAMES[selectedTrack] ?? ""}`.trim(),
      });
    } else {
      breadcrumbs.push({ label: "Training Modules" });
    }
  } else if (view === "module-detail") {
    breadcrumbs.push({
      label: "Training Modules",
      onClick: () => onNavigate("modules"),
    });
    breadcrumbs.push({
      label: activeModuleObj
        ? `Module ${activeModuleObj.key} · ${activeModuleObj.title}`
        : `Module ${selectedModule ?? ""}`,
    });
  } else if (view === "certificates") {
    breadcrumbs.push({ label: "Certificates" });
  }

  const topBarActions = (
    <>
      {isDemoMode && (
        <>
          <PortalChip tone="purple" icon={FlaskConical}>
            Demo Mode
          </PortalChip>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#4c4e52] transition-colors hover:bg-[#f7f7f8] hover:text-[#101112]"
          >
            <LogOut className="size-3" strokeWidth={1.7} />
            Exit Demo
          </button>
        </>
      )}
      {franchisee.calendlyUrl && (
        <a
          href={franchisee.calendlyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#101112] px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-[#26282b]"
        >
          <Calendar className="size-3" strokeWidth={1.7} />
          <span className="hidden sm:inline">Book Coaching</span>
        </a>
      )}
    </>
  );

  let content: React.ReactNode;
  switch (view) {
    case "checklist":
      content = <ChecklistView franchisee={franchisee} onComplete={onChecklistComplete} />;
      break;
    case "dashboard":
      content = <DashboardView franchisee={franchisee} onNavigate={onNavigate} />;
      break;
    case "modules":
      content = (
        <ModulesView
          selectedTrack={selectedTrack}
          onSelectTrack={onSelectTrack}
          onSelectModule={(key) => onNavigate("module-detail", key)}
        />
      );
      break;
    case "module-detail":
      content = (
        <ModuleDetailView
          moduleKey={selectedModule!}
          onBack={() => onNavigate("modules")}
          onComplete={() => onNavigate("modules")}
        />
      );
      break;
    case "certificates":
      content = (
        <CertificatesView
          franchisee={franchisee}
          onGoToModules={() => {
            onSelectTrack(null);
            onNavigate("modules");
          }}
        />
      );
      break;
    default:
      content = <DashboardView franchisee={franchisee} onNavigate={onNavigate} />;
  }

  return (
    <PortalShell
      brandLabel="New Dawn"
      brandSublabel="Franchisee Academy"
      sections={sections}
      breadcrumbs={breadcrumbs}
      topBarActions={topBarActions}
      user={{
        name: `${franchisee.firstName} ${franchisee.lastName}`,
        subtitle: franchisee.territory || franchisee.email,
      }}
      onLogout={onLogout}
      sidebarFooterExtra={
        isDemoMode ? (
          <div className="rounded-lg border border-[#e5dafd] bg-[#f4f0ff]/70 px-2.5 py-2 text-[11px] leading-snug text-[#6035b2]">
            Sample workspace — changes aren&apos;t persisted.
          </div>
        ) : undefined
      }
    >
      {content}
    </PortalShell>
  );
}

// ─── Main Portal Page ─────────────────────────────────────────────────────────

export default function TrainingPortal() {
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const [franchisee, setFranchisee] = useState<Franchisee | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Check existing session on mount (or ?demo=1 for interactive sample workspace)
  useEffect(() => {
    const wantsDemo = new URLSearchParams(window.location.search).get("demo") === "1";
    if (wantsDemo) {
      enableDemoMode();
      qc.clear();
      setIsDemoMode(true);
      setFranchisee(DEMO_FRANCHISEE);
      setSelectedTrack(null);
      setView("dashboard");
      setAuthChecked(true);
      return;
    }

    api<Franchisee>("/me")
      .then((f) => {
        setFranchisee(f);
        setView(f.checklistComplete ? "dashboard" : "checklist");
      })
      .catch(() => {
        setLocation("/login?portal=franchisee");
      })
      .finally(() => setAuthChecked(true));
  }, [qc, setLocation]);

  const handleLogout = async () => {
    if (isDemoMode) {
      disableDemoMode();
      setIsDemoMode(false);
    } else {
      await api("/logout", { method: "POST" }).catch(() => {});
    }
    qc.clear();
    setFranchisee(null);
    setSelectedTrack(null);
    setSelectedModule(null);
    setLocation("/login?portal=franchisee");
  };

  const navigateTo = (v: View, extra?: string) => {
    setView(v);
    if (v === "module-detail" && extra) {
      setSelectedModule(extra);
    }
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

  return (
    <AuthenticatedTrainingWorkspace
      franchisee={franchisee}
      view={view}
      selectedModule={selectedModule}
      selectedTrack={selectedTrack}
      isDemoMode={isDemoMode}
      onNavigate={navigateTo}
      onSelectTrack={setSelectedTrack}
      onChecklistComplete={() => {
        setFranchisee({ ...franchisee, checklistComplete: true });
        setView("dashboard");
      }}
      onLogout={handleLogout}
    />
  );
}
