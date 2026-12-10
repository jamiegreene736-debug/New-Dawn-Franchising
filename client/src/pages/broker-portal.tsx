import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  PortalShell,
  type PortalBreadcrumb,
  type PortalNavSection,
} from "@/components/portal/portal-shell";
import {
  PortalChip,
  PortalPanel,
  type PortalTone,
} from "@/components/portal/portal-primitives";

const COMPANY = {
  name: "New Dawn Franchising LLC",
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

interface BrokerProfile {
  id: string;
  fullName: string;
  email: string;
  company?: string;
  phone?: string;
  agreementSigned: boolean;
  agreementSignedAt?: string;
}

interface BrokerClient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  createdAt: string;
  crmStatus?: string | null;
}

type BrokerView = "overview" | "resources" | "settings";
type StageFilter =
  | "all"
  | "pending_intro"
  | "meeting_fdd"
  | "signed_active"
  | "discussions"
  | "fdd_agreement"
  | "active_franchisees";

const STAGE_META: Record<string, { label: string; tone: PortalTone }> = {
  new:               { label: "New Lead",          tone: "grey" },
  broker_outreach:   { label: "Broker Outreach",   tone: "purple" },
  broker_introduced: { label: "Introduced",        tone: "blue" },
  meeting_scheduled: { label: "Meeting Scheduled", tone: "teal" },
  cold_drip:         { label: "Cold Drip",         tone: "orange" },
  fdd_sent:          { label: "FDD Sent",          tone: "amber" },
  fdd_signed:        { label: "FDD Signed",        tone: "amber" },
  agreement_sent:    { label: "Agreement Sent",    tone: "teal" },
  agreement_signed:  { label: "Agreement Signed",  tone: "green" },
  wire_received:     { label: "Wire Received",     tone: "green" },
  active:            { label: "Active",            tone: "green" },
  declined:          { label: "Declined",          tone: "red" },
};

const PENDING_INTRO_STATUSES = new Set([
  "new",
  "broker_outreach",
  "broker_introduced",
  "cold_drip",
]);
const MEETING_FDD_STATUSES = new Set([
  "meeting_scheduled",
  "fdd_sent",
  "fdd_signed",
  "agreement_sent",
]);
const SIGNED_ACTIVE_STATUSES = new Set([
  "agreement_signed",
  "wire_received",
  "active",
]);
const ACTIVE_DISCUSSION_STATUSES = new Set([
  "new",
  "broker_outreach",
  "broker_introduced",
  "meeting_scheduled",
  "cold_drip",
]);
const FDD_AGREEMENT_STATUSES = new Set([
  "fdd_sent",
  "fdd_signed",
  "agreement_sent",
  "agreement_signed",
  "wire_received",
]);

function matchesStageFilter(client: BrokerClient, filter: StageFilter): boolean {
  const status = client.crmStatus ?? "";
  switch (filter) {
    case "all":
      return true;
    case "pending_intro":
      return !status || PENDING_INTRO_STATUSES.has(status);
    case "meeting_fdd":
      return MEETING_FDD_STATUSES.has(status);
    case "signed_active":
      return SIGNED_ACTIVE_STATUSES.has(status);
    case "discussions":
      return !status || ACTIVE_DISCUSSION_STATUSES.has(status);
    case "fdd_agreement":
      return FDD_AGREEMENT_STATUSES.has(status);
    case "active_franchisees":
      return status === "active";
  }
}

function getClientStage(client: BrokerClient): { label: string; tone: PortalTone } {
  if (!client.crmStatus) {
    return { label: "Pending Review", tone: "grey" };
  }
  return (
    STAGE_META[client.crmStatus] ?? {
      label: client.crmStatus.replace(/_/g, " "),
      tone: "grey",
    }
  );
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatLongDate(dateStr?: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const INPUT_CLASS =
  "h-9 w-full rounded-lg border border-[#dfe1e5] bg-white px-3 text-[13.5px] text-[#101112] placeholder:text-[#898a8d] transition-colors focus:border-[#266df0] focus:outline-none focus:ring-2 focus:ring-[#266df0]/15";
const LABEL_CLASS = "mb-1.5 block text-[12.5px] font-medium text-[#3b3d41]";
const PRIMARY_BTN_CLASS =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#101112] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:pointer-events-none disabled:opacity-45";
const SECONDARY_BTN_CLASS =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-3 text-[12.5px] font-medium text-[#101112] transition-colors hover:bg-[#f7f7f8] disabled:pointer-events-none disabled:opacity-45";

// ── Agreement Legal Text ──────────────────────────────────────────────────────

function AgreementDocumentText() {
  return (
    <div className="space-y-4 text-[13.5px] leading-[1.65] text-[#4c4e52]">
      <p className="text-center text-[14px] font-semibold tracking-[-0.01em] text-[#101112]">
        REFERRING BROKER COMMISSION AGREEMENT
      </p>
      <p>
        This Referring Broker Commission Agreement ("Agreement") is entered into by and
        between <strong className="font-semibold text-[#101112]">New Dawn Franchising LLC</strong>,
        a Texas limited liability company ("Company"), and the undersigned referring
        broker ("Broker").
      </p>

      <div>
        <p className="font-semibold text-[#101112]">1. PURPOSE</p>
        <p className="mt-1">
          This Agreement establishes the terms under which the Broker may refer
          prospective franchise buyers ("Clients") to the Company and earn a commission
          on completed franchise sales resulting from such referrals.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">2. COMMISSION RATE</p>
        <p className="mt-1">
          The Company agrees to pay the Broker a commission as outlined in the separate
          Broker Commission Schedule provided upon agreement execution, based on the
          gross sales price of any franchise package sold to a Client referred by the
          Broker, subject to the conditions set forth herein.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">3. REFERRAL REQUIREMENTS</p>
        <p className="mt-1">To qualify for a commission, the Broker must:</p>
        <ul className="mt-1.5 ml-5 list-disc space-y-1">
          <li>
            Register the Client through the Broker Portal prior to or contemporaneously
            with the Client's first substantive contact with the Company;
          </li>
          <li>
            Provide the Client's first name, last name, email address, and telephone
            number;
          </li>
          <li>
            The Client must not have been previously registered by another broker or
            already in active discussions with the Company.
          </li>
        </ul>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">4. COMMISSION PAYMENT</p>
        <p className="mt-1">
          Commissions shall be paid within thirty (30) days following the Company's
          receipt of funds from the Client's designated escrow account. The commission is
          only payable once New Dawn Franchising LLC has received the funds — not upon
          the Client's deposit into escrow. If the franchise sale is structured with
          installment payments, the commission shall be paid proportionally as payments
          are received by the Company from escrow.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">5. EXCLUSIONS</p>
        <p className="mt-1">No commission shall be owed if:</p>
        <ul className="mt-1.5 ml-5 list-disc space-y-1">
          <li>
            The Client was already known to the Company prior to the Broker's referral;
          </li>
          <li>The Client does not complete a franchise purchase;</li>
          <li>
            The franchise sale is rescinded, refunded, or reversed for any reason.
          </li>
        </ul>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">6. NON-EXCLUSIVE RELATIONSHIP</p>
        <p className="mt-1">
          This Agreement does not create an exclusive relationship. The Broker is free
          to refer clients to other franchise systems, and the Company may engage other
          referring brokers.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">7. INDEPENDENT CONTRACTOR</p>
        <p className="mt-1">
          The Broker is an independent contractor and not an employee, agent, or
          representative of the Company. The Broker shall not make any representations,
          warranties, or commitments on behalf of the Company.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">8. TERM AND TERMINATION</p>
        <p className="mt-1">
          This Agreement shall remain in effect for a period of one (1) year from the
          date of execution and shall automatically renew for successive one-year terms
          unless terminated by either party with thirty (30) days' written notice.
          Commissions earned on referrals made prior to termination shall survive
          termination.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">9. GOVERNING LAW</p>
        <p className="mt-1">
          This Agreement shall be governed by and construed in accordance with the laws
          of the State of Texas.
        </p>
      </div>

      <div>
        <p className="font-semibold text-[#101112]">10. ELECTRONIC SIGNATURE</p>
        <p className="mt-1">
          By clicking "I Agree &amp; Sign" below, the Broker acknowledges that they have
          read, understood, and agree to be bound by the terms of this Agreement. This
          electronic signature shall have the same legal effect as a handwritten
          signature.
        </p>
      </div>
    </div>
  );
}

// ── Agreement E-Sign Panel (shown only when unsigned) ─────────────────────────

function AgreementSection({
  broker,
  onSigned,
}: {
  broker: BrokerProfile;
  onSigned: () => void;
}) {
  const { toast } = useToast();
  const [agreed, setAgreed] = useState(false);

  const signMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/brokers/sign-agreement");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Agreement signed",
        description: "Your broker commission agreement is now active.",
      });
      onSigned();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to sign agreement. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (broker.agreementSigned) {
    return null;
  }

  return (
    <PortalPanel
      title="Referring Broker Commission Agreement"
      meta="Read and e-sign to unlock client referrals"
      actions={
        <PortalChip tone="amber" dot>
          Action required
        </PortalChip>
      }
      flush
    >
      <div className="p-5">
        <div className="max-h-[380px] overflow-y-auto rounded-lg border border-[#ebecee] bg-[#fafafb] p-5 sm:p-6">
          <AgreementDocumentText />
        </div>

        <div className="mt-5 space-y-4 border-t border-[#ebecee] pt-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              data-testid="checkbox-agree"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 rounded border-[#cfd2d7] accent-[#101112]"
            />
            <span className="text-[13.5px] leading-snug text-[#4c4e52]">
              I, <strong className="font-semibold text-[#101112]">{broker.fullName}</strong>,
              have read and fully agree to the terms of the Referring Broker Commission
              Agreement with New Dawn Franchising LLC.
            </span>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-[#898a8d]">
              Electronic signature carries the same legal effect as a handwritten signature.
            </span>
            <button
              type="button"
              data-testid="button-sign-agreement"
              onClick={() => signMutation.mutate()}
              disabled={!agreed || signMutation.isPending}
              className={cn(PRIMARY_BTN_CLASS, "w-full sm:w-auto sm:px-5")}
            >
              {signMutation.isPending ? "Signing..." : "I Agree & Sign Electronically"}
            </button>
          </div>
        </div>
      </div>
    </PortalPanel>
  );
}

// ── Register Client Modal ─────────────────────────────────────────────────────

function RegisterClientModal({
  open,
  onOpenChange,
  onRegistered,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRegistered: () => void;
}) {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/brokers/clients", form);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brokers/clients"] });
      setForm({ firstName: "", lastName: "", email: "", phone: "" });
      onOpenChange(false);
      onRegistered();
      toast({
        title: "Client registered",
        description:
          "Your client has been registered and our team has been notified.",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="nd-portal fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#ebecee] bg-white shadow-[0_8px_28px_-6px_rgba(16,17,18,0.14),0_18px_60px_-4px_rgba(16,17,18,0.14)] focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <div className="flex items-start justify-between gap-4 border-b border-[#ebecee] px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#101112]">
                Register a client
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[12.5px] text-[#707277]">
                Submit before your client&apos;s first contact to lock in referral attribution.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#707277] transition-colors hover:bg-black/[0.05] hover:text-[#101112]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMutation.mutate();
            }}
          >
            <div className="space-y-4 px-6 py-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="client-first" className={LABEL_CLASS}>
                    First name *
                  </label>
                  <input
                    data-testid="input-client-first"
                    id="client-first"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder="Jordan"
                    required
                    autoFocus
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="client-last" className={LABEL_CLASS}>
                    Last name *
                  </label>
                  <input
                    data-testid="input-client-last"
                    id="client-last"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder="Taylor"
                    required
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="client-email" className={LABEL_CLASS}>
                  Email address *
                </label>
                <input
                  data-testid="input-client-email"
                  id="client-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jordan@example.com"
                  required
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="client-phone" className={LABEL_CLASS}>
                  Phone number *
                </label>
                <input
                  data-testid="input-client-phone"
                  id="client-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(555) 123-4567"
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#ebecee] bg-[#fafafb] px-6 py-3.5 rounded-b-2xl">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className={SECONDARY_BTN_CLASS}
              >
                Cancel
              </button>
              <button
                data-testid="button-submit-client"
                type="submit"
                className={PRIMARY_BTN_CLASS}
                disabled={addMutation.isPending}
              >
                {addMutation.isPending ? "Registering..." : "Submit referral"}
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

// ── Referred Clients Panel ────────────────────────────────────────────────────

const FILTER_TABS: Array<{ id: StageFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending_intro", label: "Pending / Introduced" },
  { id: "meeting_fdd", label: "Meeting & FDD" },
  { id: "signed_active", label: "Signed / Active" },
];

const EXTRA_FILTER_LABELS: Partial<Record<StageFilter, string>> = {
  discussions: "Active Discussions",
  fdd_agreement: "FDD & Agreement",
  active_franchisees: "Active Franchisees",
};

function ReferredClientsPanel({
  clients,
  isLoading,
  searchQuery,
  onSearchChange,
  stageFilter,
  onStageFilterChange,
  onOpenAddModal,
  denseTable = false,
}: {
  clients: BrokerClient[];
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  stageFilter: StageFilter;
  onStageFilterChange: (filter: StageFilter) => void;
  onOpenAddModal: () => void;
  denseTable?: boolean;
}) {

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients.filter((client) => {
      if (!matchesStageFilter(client, stageFilter)) return false;
      if (!q) return true;
      const haystack = `${client.firstName} ${client.lastName} ${client.email} ${client.phone}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [clients, searchQuery, stageFilter]);

  const filterCounts = useMemo(
    () => ({
      all: clients.length,
      pending_intro: clients.filter((c) => matchesStageFilter(c, "pending_intro")).length,
      meeting_fdd: clients.filter((c) => matchesStageFilter(c, "meeting_fdd")).length,
      signed_active: clients.filter((c) => matchesStageFilter(c, "signed_active")).length,
    }),
    [clients],
  );

  const isFiltered = stageFilter !== "all" || searchQuery.trim().length > 0;
  const extraFilterLabel = EXTRA_FILTER_LABELS[stageFilter];

  return (
    <PortalPanel
      title="Referred Clients"
      meta={isFiltered ? `${filteredClients.length} of ${clients.length} shown` : undefined}
      actions={
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#898a8d]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search clients..."
            aria-label="Search referred clients"
            className="h-8 w-full rounded-lg border border-[#ebecee] bg-[#f7f7f8] pl-8 pr-3 text-[12.5px] text-[#101112] placeholder:text-[#898a8d] transition-colors focus:border-[#266df0] focus:bg-white focus:outline-none"
          />
        </div>
      }
      flush
    >
      {/* Stage filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebecee] bg-[#fafafb] px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = stageFilter === tab.id;
            const count =
              tab.id === "all"
                ? filterCounts.all
                : tab.id === "pending_intro"
                  ? filterCounts.pending_intro
                  : tab.id === "meeting_fdd"
                    ? filterCounts.meeting_fdd
                    : filterCounts.signed_active;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStageFilterChange(tab.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors",
                  active
                    ? "bg-white text-[#101112] shadow-[0_1px_2px_rgba(16,17,18,0.06)] ring-1 ring-inset ring-[#dfe1e5]"
                    : "text-[#686a6f] hover:bg-black/[0.04] hover:text-[#101112]",
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[11px] tabular-nums",
                    active ? "text-[#707277]" : "text-[#898a8d]",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
          {extraFilterLabel && (
            <button
              type="button"
              onClick={() => onStageFilterChange("all")}
              className="inline-flex h-7 items-center gap-1 rounded-md bg-[#edf3ff] px-2.5 text-[12px] font-medium text-[#1f56bd] ring-1 ring-inset ring-[#d6e5ff]"
            >
              <span>{extraFilterLabel}</span>
              <X className="size-3" />
            </button>
          )}
        </div>
        {isFiltered && (
          <button
            type="button"
            onClick={() => {
              onStageFilterChange("all");
              onSearchChange("");
            }}
            className="text-[12px] font-medium text-[#707277] transition-colors hover:text-[#101112]"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Column header row for full-width table view */}
      {denseTable && filteredClients.length > 0 && (
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_160px_110px] items-center gap-4 border-b border-[#ebecee] bg-[#fafafb] px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#898a8d] md:grid">
          <span>Client</span>
          <span>Contact</span>
          <span>Stage</span>
          <span className="text-right">Submitted</span>
        </div>
      )}

      {/* Body rows */}
      {isLoading ? (
        <div className="divide-y divide-[#ebecee]">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex animate-pulse items-center justify-between gap-4 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="size-7 rounded-full bg-[#f4f5f6]" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 rounded bg-[#f4f5f6]" />
                  <div className="h-3 w-48 rounded bg-[#f4f5f6]" />
                </div>
              </div>
              <div className="h-5 w-24 rounded-md bg-[#f4f5f6]" />
            </div>
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#f4f5f6] text-[#707277]">
            <UserPlus className="size-4" />
          </div>
          <p className="mt-3 text-[13.5px] font-medium text-[#101112]">
            No clients referred yet
          </p>
          <p className="mt-1 text-[12.5px] text-[#707277]">
            Register your first prospective franchisee to start tracking their pipeline progress.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className={cn(PRIMARY_BTN_CLASS, "mt-4 h-8 px-3 text-[12.5px]")}
          >
            <Plus className="size-3.5" />
            Register a Client
          </button>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-[13.5px] font-medium text-[#101112]">
            No matching referrals
          </p>
          <p className="mt-1 text-[12.5px] text-[#707277]">
            Try adjusting your search or clearing the active stage filter.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#ebecee]">
          {filteredClients.map((client) => {
            const stage = getClientStage(client);
            const fullName = `${client.firstName} ${client.lastName}`.trim();

            if (denseTable) {
              return (
                <div
                  key={client.id}
                  data-testid={`card-client-${client.id}`}
                  className="grid grid-cols-1 items-center gap-2 px-5 py-3.5 transition-colors hover:bg-[#fafafb] md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_160px_110px] md:gap-4"
                >
                  <div className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium text-[#101112]">
                      {fullName}
                    </span>
                  </div>
                  <div className="min-w-0 text-[12.5px] text-[#707277]">
                    <div className="truncate">{client.email}</div>
                    <div className="truncate text-[12px] text-[#898a8d] tabular-nums">
                      {client.phone}
                    </div>
                  </div>
                  <div>
                    <PortalChip tone={stage.tone} dot>
                      {stage.label}
                    </PortalChip>
                  </div>
                  <div className="text-[12px] text-[#898a8d] tabular-nums md:text-right">
                    {formatShortDate(client.createdAt)}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={client.id}
                data-testid={`card-client-${client.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#fafafb]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium text-[#101112]">
                    {fullName}
                  </div>
                  <div className="mt-0.5 truncate text-[12.5px] text-[#707277]">
                    {client.email} <span className="mx-1 text-[#cfd2d7]">·</span>{" "}
                    <span className="tabular-nums">{client.phone}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <PortalChip tone={stage.tone} dot>
                    {stage.label}
                  </PortalChip>
                  <span className="w-[84px] text-right text-[12px] text-[#898a8d] tabular-nums">
                    {formatShortDate(client.createdAt)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PortalPanel>
  );
}

// ── Resources View ────────────────────────────────────────────────────────────

function ResourcesView({
  broker,
  onSigned,
}: {
  broker: BrokerProfile;
  onSigned: () => void;
}) {
  return (
    <div className="space-y-6">
      <h1
        data-testid="broker-title"
        className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#101112]"
      >
        Resources
      </h1>

      {!broker.agreementSigned && (
        <AgreementSection broker={broker} onSigned={onSigned} />
      )}

      {/* Documents — Agreement PDF + Franchise Brochure in one clean list */}
      <PortalPanel title="Documents" flush>
        <div className="divide-y divide-[#ebecee]">
          {broker.agreementSigned && (
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e7f9f0] text-[#06764c] ring-1 ring-inset ring-[#c8f2dd]">
                  <FileCheck2 className="size-4" strokeWidth={1.7} />
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[#101112]">
                    Referring Broker Commission Agreement
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#707277]">
                    {broker.fullName}
                    {broker.agreementSignedAt
                      ? ` · ${formatLongDate(broker.agreementSignedAt)}`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="button-download-agreement"
                onClick={() => window.open("/api/brokers/agreement-pdf", "_blank")}
                className={cn(SECONDARY_BTN_CLASS, "shrink-0")}
              >
                <Download className="size-3.5 text-[#4c4e52]" />
                Download PDF
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f5f6] text-[#4c4e52] ring-1 ring-inset ring-[#e8e9ec]">
                <BookOpen className="size-4" strokeWidth={1.7} />
              </div>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium text-[#101112]">
                  New Dawn Franchise Brochure
                </div>
                <p className="mt-0.5 text-[12px] text-[#707277]">
                  Model overview, economics, and territory support to share with prospective buyers
                </p>
              </div>
            </div>
            <a
              href="/api/brochure"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(SECONDARY_BTN_CLASS, "shrink-0")}
            >
              <Download className="size-3.5 text-[#4c4e52]" />
              Download PDF
            </a>
          </div>
        </div>
      </PortalPanel>

      {/* Key Commission Terms */}
      <PortalPanel title="Commission Terms" flush>
        <div className="divide-y divide-[#ebecee]">
          {[
            {
              label: "Pre-contact registration",
              value:
                "Register each client through this portal prior to their first substantive contact with New Dawn Franchising.",
            },
            {
              label: "Payout timing",
              value:
                "Paid within 30 days after New Dawn Franchising LLC receives funds from the client's designated escrow account.",
            },
            {
              label: "Term & exclusivity",
              value:
                "Non-exclusive, auto-renewing 1-year term. Commissions earned on prior referrals survive termination.",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-baseline sm:gap-4"
            >
              <div className="text-[13px] font-medium text-[#101112]">{item.label}</div>
              <div className="text-[13px] leading-relaxed text-[#707277]">{item.value}</div>
            </div>
          ))}
        </div>
      </PortalPanel>

      {/* Support */}
      <PortalPanel title="Partner Support" flush>
        <div className="grid grid-cols-1 divide-y divide-[#ebecee] md:grid-cols-[1.35fr_0.85fr_1.35fr] md:divide-x md:divide-y-0">
          <a
            href={`mailto:${COMPANY.email}`}
            className="flex items-start justify-between gap-2 px-5 py-4 transition-colors hover:bg-[#fafafb]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[12px] text-[#707277]">
                <Mail className="size-3.5 shrink-0" />
                Email
              </div>
              <div className="mt-1 break-all text-[13px] font-medium text-[#101112]">
                {COMPANY.email}
              </div>
            </div>
            <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#898a8d]" />
          </a>

          <a
            href={`tel:${COMPANY.phoneTel}`}
            className="flex items-start justify-between gap-2 px-5 py-4 transition-colors hover:bg-[#fafafb]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[12px] text-[#707277]">
                <Phone className="size-3.5 shrink-0" />
                Phone
              </div>
              <div className="mt-1 text-[13px] font-medium text-[#101112] tabular-nums">
                {COMPANY.phone}
              </div>
            </div>
            <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-[#898a8d]" />
          </a>

          <a
            href={COMPANY.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start justify-between gap-2 px-5 py-4 transition-colors hover:bg-[#fafafb]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[12px] text-[#707277]">
                <MapPin className="size-3.5 shrink-0" />
                Office
              </div>
              <div className="mt-1 text-[13px] font-medium text-[#101112]">
                {COMPANY.addressFull}
              </div>
            </div>
            <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-[#898a8d]" />
          </a>
        </div>
      </PortalPanel>
    </div>
  );
}

// ── Settings View ─────────────────────────────────────────────────────────────

function SettingsView({
  broker,
  onUpdated,
  onLogout,
  onDeleted,
}: {
  broker: BrokerProfile;
  onUpdated: () => void;
  onLogout: () => void;
  onDeleted: () => void;
}) {
  const { toast } = useToast();
  const [profile, setProfile] = useState({
    fullName: broker.fullName,
    email: broker.email,
    phone: broker.phone ?? "",
    company: broker.company ?? "",
  });
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwError, setPwError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setProfile({
      fullName: broker.fullName,
      email: broker.email,
      phone: broker.phone ?? "",
      company: broker.company ?? "",
    });
  }, [broker]);

  const profileDirty =
    profile.fullName.trim() !== broker.fullName ||
    profile.email.trim().toLowerCase() !== broker.email.toLowerCase() ||
    profile.phone.trim() !== (broker.phone ?? "") ||
    profile.company.trim() !== (broker.company ?? "");

  const profileMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/brokers/me", {
        fullName: profile.fullName.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
        company: profile.company.trim(),
      });
      return res.json();
    },
    onSuccess: () => {
      onUpdated();
      toast({ title: "Profile updated", description: "Your account details have been saved." });
    },
    onError: (err: Error) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      if (passwords.newPassword !== passwords.confirmPassword) {
        throw new Error("New passwords do not match");
      }
      const res = await apiRequest("POST", "/api/brokers/change-password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      return res.json();
    },
    onMutate: () => setPwError(null),
    onSuccess: () => {
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast({ title: "Password updated", description: "Your password has been changed." });
    },
    onError: (err: Error) => {
      setPwError(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", "/api/brokers/me", {
        password: deletePassword,
      });
      return res.json();
    },
    onMutate: () => setDeleteError(null),
    onSuccess: () => {
      setDeleteOpen(false);
      toast({ title: "Account deleted", description: "Your broker account has been permanently removed." });
      onDeleted();
    },
    onError: (err: Error) => {
      setDeleteError(err.message);
    },
  });

  return (
    <div className="space-y-6">
      <h1
        data-testid="broker-title"
        className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#101112]"
      >
        Settings
      </h1>

      {/* Profile & Contact */}
      <PortalPanel title="Profile & Contact" flush>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            profileMutation.mutate();
          }}
        >
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-name" className={LABEL_CLASS}>
                Full name
              </label>
              <input
                data-testid="input-settings-name"
                id="settings-name"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                required
                minLength={2}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="settings-email" className={LABEL_CLASS}>
                Email address
              </label>
              <input
                data-testid="input-settings-email"
                id="settings-email"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                required
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="settings-phone" className={LABEL_CLASS}>
                Phone
              </label>
              <input
                data-testid="input-settings-phone"
                id="settings-phone"
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="(555) 123-4567"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="settings-company" className={LABEL_CLASS}>
                Company
              </label>
              <input
                data-testid="input-settings-company"
                id="settings-company"
                value={profile.company}
                onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                placeholder="Brokerage or firm name"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#ebecee] bg-[#fafafb] px-5 py-3">
            {profileDirty && (
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    fullName: broker.fullName,
                    email: broker.email,
                    phone: broker.phone ?? "",
                    company: broker.company ?? "",
                  })
                }
                className={SECONDARY_BTN_CLASS}
              >
                Reset
              </button>
            )}
            <button
              data-testid="button-save-profile"
              type="submit"
              disabled={!profileDirty || profileMutation.isPending}
              className={PRIMARY_BTN_CLASS}
            >
              {profileMutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </PortalPanel>

      {/* Password */}
      <PortalPanel title="Password" flush>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            passwordMutation.mutate();
          }}
        >
          <div className="space-y-4 p-5">
            <div className="max-w-md">
              <label htmlFor="settings-current-pw" className={LABEL_CLASS}>
                Current password
              </label>
              <input
                data-testid="input-settings-current-password"
                id="settings-current-pw"
                type="password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
                required
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-new-pw" className={LABEL_CLASS}>
                  New password{" "}
                  <span className="font-normal text-[#898a8d]">(min. 8 characters)</span>
                </label>
                <input
                  data-testid="input-settings-new-password"
                  id="settings-new-pw"
                  type="password"
                  autoComplete="new-password"
                  value={passwords.newPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, newPassword: e.target.value })
                  }
                  required
                  minLength={8}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="settings-confirm-pw" className={LABEL_CLASS}>
                  Confirm new password
                </label>
                <input
                  data-testid="input-settings-confirm-password"
                  id="settings-confirm-pw"
                  type="password"
                  autoComplete="new-password"
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirmPassword: e.target.value })
                  }
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {pwError && (
              <p
                role="alert"
                className="rounded-lg border border-[#ffd9d9] bg-[#ffefef] px-3 py-2 text-[13px] text-[#b42323]"
              >
                {pwError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end border-t border-[#ebecee] bg-[#fafafb] px-5 py-3">
            <button
              data-testid="button-update-password"
              type="submit"
              disabled={
                !passwords.currentPassword ||
                !passwords.newPassword ||
                !passwords.confirmPassword ||
                passwordMutation.isPending
              }
              className={PRIMARY_BTN_CLASS}
            >
              {passwordMutation.isPending ? "Updating..." : "Update password"}
            </button>
          </div>
        </form>
      </PortalPanel>

      {/* Account actions: Sign out & Delete account */}
      <PortalPanel title="Account" flush>
        <div className="divide-y divide-[#ebecee]">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-[13.5px] font-medium text-[#101112]">Log out</div>
              <p className="mt-0.5 text-[12px] text-[#707277]">
                End your session on this device.
              </p>
            </div>
            <button
              type="button"
              data-testid="button-logout"
              onClick={onLogout}
              className={SECONDARY_BTN_CLASS}
            >
              Log out
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-[13.5px] font-medium text-[#b42323]">Delete account</div>
              <p className="mt-0.5 text-[12px] text-[#707277]">
                Permanently remove your broker account and login access.
              </p>
            </div>
            <button
              type="button"
              data-testid="button-delete-account"
              onClick={() => {
                setDeletePassword("");
                setDeleteError(null);
                setDeleteOpen(true);
              }}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-[#ffd9d9] bg-[#ffefef] px-3 text-[12.5px] font-medium text-[#b42323] transition-colors hover:bg-[#ffe2e2]"
            >
              Delete account
            </button>
          </div>
        </div>
      </PortalPanel>

      {/* Delete Account Confirmation Modal */}
      <DialogPrimitive.Root open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content className="nd-portal fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#ebecee] bg-white shadow-[0_8px_28px_-6px_rgba(16,17,18,0.14),0_18px_60px_-4px_rgba(16,17,18,0.14)] focus:outline-none">
            <div className="flex items-start justify-between gap-4 border-b border-[#ebecee] px-6 py-4">
              <div>
                <DialogPrimitive.Title className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#101112]">
                  Delete your account
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-[12.5px] text-[#707277]">
                  This action cannot be undone. Enter your password to confirm.
                </DialogPrimitive.Description>
              </div>
              <DialogPrimitive.Close
                aria-label="Close"
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#707277] transition-colors hover:bg-black/[0.05] hover:text-[#101112]"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                deleteMutation.mutate();
              }}
            >
              <div className="space-y-3 px-6 py-5">
                <div>
                  <label htmlFor="delete-account-password" className={LABEL_CLASS}>
                    Password
                  </label>
                  <input
                    data-testid="input-delete-password"
                    id="delete-account-password"
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    required
                    autoFocus
                    className={INPUT_CLASS}
                  />
                </div>
                {deleteError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-[#ffd9d9] bg-[#ffefef] px-3 py-2 text-[13px] text-[#b42323]"
                  >
                    {deleteError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 rounded-b-2xl border-t border-[#ebecee] bg-[#fafafb] px-6 py-3.5">
                <button
                  type="button"
                  onClick={() => setDeleteOpen(false)}
                  className={SECONDARY_BTN_CLASS}
                >
                  Cancel
                </button>
                <button
                  data-testid="button-confirm-delete-account"
                  type="submit"
                  disabled={!deletePassword || deleteMutation.isPending}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-[#d92d20] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#b42318] disabled:opacity-45"
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete account"}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}

// ── Main Authenticated Broker Portal ──────────────────────────────────────────

export default function BrokerPortalPage() {
  const [, setLocation] = useLocation();
  const [activeView, setActiveView] = useState<BrokerView>("overview");
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const queryClient = useQueryClient();

  const {
    data: broker,
    isLoading,
    isFetching,
  } = useQuery<BrokerProfile | null>({
    queryKey: ["/api/brokers/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  useEffect(() => {
    if (!isLoading && !isFetching && !broker) {
      setLocation("/login?portal=broker");
    }
  }, [isLoading, isFetching, broker, setLocation]);

  const { data: clients = [], isLoading: clientsLoading } = useQuery<BrokerClient[]>({
    queryKey: ["/api/brokers/clients"],
    enabled: Boolean(broker?.agreementSigned),
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/brokers/logout");
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["/api/brokers/me"] });
      queryClient.removeQueries({ queryKey: ["/api/brokers/clients"] });
      setLocation("/login?portal=broker");
    },
  });

  // Loading state
  if (isLoading || (isFetching && !broker)) {
    return (
      <div
        data-testid="page-broker"
        className="nd-portal flex min-h-screen flex-col bg-[#f7f7f8]"
      >
        <header className="flex h-12 items-center border-b border-[#ebecee] bg-white px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-6 items-center justify-center rounded-md bg-[#101112] text-[11px] font-semibold text-white">
              ND
            </span>
            <span className="text-[13.5px] font-semibold text-[#101112]">
              New Dawn Franchising
            </span>
          </div>
        </header>
        <div className="mx-auto w-full max-w-md px-5 py-16">
          <div className="animate-pulse rounded-xl border border-[#ebecee] bg-white p-7 space-y-4">
            <div className="h-5 w-40 rounded bg-[#f4f5f6]" />
            <div className="h-3.5 w-full rounded bg-[#f4f5f6]" />
            <div className="h-9 w-full rounded-lg bg-[#f4f5f6]" />
            <div className="h-9 w-full rounded-lg bg-[#f4f5f6]" />
          </div>
        </div>
      </div>
    );
  }

  // Unauthenticated state redirects to /login?portal=broker
  if (!broker) {
    return null;
  }

  const firstName = broker.fullName.trim().split(/\s+/)[0] || broker.fullName;

  const handleOpenAddClient = () => {
    setShowAddForm(true);
  };

  // Sidebar nav sections
  const navSections: PortalNavSection[] = [
    {
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: LayoutDashboard,
          count: clients.length,
          active: activeView === "overview",
          onClick: () => setActiveView("overview"),
        },
        {
          id: "resources",
          label: "Resources",
          icon: BookOpen,
          dotColor: broker.agreementSigned ? undefined : "amber",
          count: broker.agreementSigned ? undefined : "Action",
          active: activeView === "resources",
          onClick: () => setActiveView("resources"),
        },
      ],
    },
  ];

  const viewLabels: Record<BrokerView, string> = {
    overview: "Overview",
    resources: "Resources",
    settings: "Settings",
  };

  const breadcrumbs: PortalBreadcrumb[] = [
    {
      label: "Broker Portal",
      onClick: activeView !== "overview" ? () => setActiveView("overview") : undefined,
    },
    { label: viewLabels[activeView] },
  ];

  return (
    <PortalShell
      pageTestId="page-broker"
      brandLabel="New Dawn"
      brandSublabel="Broker Portal"
      sections={navSections}
      breadcrumbs={breadcrumbs}
      user={{
        name: broker.fullName,
        subtitle: broker.company || broker.email,
      }}
      onUserClick={() => setActiveView("settings")}
      userActive={activeView === "settings"}
      topBarActions={
        broker.agreementSigned ? (
          <button
            type="button"
            data-testid="button-add-client"
            onClick={handleOpenAddClient}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#101112] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#26282b]"
          >
            <Plus className="size-3.5" />
            Register a Client
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveView("resources")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#fde5a2] bg-[#fff6dc] px-3 text-[12.5px] font-medium text-[#8a5300] transition-colors hover:bg-[#ffefc2]"
          >
            <Clock className="size-3.5" />
            Sign Agreement
          </button>
        )
      }
    >
      <div className="mx-auto max-w-[1040px]">
        {activeView === "overview" && (
          <div className="space-y-6">
            <div>
              <h1
                data-testid="broker-title"
                className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#101112]"
              >
                Hey, {firstName}
              </h1>
              <p
                data-testid="broker-subtitle"
                className="mt-1 text-[13.5px] text-[#707277]"
              >
                {broker.company ? `${broker.company} · ` : ""}
                {broker.email}
              </p>
            </div>

            {!broker.agreementSigned && (
              <AgreementSection
                broker={broker}
                onSigned={() =>
                  queryClient.invalidateQueries({ queryKey: ["/api/brokers/me"] })
                }
              />
            )}

            {broker.agreementSigned ? (
              <ReferredClientsPanel
                clients={clients}
                isLoading={clientsLoading}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                stageFilter={stageFilter}
                onStageFilterChange={setStageFilter}
                onOpenAddModal={() => setShowAddForm(true)}
                denseTable
              />
            ) : (
              <PortalPanel title="Referred Clients" flush>
                <div className="flex items-center gap-3 px-5 py-5 text-[#707277]">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f4f5f6] text-[#707277]">
                    <Lock className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-[#101112]">
                      Client registration is locked
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#707277]">
                      Review and e-sign the Referring Broker Commission Agreement above to start registering clients.
                    </p>
                  </div>
                </div>
              </PortalPanel>
            )}
          </div>
        )}

        {activeView === "resources" && (
          <ResourcesView
            broker={broker}
            onSigned={() =>
              queryClient.invalidateQueries({ queryKey: ["/api/brokers/me"] })
            }
          />
        )}

        {activeView === "settings" && (
          <SettingsView
            broker={broker}
            onUpdated={() =>
              queryClient.invalidateQueries({ queryKey: ["/api/brokers/me"] })
            }
            onLogout={() => logoutMutation.mutate()}
            onDeleted={() => {
              queryClient.removeQueries({ queryKey: ["/api/brokers/me"] });
              queryClient.removeQueries({ queryKey: ["/api/brokers/clients"] });
              setLocation("/login?portal=broker");
            }}
          />
        )}
      </div>

      {broker.agreementSigned && (
        <RegisterClientModal
          open={showAddForm}
          onOpenChange={setShowAddForm}
          onRegistered={() => {
            setStageFilter("all");
            setActiveView("overview");
          }}
        />
      )}
    </PortalShell>
  );
}
