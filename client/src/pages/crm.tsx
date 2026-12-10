import { useState, useEffect, lazy, Suspense } from "react";
const OutreachDesk = lazy(() => import("./outreach-desk"));
import { formatPhone } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import {
  CheckCircle2,
  ChevronDown,
  Edit2,
  Eye,
  FileText,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
  Crosshair,
  Mail,
  BarChart2,
  Clock,
  MapPin,
  TrendingUp,
  Bot,
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  WifiOff,
  Loader2,
  Bell,
  BookOpen,
  Tag,
  Phone,
  Headphones,
  Sparkles,
  ShieldCheck,
  ListPlus,
  ListChecks,
  Globe,
  Inbox,
  Kanban,
  Target,
  CheckSquare,
  FlaskConical,
  UserCheck,
} from "lucide-react";
import { PortalShell, type PortalNavSection } from "@/components/portal/portal-shell";
import {
  PortalAvatar,
  PortalChip,
  PortalPanel,
  PortalStatStrip,
  type PortalTone,
} from "@/components/portal/portal-primitives";
import {
  WEBSITE_LEADS_LIST_NAME,
  isWebsiteCrmClient,
  websiteLeadSourceLabel,
} from "@shared/website-leads";
import { CrmClientDetail } from "./crm-client-detail";
import ProspectFinder from "./prospect-finder";
import AiSearchInsights from "@/components/ai-search-insights";
import EmailCampaigns from "./email-campaigns";
import FacebookTab from "./facebook-tab";
import PhoneCallsTab from "./phone-calls-tab";
import CallQueueTab from "./call-queue-tab";
import EmailDeliverabilityTab from "./email-deliverability-tab";
import { CrmPlaybook } from "./crm-playbook";
import { BulkEnrichDialog } from "@/components/bulk-enrich-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation, useSearch } from "wouter";

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const STATUS_OPTIONS: { value: string; label: string; tone: PortalTone }[] = [
  { value: "new", label: "New Lead", tone: "grey" },
  { value: "broker_outreach", label: "Broker Outreach", tone: "blue" },
  { value: "broker_introduced", label: "Broker Introduced", tone: "teal" },
  { value: "meeting_scheduled", label: "Meeting Scheduled", tone: "amber" },
  { value: "cold_drip", label: "Cold Drip", tone: "grey" },
  { value: "fdd_sent", label: "FDD Sent", tone: "purple" },
  { value: "fdd_signed", label: "FDD Receipt Signed", tone: "purple" },
  { value: "agreement_sent", label: "Agreement Sent", tone: "orange" },
  { value: "agreement_signed", label: "Agreement Signed", tone: "amber" },
  { value: "wire_received", label: "Wire Received", tone: "green" },
  { value: "active", label: "Active Franchisee", tone: "green" },
  { value: "declined", label: "Declined", tone: "red" },
  // Legacy statuses (kept for backwards compatibility)
  { value: "contacted", label: "Contacted", tone: "amber" },
  { value: "fdd_reviewed", label: "FDD Reviewed", tone: "blue" },
  { value: "receipt_signed", label: "Receipt Signed", tone: "teal" },
  { value: "franchise_agreement", label: "Franchise Agreement", tone: "orange" },
];

const TEMPERATURE_OPTIONS: { value: string; label: string; tone: PortalTone }[] = [
  { value: "cold",      label: "Cold",      tone: "blue" },
  { value: "warm",      label: "Warm",      tone: "amber" },
  { value: "hot",       label: "Hot",       tone: "red" },
  { value: "qualified", label: "Qualified", tone: "green" },
  { value: "closed",    label: "Closed",    tone: "grey" },
];

function TemperatureBadge({ value }: { value?: string | null }) {
  if (!value) return null;
  const opt = TEMPERATURE_OPTIONS.find((t) => t.value === value);
  if (!opt) return null;
  return (
    <PortalChip tone={opt.tone} dot>
      {opt.label}
    </PortalChip>
  );
}

interface CrmClient {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  country?: string | null;
  address?: string | null;
  status: string;
  fddSent: boolean;
  receiptSigned: boolean;
  brokerId?: string | null;
  notes?: string | null;
  lastContactedAt?: string | null;
  lastContactMethod?: string | null;
  investmentAmount?: string | null;
  citizenship?: string | null;
  visaType?: string | null;
  languagePreference?: string | null;
  linkedinUrl?: string | null;
  leadSource?: string | null;
  companyName?: string | null;
  profession?: string | null;
  leadTemperature?: string | null;
  tags?: string[] | null;
  emailStatus?: string | null;        // valid | risky | invalid | unknown
  emailVerifiedAt?: string | null;
  emailScore?: number | null;
  suggestedEmail?: string | null;
  // Set when this email opted out via the unsubscribe link (overlaid from the
  // DNC list by GET /api/crm/clients) — campaigns will never email them again.
  unsubscribedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface BrokerOption {
  id: string;
  fullName: string;
  email: string;
  company?: string;
}

function StatusBadge({ status }: { status: string }) {
  const opt = STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];
  return (
    <span data-testid={`badge-status-${status}`} className="inline-flex">
      <PortalChip tone={opt.tone} dot>
        {opt.label}
      </PortalChip>
    </span>
  );
}

// Email deliverability flag from the Hunter.io bulk verifier. Rendered on each
// contact so a bad address is impossible to miss (red), with risky/valid states
// and a subtle "unverified" until the contact has been checked.
function EmailStatusBadge({ status, score }: { status?: string | null; score?: number | null }) {
  if (!status) return null;
  const map: Record<string, { tone: PortalTone; label: string; Icon: typeof CheckCircle }> = {
    valid:   { tone: "green", label: "Email valid", Icon: CheckCircle },
    risky:   { tone: "amber", label: "Email risky", Icon: AlertCircle },
    invalid: { tone: "red",   label: "Bad email",   Icon: XCircle },
    unknown: { tone: "grey",  label: "Unverified",  Icon: AlertCircle },
  };
  const m = map[status];
  if (!m) return null;
  const showScore = typeof score === "number" && status !== "invalid" && status !== "unknown";
  return (
    <span data-testid={`badge-email-${status}`} className="inline-flex">
      <PortalChip tone={m.tone} icon={m.Icon}>
        {m.label}{showScore ? ` · ${score}` : ""}
      </PortalChip>
    </span>
  );
}

function ClientForm({
  client,
  brokers,
  onSave,
  onCancel,
  onBrokerCreated,
  isPending,
}: {
  client?: CrmClient;
  brokers: BrokerOption[];
  onSave: (data: any) => void;
  onCancel: () => void;
  onBrokerCreated: (broker: BrokerOption) => void;
  isPending: boolean;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    fullName: client?.fullName || "",
    email: client?.email || "",
    phone: client?.phone || "",
    country: client?.country || "",
    address: client?.address || "",
    status: client?.status || "new",
    fddSent: client?.fddSent || false,
    receiptSigned: client?.receiptSigned || false,
    brokerId: client?.brokerId || "",
    notes: client?.notes || "",
    investmentAmount: client?.investmentAmount || "",
    citizenship: client?.citizenship || "",
    visaType: client?.visaType || "",
    languagePreference: client?.languagePreference || "",
    linkedinUrl: client?.linkedinUrl || "",
    leadSource: client?.leadSource || "",
    companyName: client?.companyName || "",
    profession: client?.profession || "",
    leadTemperature: client?.leadTemperature || "",
  });

  const [showNewBroker, setShowNewBroker] = useState(false);
  const [creatingBroker, setCreatingBroker] = useState(false);
  const [newBroker, setNewBroker] = useState({ fullName: "", email: "", phone: "", company: "" });

  const handleAddBroker = async () => {
    if (!newBroker.fullName.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    setCreatingBroker(true);
    try {
      const res = await apiRequest("POST", "/api/crm/brokers", {
        fullName: newBroker.fullName.trim(),
        email: newBroker.email.trim() || undefined,
        phone: newBroker.phone.trim() || undefined,
        company: newBroker.company.trim() || undefined,
      });
      const created: BrokerOption = await res.json();
      onBrokerCreated(created);
      setForm((f) => ({ ...f, brokerId: created.id }));
      setNewBroker({ fullName: "", email: "", phone: "", company: "" });
      setShowNewBroker(false);
      toast({ title: "Broker added", description: `${created.fullName} has been added.` });
    } catch (err: any) {
      toast({ title: "Failed to add broker", description: err.message, variant: "destructive" });
    } finally {
      setCreatingBroker(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          ...form,
          phone: form.phone || undefined,
          country: form.country || undefined,
          address: form.address || undefined,
          brokerId: form.brokerId || null,
          notes: form.notes || undefined,
          investmentAmount: form.investmentAmount || undefined,
          citizenship: form.citizenship || undefined,
          visaType: form.visaType || undefined,
          languagePreference: form.languagePreference || undefined,
          linkedinUrl: form.linkedinUrl || undefined,
          leadSource: form.leadSource || undefined,
          companyName: form.companyName || undefined,
          profession: form.profession || undefined,
          leadTemperature: form.leadTemperature || null,
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="crm-name">Full name *</Label>
          <Input data-testid="input-crm-name" id="crm-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
        </div>
        <div>
          <Label htmlFor="crm-email">Email *</Label>
          <Input data-testid="input-crm-email" id="crm-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </div>
        <div>
          <Label htmlFor="crm-phone">Phone (with country code)</Label>
          <Input data-testid="input-crm-phone" id="crm-phone" type="tel" placeholder="+1 915 555 0100" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-country">Country of Residence</Label>
          <Input data-testid="input-crm-country" id="crm-country" placeholder="e.g. Mexico" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="crm-address">Address</Label>
          <Input data-testid="input-crm-address" id="crm-address" placeholder="Street, City, State, Zip / Postal Code" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-citizenship">Citizenship</Label>
          <Input id="crm-citizenship" placeholder="e.g. Mexican" value={form.citizenship} onChange={(e) => setForm({ ...form, citizenship: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-investment">Investment Amount</Label>
          <Input id="crm-investment" placeholder="e.g. $150,000" value={form.investmentAmount} onChange={(e) => setForm({ ...form, investmentAmount: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-visa">Visa Type</Label>
          <Input id="crm-visa" placeholder="e.g. E-2" value={form.visaType} onChange={(e) => setForm({ ...form, visaType: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-language">Language Preference</Label>
          <Input id="crm-language" placeholder="e.g. Spanish" value={form.languagePreference} onChange={(e) => setForm({ ...form, languagePreference: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-company">Company</Label>
          <Input id="crm-company" placeholder="Employer or business name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-profession">Profession</Label>
          <Input id="crm-profession" placeholder="e.g. Real estate investor" value={form.profession} onChange={(e) => setForm({ ...form, profession: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-lead-source">Lead Source</Label>
          <Input id="crm-lead-source" placeholder="e.g. Facebook, Referral" value={form.leadSource} onChange={(e) => setForm({ ...form, leadSource: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="crm-linkedin">LinkedIn URL</Label>
          <Input id="crm-linkedin" placeholder="https://linkedin.com/in/…" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="crm-status">Status</Label>
          <div className="relative">
            <select
              data-testid="select-crm-status"
              id="crm-status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring appearance-none"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted-foreground" />
          </div>
        </div>
        <div>
          <Label htmlFor="crm-temperature">Lead Temperature</Label>
          <div className="relative">
            <select
              data-testid="select-crm-temperature"
              id="crm-temperature"
              value={form.leadTemperature}
              onChange={(e) => setForm({ ...form, leadTemperature: e.target.value })}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring appearance-none"
            >
              <option value="">— Not set —</option>
              {TEMPERATURE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted-foreground" />
          </div>
        </div>
        <div>
          <Label htmlFor="crm-broker">Referring broker</Label>
          <div className="relative">
            <select
              data-testid="select-crm-broker"
              id="crm-broker"
              value={showNewBroker ? "__add_new__" : form.brokerId}
              onChange={(e) => {
                if (e.target.value === "__add_new__") {
                  setShowNewBroker(true);
                } else {
                  setShowNewBroker(false);
                  setForm({ ...form, brokerId: e.target.value });
                }
              }}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring appearance-none"
            >
              <option value="">Direct client (no broker)</option>
              {brokers.map((b) => (
                <option key={b.id} value={b.id}>{b.fullName}{b.company ? ` — ${b.company}` : ""}</option>
              ))}
              <option value="__add_new__">＋ Add new broker…</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted-foreground" />
          </div>

          {showNewBroker && (
            <div className="mt-3 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-4 space-y-3">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide">New broker details</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label className="text-xs">Full name *</Label>
                  <input
                    data-testid="input-new-broker-name"
                    type="text"
                    placeholder="Jane Smith"
                    value={newBroker.fullName}
                    onChange={(e) => setNewBroker({ ...newBroker, fullName: e.target.value })}
                    className="mt-1 flex h-8 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <input
                    data-testid="input-new-broker-email"
                    type="email"
                    placeholder="jane@example.com"
                    value={newBroker.email}
                    onChange={(e) => setNewBroker({ ...newBroker, email: e.target.value })}
                    className="mt-1 flex h-8 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <input
                    data-testid="input-new-broker-phone"
                    type="tel"
                    placeholder="+1 555 000 0000"
                    value={newBroker.phone}
                    onChange={(e) => setNewBroker({ ...newBroker, phone: e.target.value })}
                    className="mt-1 flex h-8 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div className="col-span-2">
                  <Label className="text-xs">Company / Firm</Label>
                  <input
                    data-testid="input-new-broker-company"
                    type="text"
                    placeholder="Smith Immigration LLC"
                    value={newBroker.company}
                    onChange={(e) => setNewBroker({ ...newBroker, company: e.target.value })}
                    className="mt-1 flex h-8 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Button
                  data-testid="button-save-new-broker"
                  type="button"
                  size="sm"
                  onClick={handleAddBroker}
                  disabled={creatingBroker}
                >
                  {creatingBroker ? "Adding…" : "Add broker"}
                </Button>
                <Button
                  data-testid="button-cancel-new-broker"
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowNewBroker(false);
                    setNewBroker({ fullName: "", email: "", phone: "", company: "" });
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            data-testid="checkbox-fdd"
            type="checkbox"
            checked={form.fddSent}
            onChange={(e) => setForm({ ...form, fddSent: e.target.checked })}
            className="size-4 rounded border-gray-300"
          />
          <span className="text-sm font-medium">FDD sent</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            data-testid="checkbox-receipt"
            type="checkbox"
            checked={form.receiptSigned}
            onChange={(e) => setForm({ ...form, receiptSigned: e.target.checked })}
            className="size-4 rounded border-gray-300"
          />
          <span className="text-sm font-medium">Receipt page signed</span>
        </label>
      </div>

      <div>
        <Label htmlFor="crm-notes">Notes</Label>
        <textarea
          data-testid="input-crm-notes"
          id="crm-notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          rows={3}
          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
        />
      </div>

      <div className="flex gap-3 justify-end">
        <Button data-testid="button-crm-cancel" type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button data-testid="button-crm-save" type="submit" disabled={isPending}>
          {isPending ? "Saving..." : client ? "Update client" : "Add client"}
        </Button>
      </div>
    </form>
  );
}

// ─── Franchisees Tab ─────────────────────────────────────────────────────────
function FranchiseesTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", territory: "" });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: franchisees = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/franchisee/admin/franchisees"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/franchisee/admin/franchisees", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message || "Failed to create"); }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/franchisee/admin/franchisees"] });
      setShowCreate(false);
      setForm({ firstName: "", lastName: "", email: "", password: "", territory: "" });
      toast({ title: "Franchisee created", description: "Login credentials sent to their email." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const toggleAccess = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: boolean }) => {
      const res = await fetch(`/api/franchisee/admin/franchisees/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/franchisee/admin/franchisees"] }),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const statusBadge = (f: any) => {
    if (!f.trainingAccess) return <PortalChip tone="grey" dot>Inactive</PortalChip>;
    if (f.marketingAccess) return <PortalChip tone="purple" dot>Full Access</PortalChip>;
    if (f.checklistComplete) return <PortalChip tone="blue" dot>Training</PortalChip>;
    return <PortalChip tone="amber" dot>Onboarding</PortalChip>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#101112]">Franchisee Accounts</h2>
          <p className="mt-0.5 text-[13px] text-[#707277] tabular-nums">
            {franchisees.length} franchisee{franchisees.length !== 1 ? "s" : ""} registered
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(!showCreate)}
          className="h-8 gap-1.5 rounded-lg bg-[#101112] px-3 text-[13px] font-medium text-white hover:bg-[#26282b]"
        >
          <UserPlus className="size-3.5" /> Add Franchisee
        </Button>
      </div>

      {showCreate && (
        <PortalPanel title="Create New Franchisee">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>First Name</Label><Input value={form.firstName} onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} /></div>
            <div><Label>Last Name</Label><Input value={form.lastName} onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} /></div>
            <div><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></div>
            <div><Label>Password</Label><Input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} /></div>
            <div className="sm:col-span-2"><Label>Territory</Label><Input value={form.territory} placeholder="e.g. El Paso, TX" onChange={e => setForm(p => ({ ...p, territory: e.target.value }))} /></div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              onClick={() => createMutation.mutate(form)}
              disabled={createMutation.isPending}
              className="h-8 rounded-lg bg-[#101112] px-3 text-[13px] font-medium text-white hover:bg-[#26282b]"
            >
              {createMutation.isPending ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : null}
              Create Account
            </Button>
            <Button variant="outline" className="h-8 rounded-lg border-[#dfe1e5] text-[13px]" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </PortalPanel>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12"><Loader2 className="size-5 animate-spin text-[#707277]" /></div>
      ) : franchisees.length === 0 ? (
        <PortalPanel className="text-center py-8">
          <Users className="mx-auto mb-3 size-8 text-[#898a8d]" />
          <p className="text-[14px] font-medium text-[#101112]">No franchisees yet</p>
          <p className="mt-1 text-[13px] text-[#707277]">Add your first franchisee to get started.</p>
        </PortalPanel>
      ) : (
        <PortalPanel flush>
          <div className="divide-y divide-[#ebecee]">
            {franchisees.map((f: any) => (
              <div key={f.id}>
                <div
                  className="flex cursor-pointer items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-[#fafafb]"
                  onClick={() => setExpandedId(expandedId === f.id ? null : f.id)}
                >
                  <PortalAvatar name={`${f.firstName || ""} ${f.lastName || ""}`.trim() || f.email} size="sm" tone="ink" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[13.5px] font-semibold text-[#101112]">{f.firstName} {f.lastName}</p>
                      {statusBadge(f)}
                    </div>
                    <p className="mt-0.5 truncate text-[12.5px] text-[#707277]">
                      {f.email} {f.territory && `· ${f.territory}`}
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-3">
                    <a
                      href="/training"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[12px] font-medium text-[#266df0] hover:underline"
                      onClick={e => e.stopPropagation()}
                    >
                      Portal ↗
                    </a>
                    <ChevronDown className={`size-4 text-[#898a8d] transition-transform ${expandedId === f.id ? "rotate-180" : ""}`} />
                  </div>
                </div>
                {expandedId === f.id && (
                  <div className="grid gap-4 border-t border-[#ebecee] bg-[#fafafb] px-5 py-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">Access Control</p>
                      <div className="space-y-2">
                        <label className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={!!f.trainingAccess}
                            onChange={e => toggleAccess.mutate({ id: f.id, field: "trainingAccess", value: e.target.checked })}
                            className="size-4 rounded border-[#cfd2d7] accent-[#101112]"
                          />
                          <span className="text-[13px] text-[#101112]">Training Academy Access</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={!!f.marketingAccess}
                            onChange={e => toggleAccess.mutate({ id: f.id, field: "marketingAccess", value: e.target.checked })}
                            className="size-4 rounded border-[#cfd2d7] accent-[#101112]"
                          />
                          <span className="text-[13px] text-[#101112]">
                            Marketing Academy Access <span className="text-[12px] text-[#707277]">(override gate)</span>
                          </span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <p className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">Status</p>
                      <div className="space-y-1.5 text-[13px] text-[#4c4e52] tabular-nums">
                        <div className="flex justify-between">
                          <span>Checklist</span>
                          <span className={f.checklistComplete ? "font-medium text-[#06764c]" : "font-medium text-[#a44106]"}>
                            {f.checklistComplete ? "Complete" : "Pending"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Joined</span>
                          <span>{f.createdAt ? new Date(f.createdAt).toLocaleDateString() : "—"}</span>
                        </div>
                        {f.territory && (
                          <div className="flex justify-between">
                            <span>Territory</span>
                            <span className="font-medium text-[#101112]">{f.territory}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </PortalPanel>
      )}
    </div>
  );
}

// ─── Reports Tab ──────────────────────────────────────────────────────────────
const STATUS_LABEL: Record<string, string> = {
  new: "New Lead", broker_outreach: "Broker Outreach", broker_introduced: "Broker Introduced",
  meeting_scheduled: "Meeting Scheduled", cold_drip: "Cold Drip", fdd_sent: "FDD Sent",
  fdd_signed: "FDD Receipt Signed", agreement_sent: "Agreement Sent", agreement_signed: "Agreement Signed",
  wire_received: "Wire Received", active: "Active Franchisee", declined: "Declined",
};

function ReportsTab() {
  const [reportsSubTab, setReportsSubTab] = useState<"analytics" | "playbook">("analytics");
  const { data: report, isLoading } = useQuery<any>({ queryKey: ["/api/crm/reports"] });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 border-b border-[#ebecee] pb-3">
        <button
          data-testid="tab-reports-analytics"
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all ${
            reportsSubTab === "analytics"
              ? "bg-[#f4f5f6] text-[#101112] ring-1 ring-inset ring-black/[0.06]"
              : "text-[#707277] hover:bg-black/[0.03] hover:text-[#101112]"
          }`}
          onClick={() => setReportsSubTab("analytics")}
        >
          <BarChart2 className="size-3.5" /> Analytics
        </button>
        <button
          data-testid="tab-reports-playbook"
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-all ${
            reportsSubTab === "playbook"
              ? "bg-[#f4f5f6] text-[#101112] ring-1 ring-inset ring-black/[0.06]"
              : "text-[#707277] hover:bg-black/[0.03] hover:text-[#101112]"
          }`}
          onClick={() => setReportsSubTab("playbook")}
        >
          <BookOpen className="size-3.5" /> Playbook
        </button>
      </div>

      {reportsSubTab === "playbook" && <CrmPlaybook />}

      {reportsSubTab === "analytics" && <ReportsAnalytics report={report} isLoading={isLoading} />}
    </div>
  );
}

function ReportsAnalytics({ report, isLoading }: { report: any; isLoading: boolean }) {
  if (isLoading) return (
    <div className="flex h-32 items-center justify-center text-[13px] text-[#707277]">Loading report…</div>
  );
  if (!report) return null;

  const statusOrder = ["new","broker_outreach","broker_introduced","meeting_scheduled","cold_drip","fdd_sent","fdd_signed","agreement_sent","agreement_signed","wire_received","active","declined"];
  const maxCount = Math.max(...Object.values(report.byStatus as Record<string,number>).map(Number), 1);

  return (
    <div className="space-y-6">
      {/* Key stats */}
      <PortalStatStrip
        items={[
          { label: "Total Leads", value: report.total, tone: "default" },
          { label: "FDD Sent", value: report.fddSent, tone: "blue", hint: `${report.receiptSigned} receipts signed` },
          { label: "Wire Received", value: report.wireReceived, tone: "amber" },
          { label: "Active / Closed", value: report.active, tone: "green" },
        ]}
      />

      {/* Pipeline funnel */}
      <PortalPanel title="Pipeline by Stage" meta="Distribution across investor lifecycle">
        <div className="space-y-2.5 pt-1">
          {statusOrder.map(status => {
            const count = (report.byStatus as Record<string,number>)[status] || 0;
            const pct = Math.round((count / maxCount) * 100);
            return (
              <div key={status} className="flex items-center gap-3">
                <div className="w-36 shrink-0 text-right text-[12px] text-[#707277]">{STATUS_LABEL[status] || status}</div>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#f4f5f6]">
                  <div className="h-full rounded-full bg-[#101112] transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="w-8 shrink-0 text-right text-[12px] font-semibold text-[#101112] tabular-nums">{count}</div>
              </div>
            );
          })}
        </div>
      </PortalPanel>

      <div className="grid gap-6 md:grid-cols-2">
        <PortalPanel title="Top Countries">
          {(report.byCountry as [string,number][]).length === 0 ? (
            <p className="text-[13px] text-[#707277]">No country data yet.</p>
          ) : (
            <div className="divide-y divide-[#ebecee]">
              {(report.byCountry as [string,number][]).map(([country, count]) => (
                <div key={country} className="flex items-center justify-between py-2 text-[13px]">
                  <span className="text-[#4c4e52]">{country}</span>
                  <span className="font-semibold text-[#101112] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          )}
        </PortalPanel>

        <PortalPanel title="Lead Sources">
          {(report.byLeadSource as [string,number][]).length === 0 ? (
            <p className="text-[13px] text-[#707277]">No lead source data yet.</p>
          ) : (
            <div className="divide-y divide-[#ebecee]">
              {(report.byLeadSource as [string,number][]).map(([source, count]) => (
                <div key={source} className="flex items-center justify-between py-2 text-[13px]">
                  <span className="text-[#4c4e52]">{source}</span>
                  <span className="font-semibold text-[#101112] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          )}
        </PortalPanel>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <PortalPanel title="Last Contacted">
          <div className="divide-y divide-[#ebecee] text-[13px]">
            {[
              ["Today", report.lastContactedBuckets.today, "green" as PortalTone],
              ["This week", report.lastContactedBuckets.week, "blue" as PortalTone],
              ["This month", report.lastContactedBuckets.month, "amber" as PortalTone],
              ["Over a month ago", report.lastContactedBuckets.older, "orange" as PortalTone],
              ["Never contacted", report.lastContactedBuckets.never, "red" as PortalTone],
            ].map(([label, count, tone]) => (
              <div key={label as string} className="flex items-center justify-between py-2">
                <span className="text-[#4c4e52]">{label as string}</span>
                <PortalChip tone={tone as PortalTone} dot className="tabular-nums">
                  {count as number}
                </PortalChip>
              </div>
            ))}
          </div>
        </PortalPanel>

        <PortalPanel title="Contact Methods Used">
          {Object.keys(report.byContactMethod).length === 0 ? (
            <p className="text-[13px] text-[#707277]">No contact data yet.</p>
          ) : (
            <div className="divide-y divide-[#ebecee] text-[13px]">
              {Object.entries(report.byContactMethod as Record<string,number>).map(([method, count]) => (
                <div key={method} className="flex items-center justify-between py-2">
                  <span className="capitalize text-[#4c4e52]">{method}</span>
                  <span className="font-semibold text-[#101112] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          )}
        </PortalPanel>
      </div>

      <PortalPanel title="Lead Temperature Breakdown">
        {Object.keys(report.byTemperature || {}).length === 0 ? (
          <p className="text-[13px] text-[#707277]">No temperature data yet — set a temperature on client records.</p>
        ) : (
          <div className="flex flex-wrap gap-3 pt-1">
            {TEMPERATURE_OPTIONS.map((t) => {
              const count = (report.byTemperature as Record<string,number>)[t.value] || 0;
              return (
                <div key={t.value} className="flex min-w-[116px] flex-col items-start gap-2 rounded-xl border border-[#ebecee] bg-white px-4 py-3">
                  <PortalChip tone={t.tone} dot>{t.label}</PortalChip>
                  <span className="text-[22px] font-semibold tracking-[-0.02em] text-[#101112] tabular-nums">{count}</span>
                </div>
              );
            })}
            {(report.byTemperature as Record<string,number>)["unset"] > 0 && (
              <div className="flex min-w-[116px] flex-col items-start gap-2 rounded-xl border border-[#ebecee] bg-white px-4 py-3">
                <PortalChip tone="grey" dot>Not set</PortalChip>
                <span className="text-[22px] font-semibold tracking-[-0.02em] text-[#101112] tabular-nums">
                  {(report.byTemperature as Record<string,number>)["unset"]}
                </span>
              </div>
            )}
          </div>
        )}
      </PortalPanel>
    </div>
  );
}

export default function CrmPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<CrmClient | null>(null);
  const [selectedClient, setSelectedClient] = useState<CrmClient | null>(null);
  const [deleteClientId, setDeleteClientId] = useState<string | null>(null);
  const [followUpClient, setFollowUpClient] = useState<CrmClient | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [emailFilter, setEmailFilter] = useState<"all" | "bad">("all");
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkEnrichOpen, setBulkEnrichOpen] = useState(false);
  const [bulkTagInput, setBulkTagInput] = useState("");
  const [bulkTagMode, setBulkTagMode] = useState<"merge" | "replace">("merge");
  const [editingTagsId, setEditingTagsId] = useState<string | null>(null);
  const [inlineTagInput, setInlineTagInput] = useState("");
  const [filterListId, setFilterListId] = useState<string | null>(null);
  const [filterWebsite, setFilterWebsite] = useState(() => new URLSearchParams(search).get("source") === "website");
  const [addToListId, setAddToListId] = useState<string>("");
  const [newListName, setNewListName] = useState("");

  const urlParams = new URLSearchParams(search);
  const urlTab = urlParams.get("tab") as "clients" | "prospects" | "ai-insights" | "emails" | "facebook" | "reports" | "deliverability" | "api-status" | "franchisees" | "phone-calls" | "call-queue" | "outreach-desk" | null;

  const [crmTab, setCrmTabState] = useState<"clients" | "prospects" | "ai-insights" | "emails" | "facebook" | "reports" | "deliverability" | "api-status" | "franchisees" | "phone-calls" | "call-queue" | "outreach-desk">(
    urlTab && ["clients","prospects","ai-insights","emails","facebook","reports","deliverability","api-status","franchisees","phone-calls","call-queue","outreach-desk"].includes(urlTab) ? urlTab : "outreach-desk"
  );

  const setCrmTab = (tab: typeof crmTab) => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState(null, "", url);
    setCrmTabState(tab);
  };

  const {
    data: authData,
    isLoading: authLoading,
    isFetching: authFetching,
  } = useQuery<{ role: string; name?: string; email?: string } | null>({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  useEffect(() => {
    if (!authLoading && !authFetching && (!authData || authData.role !== "admin")) {
      setLocation("/login?portal=staff");
    }
  }, [authData, authLoading, authFetching, setLocation]);

  const { data: clients = [], isLoading } = useQuery<CrmClient[]>({
    queryKey: ["/api/crm/clients"],
  });

  const { data: brokers = [] } = useQuery<BrokerOption[]>({
    queryKey: ["/api/crm/brokers"],
  });

  const { data: brokerClients = [] } = useQuery<any[]>({
    queryKey: ["/api/crm/broker-clients"],
    staleTime: 0,
  });

  const { data: prospectLists = [] } = useQuery<{ id: string; name: string; count: number }[]>({
    queryKey: ["/api/crm/prospect-lists"],
  });

  const { data: crmTags = [] } = useQuery<string[]>({
    queryKey: ["/api/crm/client-tags"],
  });

  const { data: crmLists = [] } = useQuery<{ id: string; name: string; count: number }[]>({
    queryKey: ["/api/crm/lists"],
  });

  // Seamless.AI auto-sync status — drives the "Sync from Seamless" button + the
  // "last synced …" caption. Polls so the caption stays fresh while the cron runs.
  const { data: seamlessSync } = useQuery<{
    configured: boolean;
    cron: string;
    running: boolean;
    last: { fetched: number; imported: number; skipped: number; lastRunAt: string | null; error: string | null };
  }>({
    queryKey: ["/api/seamless/sync/status"],
    refetchInterval: 60_000,
  });

  // Pull the Seamless org contacts into the CRM tab now (the cron also runs every
  // few minutes). New clients land here; assign them to a list from the CRM tab.
  const syncSeamlessMutation = useMutation({
    mutationFn: async () => {
      // Manual click = a FULL pull of your Seamless contacts (the cron stays
      // incremental). So the button always re-fetches everything, even when the
      // background watermark is already current.
      const res = await apiRequest("POST", "/api/seamless/sync", { full: true });
      return res.json() as Promise<{ fetched: number; imported: number; skipped: number; error: string | null; note?: string }>;
    },
    onSuccess: (data) => {
      if (data.note) {
        toast({ title: data.note });
      } else if (data.error) {
        toast({ title: "Seamless sync finished with an error", description: data.error, variant: "destructive" });
      } else {
        toast({
          title: `Synced ${data.fetched} Seamless contact${data.fetched !== 1 ? "s" : ""}`,
          description: `${data.imported} new in CRM · ${data.skipped} already here`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/seamless/sync/status"] });
    },
    onError: (err: Error) => toast({ title: "Seamless sync failed", description: err.message, variant: "destructive" }),
  });

  const { data: apolloSync } = useQuery<{
    configured: boolean;
    cron: string;
    running: boolean;
    last: { fetched: number; imported: number; skipped: number; listAdded: number; lastRunAt: string | null; error: string | null };
  }>({
    queryKey: ["/api/apollo/sync/status"],
    refetchInterval: 60_000,
  });

  const syncApolloMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/apollo/sync", { full: true });
      return res.json() as Promise<{ fetched: number; imported: number; skipped: number; listAdded: number; error: string | null; note?: string }>;
    },
    onSuccess: (data) => {
      if (data.note) {
        toast({ title: data.note });
      } else if (data.error) {
        toast({ title: "Apollo sync finished with an error", description: data.error, variant: "destructive" });
      } else {
        toast({
          title: `Synced ${data.fetched} Apollo contact${data.fetched !== 1 ? "s" : ""}`,
          description: `${data.imported} new in CRM · ${data.listAdded} list membership${data.listAdded !== 1 ? "s" : ""} added`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospect-lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/apollo/sync/status"] });
    },
    onError: (err: Error) => toast({ title: "Apollo sync failed", description: err.message, variant: "destructive" }),
  });

  // Members of the list currently used as a filter (only fetched when one is active).
  const { data: listMembers = [] } = useQuery<CrmClient[]>({
    queryKey: ["/api/crm/lists", filterListId, "members"],
    queryFn: async () => (await apiRequest("GET", `/api/crm/lists/${filterListId}/members`)).json(),
    enabled: !!filterListId,
  });

  const websiteListId = crmLists.find((l) => l.name === WEBSITE_LEADS_LIST_NAME)?.id ?? null;
  const { data: websiteListMembers = [] } = useQuery<CrmClient[]>({
    queryKey: ["/api/crm/lists", websiteListId, "members"],
    queryFn: async () => (await apiRequest("GET", `/api/crm/lists/${websiteListId}/members`)).json(),
    enabled: !!websiteListId,
  });
  const websiteMemberIds = new Set(websiteListMembers.map((c) => c.id));
  const isWebsiteLead = (c: CrmClient) => isWebsiteCrmClient(c) || websiteMemberIds.has(c.id);
  const websiteLeadCount = clients.filter(isWebsiteLead).length;

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/crm/clients", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      setShowForm(false);
      toast({ title: "Client added", description: "New client has been added to the CRM." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/crm/clients/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      setEditingClient(null);
      toast({ title: "Client updated", description: "Client information has been updated." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/crm/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      toast({ title: "Client deleted" });
    },
    onError: (err: Error) => {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    },
  });

  const followUpMutation = useMutation({
    mutationFn: async (client: CrmClient) => {
      const res = await apiRequest("POST", `/api/crm/clients/${client.id}/send-follow-up-email`);
      return { record: await res.json(), client };
    },
    onSuccess: ({ client }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      toast({
        title: "Follow-up sent",
        description: `Dylan's introduction email was sent to ${client.fullName}.`,
      });
      setFollowUpClient(null);
    },
    onError: (err: Error) => {
      toast({ title: "Send failed", description: err.message, variant: "destructive" });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["/api/auth/me"] });
      setLocation("/login?portal=staff");
    },
  });

  const importBrokerClient = useMutation({
    mutationFn: async (bc: any) => {
      const res = await apiRequest("POST", "/api/crm/clients", {
        fullName: `${bc.firstName} ${bc.lastName}`,
        email: bc.email,
        phone: bc.phone,
        brokerId: bc.brokerId,
        status: "new",
        fddSent: false,
        receiptSigned: false,
      });
      const created = await res.json();
      await apiRequest("POST", `/api/crm/broker-clients/${bc.id}/mark-imported`);
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/broker-clients"] });
      toast({ title: "Client imported", description: "Broker referral has been added to the CRM." });
    },
  });

  const dismissBrokerClient = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/crm/broker-clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/broker-clients"] });
      toast({ title: "Referral dismissed" });
    },
  });

  const bulkTagsMutation = useMutation({
    mutationFn: async ({ ids, tags, mode }: { ids: string[]; tags: string[]; mode: "merge" | "replace" }) => {
      const res = await apiRequest("POST", "/api/crm/clients/bulk-tags", { ids, tags, mode });
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/client-tags"] });
      setSelectedIds(new Set());
      setBulkTagInput("");
      toast({ title: `Tags updated on ${vars.ids.length} client${vars.ids.length !== 1 ? "s" : ""}` });
    },
    onError: () => toast({ title: "Failed to update tags", variant: "destructive" }),
  });

  // Verify selected clients' emails via Hunter.io; flags bad addresses and finds
  // replacements server-side (results are persisted, so the UI updates on refetch).
  const bulkVerifyMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      // Chunk to the server's per-request cap so a large selection isn't silently
      // truncated — verify ALL selected contacts, aggregating the summary.
      const CHUNK = 25;
      const agg = { total: 0, valid: 0, risky: 0, invalid: 0, unknown: 0, suggested: 0 };
      for (let i = 0; i < ids.length; i += CHUNK) {
        const res = await apiRequest("POST", "/api/crm/clients/bulk-verify-emails", { ids: ids.slice(i, i + CHUNK) });
        const data = (await res.json()) as { summary: typeof agg };
        (Object.keys(agg) as (keyof typeof agg)[]).forEach((k) => { agg[k] += data.summary?.[k] ?? 0; });
      }
      return { summary: agg };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      setSelectedIds(new Set());
      const s = data.summary;
      toast({
        title: `Verified ${s.total} email${s.total !== 1 ? "s" : ""}`,
        description: `${s.valid} valid · ${s.risky} risky · ${s.invalid} bad${s.suggested ? ` · ${s.suggested} replacement${s.suggested !== 1 ? "s" : ""} found` : ""}`,
      });
    },
    onError: (err: Error) => toast({ title: "Verification failed", description: err.message, variant: "destructive" }),
  });

  // Apply a Hunter-suggested replacement email to a client and reset its flag so
  // it can be re-verified. Reuses the standard client PATCH endpoint.
  const applySuggestedEmailMutation = useMutation({
    mutationFn: async ({ id, email }: { id: string; email: string }) => {
      const res = await apiRequest("PATCH", `/api/crm/clients/${id}`, {
        email,
        emailStatus: "unknown",
        emailScore: null,
        suggestedEmail: null,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      toast({ title: "Email updated", description: "Re-verify to confirm the new address." });
    },
    onError: (err: Error) => toast({ title: "Couldn't update email", description: err.message, variant: "destructive" }),
  });

  const updateTagsMutation = useMutation({
    mutationFn: async ({ id, tags }: { id: string; tags: string[] }) => {
      const res = await apiRequest("PATCH", `/api/crm/clients/${id}`, { tags });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/client-tags"] });
      setEditingTagsId(null);
      setInlineTagInput("");
    },
    onError: () => toast({ title: "Failed to update tags", variant: "destructive" }),
  });

  // Add selected clients to a list (existing one, or a new one created on the fly).
  const addToListMutation = useMutation({
    mutationFn: async ({ ids, listId, newName }: { ids: string[]; listId: string | null; newName?: string }) => {
      let targetId = listId;
      if (!targetId) {
        const created = await apiRequest("POST", "/api/crm/lists", { name: newName });
        targetId = (await created.json()).id as string;
      }
      const res = await apiRequest("POST", `/api/crm/lists/${targetId}/members`, { clientIds: ids });
      const data = await res.json();
      return { added: data.added as number, requested: ids.length, listId: targetId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/lists", data.listId, "members"] });
      // The list is mirrored into a prospect_list so campaigns can select it —
      // refresh the campaign-facing queries (global staleTime is Infinity).
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospect-lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/enroll-candidates"] });
      setSelectedIds(new Set());
      setNewListName("");
      setAddToListId("");
      const skipped = data.requested - data.added;
      toast({
        title: `Added ${data.added} contact${data.added !== 1 ? "s" : ""} to list`,
        description: skipped > 0 ? `${skipped} already in the list` : undefined,
      });
    },
    onError: () => toast({ title: "Failed to add to list", variant: "destructive" }),
  });

  const removeFromListMutation = useMutation({
    mutationFn: async ({ ids, listId }: { ids: string[]; listId: string }) => {
      const res = await apiRequest("POST", `/api/crm/lists/${listId}/members/remove`, { clientIds: ids });
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/lists", vars.listId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospect-lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/enroll-candidates"] });
      setSelectedIds(new Set());
      toast({ title: `Removed ${vars.ids.length} contact${vars.ids.length !== 1 ? "s" : ""} from list` });
    },
    onError: () => toast({ title: "Failed to remove from list", variant: "destructive" }),
  });

  const submitAddToList = () => {
    if (!addToListId || selectedIds.size === 0) return;
    if (addToListId === "__new__" && !newListName.trim()) return;
    addToListMutation.mutate({
      ids: Array.from(selectedIds),
      listId: addToListId === "__new__" ? null : addToListId,
      newName: addToListId === "__new__" ? newListName.trim() : undefined,
    });
  };

  const getBrokerName = (brokerId: string | null | undefined) => {
    if (!brokerId) return null;
    const broker = brokers.find((b) => b.id === brokerId);
    return broker ? broker.fullName : null;
  };

  const HOT_STATUSES = ["meeting_scheduled", "fdd_sent", "fdd_signed", "agreement_sent", "agreement_signed", "wire_received"];
  const listMemberIds = new Set(listMembers.map((c) => c.id));
  const filteredClients = clients.filter((c) => {
    const matchesSearch = !searchTerm ||
      c.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      filterStatus === "all"
        ? true
        : filterStatus === "__hot__"
          ? HOT_STATUSES.includes(c.status)
          : filterStatus === "__fdd__"
            ? c.fddSent
            : filterStatus === "__receipt__"
              ? c.receiptSigned
              : filterStatus === "__active__"
                ? c.status === "active" || c.status === "wire_received"
                : c.status === filterStatus;
    const matchesTag = !filterTag || (c.tags && c.tags.includes(filterTag));
    const matchesList = !filterListId || listMemberIds.has(c.id);
    const matchesWebsite = !filterWebsite || isWebsiteLead(c);
    const matchesEmail = emailFilter === "all" || c.emailStatus === "invalid";
    return matchesSearch && matchesStatus && matchesTag && matchesList && matchesWebsite && matchesEmail;
  });

  const badEmailCount = clients.filter((c) => c.emailStatus === "invalid").length;

  const unimportedBrokerClients = brokerClients.filter((bc: any) => !bc.importedAt);

  const stats = {
    total: clients.length,
    hotLeads: clients.filter((c) => HOT_STATUSES.includes(c.status)).length,
    fddSent: clients.filter((c) => c.fddSent).length,
    receiptSigned: clients.filter((c) => c.receiptSigned).length,
    active: clients.filter((c) => c.status === "active" || c.status === "wire_received").length,
  };

  const TAB_LABELS: Record<typeof crmTab, string> = {
    "outreach-desk": "Outreach Desk",
    clients: "Investor CRM",
    prospects: "Lead Research",
    "ai-insights": "AI Insights",
    emails: "Campaigns",
    deliverability: "Deliverability",
    facebook: "Paid Marketing",
    reports: "Reports & Analytics",
    "api-status": "API Status",
    franchisees: "Franchisees",
    "call-queue": "Call Queue",
    "phone-calls": "Phone Calls",
  };

  const sidebarSections: PortalNavSection[] = [
    {
      title: "Inbox & Pipeline",
      items: [
        {
          id: "lead-inbox",
          label: "Lead Inbox",
          href: "/crm",
          icon: Inbox,
        },
        {
          id: "outreach-desk",
          label: "Outreach Desk",
          icon: Headphones,
          active: crmTab === "outreach-desk",
          onClick: () => setCrmTab("outreach-desk"),
          testId: "tab-crm-outreach-desk",
        },
        {
          id: "clients",
          label: "Investor CRM",
          icon: Users,
          count: clients.length,
          active: crmTab === "clients",
          onClick: () => setCrmTab("clients"),
          testId: "tab-crm-clients",
        },
        {
          id: "prospects",
          label: "Lead Research",
          icon: Crosshair,
          active: crmTab === "prospects",
          onClick: () => setCrmTab("prospects"),
          testId: "tab-crm-prospects",
        },
        {
          id: "ai-insights",
          label: "AI Insights",
          icon: Sparkles,
          active: crmTab === "ai-insights",
          onClick: () => setCrmTab("ai-insights"),
          testId: "tab-crm-ai-insights",
        },
        {
          id: "emails",
          label: "Campaigns",
          icon: Mail,
          active: crmTab === "emails",
          onClick: () => setCrmTab("emails"),
          testId: "tab-crm-emails",
        },
        {
          id: "deliverability",
          label: "Deliverability",
          icon: ShieldCheck,
          active: crmTab === "deliverability",
          onClick: () => setCrmTab("deliverability"),
          testId: "tab-crm-deliverability",
        },
        {
          id: "facebook",
          label: "Paid Marketing",
          icon: TrendingUp,
          active: crmTab === "facebook",
          onClick: () => setCrmTab("facebook"),
          testId: "tab-crm-facebook",
        },
        {
          id: "call-queue",
          label: "Call Queue",
          icon: Headphones,
          active: crmTab === "call-queue",
          onClick: () => setCrmTab("call-queue"),
          testId: "tab-crm-call-queue",
        },
        {
          id: "phone-calls",
          label: "Phone Calls",
          icon: Phone,
          active: crmTab === "phone-calls",
          onClick: () => setCrmTab("phone-calls"),
          testId: "tab-crm-phone-calls",
        },
      ],
    },
    {
      title: "Attorney CRM",
      items: [
        { id: "attorney-contacts", label: "Contacts", href: "/crm/contacts", icon: Users },
        { id: "attorney-pipeline", label: "Pipeline", href: "/crm/pipeline", icon: Kanban },
        { id: "attorney-segments", label: "Segments", href: "/crm/segments", icon: Target },
        { id: "attorney-tasks", label: "Tasks", href: "/crm/tasks", icon: CheckSquare },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          id: "franchisees",
          label: "Franchisees",
          icon: Users,
          active: crmTab === "franchisees",
          onClick: () => setCrmTab("franchisees"),
          testId: "tab-crm-franchisees",
        },
        {
          id: "reports",
          label: "Reports & Analytics",
          icon: BarChart2,
          active: crmTab === "reports",
          onClick: () => setCrmTab("reports"),
          testId: "tab-crm-reports",
        },
        {
          id: "seo",
          label: "SEO Command",
          icon: TrendingUp,
          onClick: () => setLocation("/seo"),
          testId: "tab-crm-seo",
        },
        {
          id: "agent",
          label: "AI Agent",
          icon: Bot,
          onClick: () => setLocation("/agent"),
          testId: "tab-crm-agent",
        },
        {
          id: "api-status",
          label: "API Status",
          icon: Activity,
          active: crmTab === "api-status",
          onClick: () => setCrmTab("api-status"),
          testId: "tab-crm-api-status",
        },
        {
          id: "run-tests",
          label: "Run Tests",
          href: "/crm/tests",
          icon: FlaskConical,
        },
      ],
    },
  ];

  if (authLoading || !authData || authData.role !== "admin") {
    return (
      <div className="nd-portal flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="size-5 animate-spin text-[#707277]" />
      </div>
    );
  }

  const activeTabLabel = TAB_LABELS[crmTab];
  const staffDisplayName = authData.name || authData.email || "Staff Admin";
  const isFullBleedTab = crmTab === "outreach-desk" || crmTab === "facebook";

  return (
    <PortalShell
      pageTestId="page-crm"
      brandLabel="New Dawn"
      brandSublabel="Staff Workspace"
      sections={sidebarSections}
      breadcrumbs={[
        { label: "Staff Workspace", onClick: () => setCrmTab("clients") },
        { label: activeTabLabel },
      ]}
      user={{
        name: staffDisplayName,
        subtitle: "New Dawn Franchising",
      }}
      onLogout={() => logoutMutation.mutate()}
      logoutTestId="button-admin-logout"
      fullBleed={isFullBleedTab}
      topBarActions={
        crmTab === "clients" ? (
          <Button
            data-testid="button-add-crm-client"
            size="sm"
            className="h-8 gap-1.5 rounded-lg bg-[#101112] px-3 text-[12.5px] font-medium text-white hover:bg-[#26282b]"
            onClick={() => { setShowForm(true); setEditingClient(null); }}
          >
            <Plus className="size-3.5" /> Add Client
          </Button>
        ) : null
      }
    >
      {crmTab !== "clients" && (
        <h1 data-testid="crm-title" className="sr-only">
          New Dawn Workspace — {activeTabLabel}
        </h1>
      )}

      <div style={{ display: crmTab === "prospects" ? "block" : "none" }}>
        <ProspectFinder />
      </div>

      {crmTab === "outreach-desk" && (
        <Suspense fallback={<div className="p-12 text-center text-[13px] text-[#707277]">Loading Outreach Desk…</div>}>
          <OutreachDesk />
        </Suspense>
      )}

      {crmTab === "ai-insights" && <AiSearchInsights />}

      {crmTab === "emails" && <EmailCampaigns />}

      {crmTab === "deliverability" && <EmailDeliverabilityTab />}

      {crmTab === "facebook" && <FacebookTab />}

      {crmTab === "reports" && <ReportsTab />}

      {crmTab === "api-status" && <ApiStatusTab />}

      {crmTab === "franchisees" && <FranchiseesTab />}

      {crmTab === "call-queue" && <CallQueueTab />}

      {crmTab === "phone-calls" && <PhoneCallsTab />}

      {crmTab === "clients" && (
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Page Header */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 data-testid="crm-title" className="text-[22px] font-semibold tracking-[-0.025em] text-[#101112]">
                Investor CRM
              </h1>
              <p className="mt-0.5 text-[13px] text-[#707277]">
                New Dawn Franchising — Investor pipeline, FDD milestones & broker referrals
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {seamlessSync?.configured !== false && (
                <div className="flex flex-col items-end">
                  <Button
                    data-testid="button-sync-seamless"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 rounded-lg border-[#dfe1e5] bg-white px-3 text-[12.5px] font-medium text-[#101112] hover:bg-[#f4f5f6]"
                    onClick={() => syncSeamlessMutation.mutate()}
                    disabled={syncSeamlessMutation.isPending || seamlessSync?.running}
                    title="Pull your Seamless.AI contacts into the CRM. Then use 'Add to list' to build a campaign audience."
                  >
                    {syncSeamlessMutation.isPending || seamlessSync?.running ? (
                      <><Loader2 className="size-3.5 animate-spin" /> Syncing…</>
                    ) : (
                      <><RefreshCw className="size-3.5 text-[#707277]" /> Sync Seamless</>
                    )}
                  </Button>
                  {seamlessSync?.last?.lastRunAt && (
                    <span className="mt-0.5 text-[11px] text-[#898a8d] tabular-nums">
                      Synced {timeAgo(seamlessSync.last.lastRunAt)}
                      {seamlessSync.last.error ? " · errored" : ""}
                    </span>
                  )}
                </div>
              )}
              {apolloSync?.configured !== false && (
                <div className="flex flex-col items-end">
                  <Button
                    data-testid="button-sync-apollo"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 rounded-lg border-[#dfe1e5] bg-white px-3 text-[12.5px] font-medium text-[#101112] hover:bg-[#f4f5f6]"
                    onClick={() => syncApolloMutation.mutate()}
                    disabled={syncApolloMutation.isPending || apolloSync?.running}
                    title="Pull your Apollo.io saved contacts into the CRM and mirror Apollo lists into CRM lists for campaigns."
                  >
                    {syncApolloMutation.isPending || apolloSync?.running ? (
                      <><Loader2 className="size-3.5 animate-spin" /> Syncing…</>
                    ) : (
                      <><RefreshCw className="size-3.5 text-[#707277]" /> Sync Apollo</>
                    )}
                  </Button>
                  {apolloSync?.last?.lastRunAt && (
                    <span className="mt-0.5 text-[11px] text-[#898a8d] tabular-nums">
                      Synced {timeAgo(apolloSync.last.lastRunAt)}
                      {apolloSync.last.error ? " · errored" : ""}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* KPI Metric Strip — Ramp / Attio hairline-divided tabular-nums */}
          <span data-testid="stat-hot" className="sr-only">{stats.hotLeads}</span>
          <PortalStatStrip
            items={[
              {
                label: "Total Leads",
                value: stats.total,
                testId: "stat-total",
                tone: "default",
                hint: `${stats.hotLeads} active in pipeline`,
                active: filterStatus === "all" && !filterWebsite && !filterTag && !filterListId && emailFilter === "all",
                onClick: () => {
                  setFilterStatus("all");
                  setFilterWebsite(false);
                  setFilterTag(null);
                  setFilterListId(null);
                  setEmailFilter("all");
                },
              },
              {
                label: "FDD Sent",
                value: stats.fddSent,
                testId: "stat-fdd",
                tone: "blue",
                hint: "Disclosure delivered",
                active: filterStatus === "__fdd__",
                onClick: () => setFilterStatus(filterStatus === "__fdd__" ? "all" : "__fdd__"),
              },
              {
                label: "Receipts Signed",
                value: stats.receiptSigned,
                testId: "stat-receipt",
                tone: "amber",
                hint: "Item 23 acknowledged",
                active: filterStatus === "__receipt__",
                onClick: () => setFilterStatus(filterStatus === "__receipt__" ? "all" : "__receipt__"),
              },
              {
                label: "Active / Closed",
                value: stats.active,
                testId: "stat-active",
                tone: "green",
                hint: "Wire received or active",
                active: filterStatus === "__active__",
                onClick: () => setFilterStatus(filterStatus === "__active__" ? "all" : "__active__"),
              },
            ]}
          />

          {/* Broker Referrals Pending Import — Crisp PortalPanel */}
          {unimportedBrokerClients.length > 0 && (
            <PortalPanel
              flush
              title="Broker referrals pending import"
              meta={
                <PortalChip tone="amber" dot className="tabular-nums">
                  {unimportedBrokerClients.length} pending
                </PortalChip>
              }
            >
              <div className="divide-y divide-[#ebecee]">
                {unimportedBrokerClients.map((bc: any) => (
                  <div key={bc.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[#fafafb]">
                    <div className="flex min-w-0 items-center gap-3">
                      <PortalAvatar name={`${bc.firstName || ""} ${bc.lastName || ""}`.trim() || bc.email} size="sm" tone="subtle" />
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-medium text-[#101112]">
                          {bc.firstName} {bc.lastName}
                        </div>
                        <div className="truncate text-[12px] text-[#707277]">
                          {bc.email} &middot; Referred by <span className="font-medium text-[#4c4e52]">{bc.brokerName}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        data-testid={`button-import-${bc.id}`}
                        size="sm"
                        className="h-7 rounded-md bg-[#101112] px-2.5 text-[12px] font-medium text-white hover:bg-[#26282b]"
                        onClick={() => importBrokerClient.mutate(bc)}
                        disabled={importBrokerClient.isPending}
                      >
                        Import to CRM
                      </Button>
                      <Button
                        data-testid={`button-dismiss-${bc.id}`}
                        size="sm"
                        variant="ghost"
                        className="h-7 rounded-md px-2.5 text-[12px] text-[#707277] hover:bg-[#ffefef] hover:text-[#b42323]"
                        onClick={() => dismissBrokerClient.mutate(bc.id)}
                        disabled={dismissBrokerClient.isPending}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </PortalPanel>
          )}

          {/* Compact Filter & Facets Strip (Sources, Lists, Tags) */}
          <div className="rounded-xl border border-[#ebecee] bg-[#fafafb] px-4 py-3 space-y-2.5">
            {/* Search & Primary Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-[#898a8d]" />
                <Input
                  data-testid="input-crm-search"
                  placeholder="Search clients by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-8 rounded-lg border-[#dfe1e5] bg-white pl-8 text-[13px] placeholder:text-[#898a8d] focus-visible:ring-1 focus-visible:ring-[#101112]"
                />
              </div>
              <div className="relative">
                <select
                  data-testid="select-filter-status"
                  value={filterStatus.startsWith("__") ? "all" : filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="flex h-8 appearance-none bg-none rounded-lg border border-[#dfe1e5] bg-white pl-3 pr-8 text-[12.5px] font-medium text-[#101112] transition-colors hover:border-[#cfd2d7] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#101112]"
                  style={{ appearance: "none", WebkitAppearance: "none", backgroundImage: "none" }}
                >
                  <option value="all">All statuses</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-2 size-3.5 text-[#898a8d]" />
              </div>
              {(badEmailCount > 0 || emailFilter === "bad") && (
                <button
                  type="button"
                  data-testid="button-filter-bad-emails"
                  onClick={() => setEmailFilter(emailFilter === "bad" ? "all" : "bad")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12.5px] font-medium transition-colors tabular-nums ${
                    emailFilter === "bad"
                      ? "border-[#ffd9d9] bg-[#ffefef] text-[#b42323]"
                      : "border-[#dfe1e5] bg-white text-[#b42323] hover:bg-[#ffefef]"
                  }`}
                  title="Show only contacts flagged with a bad email"
                >
                  <XCircle className="size-3.5" /> Bad emails ({badEmailCount})
                </button>
              )}
              {(filterStatus !== "all" || filterTag || filterListId || filterWebsite || emailFilter === "bad" || searchTerm) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus("all");
                    setFilterTag(null);
                    setFilterListId(null);
                    setFilterWebsite(false);
                    setEmailFilter("all");
                    setSearchTerm("");
                  }}
                  className="ml-auto inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-[#707277] hover:bg-black/[0.04] hover:text-[#101112]"
                >
                  <X className="size-3" /> Reset filters
                </button>
              )}
            </div>

            {/* Sources + Lists + Tags inline facet rows */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#ebecee] pt-2.5">
              {/* Sources */}
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">
                  <Globe className="size-3" /> Sources
                </span>
                <button
                  type="button"
                  data-testid="filter-source-website"
                  onClick={() => setFilterWebsite((on) => !on)}
                  className={`inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-[12px] font-medium transition-colors tabular-nums ${
                    filterWebsite
                      ? "border-[#101112] bg-[#101112] text-white"
                      : "border-[#dfe1e5] bg-white text-[#4c4e52] hover:border-[#cfd2d7] hover:text-[#101112]"
                  }`}
                >
                  <span>Website Leads</span>
                  <span className={`text-[11px] ${filterWebsite ? "text-white/75" : "text-[#898a8d]"}`}>
                    {websiteLeadCount}
                  </span>
                  {filterWebsite && <X className="size-3" />}
                </button>
              </div>

              {/* Lists */}
              {crmLists.length > 0 && (
                <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto scrollbar-tab">
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">
                    <ListChecks className="size-3" /> Lists
                  </span>
                  {filterListId && (
                    <button
                      type="button"
                      onClick={() => setFilterListId(null)}
                      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-[#101112] bg-[#101112] px-2 text-[12px] font-medium text-white"
                    >
                      {crmLists.find(l => l.id === filterListId)?.name ?? "List"} <X className="size-3" />
                    </button>
                  )}
                  {[...crmLists]
                    .sort((a, b) => (a.name === WEBSITE_LEADS_LIST_NAME ? -1 : b.name === WEBSITE_LEADS_LIST_NAME ? 1 : 0))
                    .filter(l => l.id !== filterListId)
                    .map(list => (
                      <button
                        type="button"
                        key={list.id}
                        onClick={() => setFilterListId(list.id)}
                        className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md border border-[#dfe1e5] bg-white px-2 text-[12px] font-medium text-[#4c4e52] transition-colors hover:border-[#cfd2d7] hover:text-[#101112] tabular-nums"
                      >
                        <span>{list.name}</span>
                        <span className="text-[11px] text-[#898a8d]">{list.count}</span>
                      </button>
                    ))}
                </div>
              )}

              {/* Tags */}
              {crmTags.length > 0 && (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#898a8d]">
                    <Tag className="size-3" /> Tags
                  </span>
                  {filterTag && (
                    <button
                      type="button"
                      onClick={() => setFilterTag(null)}
                      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-[#101112] bg-[#101112] px-2 text-[12px] font-medium text-white"
                    >
                      {filterTag} <X className="size-3" />
                    </button>
                  )}
                  {crmTags.filter(t => t !== filterTag).map(tag => {
                    const count = clients.filter(c => c.tags && c.tags.includes(tag)).length;
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => setFilterTag(tag)}
                        className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md border border-[#dfe1e5] bg-white px-2 text-[12px] font-medium text-[#4c4e52] transition-colors hover:border-[#cfd2d7] hover:text-[#101112] tabular-nums"
                      >
                        <span>{tag}</span>
                        <span className="text-[11px] text-[#898a8d]">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Add / Edit Client Form */}
          {(showForm || editingClient) && (
            <PortalPanel title={editingClient ? "Edit Client" : "Add New Client"}>
              <ClientForm
                client={editingClient || undefined}
                brokers={brokers}
                onSave={(data) => {
                  if (editingClient) {
                    updateMutation.mutate({ id: editingClient.id, data });
                  } else {
                    createMutation.mutate(data);
                  }
                }}
                onCancel={() => { setShowForm(false); setEditingClient(null); }}
                onBrokerCreated={() => queryClient.invalidateQueries({ queryKey: ["/api/crm/brokers"] })}
                isPending={createMutation.isPending || updateMutation.isPending}
              />
            </PortalPanel>
          )}

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && (
            <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2.5 rounded-xl border border-[#dfe1e5] bg-[#f7f7f8] px-4 py-2.5 shadow-sm">
              <span className="text-[13px] font-semibold text-[#101112] tabular-nums">
                {selectedIds.size} selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-[12px] font-medium text-[#707277] underline underline-offset-2 hover:text-[#101112]"
              >
                Clear
              </button>
              <span className="h-4 w-px bg-[#dfe1e5]" />
              <Button
                size="sm"
                data-testid="button-bulk-enrich"
                className="h-7 gap-1.5 rounded-md bg-[#101112] px-2.5 text-[12px] font-medium text-white hover:bg-[#26282b]"
                onClick={() => setBulkEnrichOpen(true)}
                title="Find email, phone & LinkedIn for the selected clients"
              >
                <Sparkles className="size-3" /> Enrich
              </Button>
              <Button
                size="sm"
                variant="outline"
                data-testid="button-bulk-verify-emails"
                className="h-7 gap-1.5 rounded-md border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#101112] hover:bg-[#f4f5f6]"
                disabled={bulkVerifyMutation.isPending}
                onClick={() => bulkVerifyMutation.mutate(Array.from(selectedIds))}
                title="Verify the selected emails with Hunter.io and flag bad ones"
              >
                {bulkVerifyMutation.isPending ? <Loader2 className="size-3 animate-spin" /> : <Mail className="size-3 text-[#707277]" />}
                Verify emails
              </Button>
              {/* Add selected to a list (existing or new) */}
              <div className="flex items-center gap-1.5">
                <select
                  data-testid="select-add-to-list"
                  value={addToListId}
                  onChange={(e) => setAddToListId(e.target.value)}
                  className="h-7 rounded-md border border-[#dfe1e5] bg-white px-2 text-[12px] text-[#101112] focus:outline-none"
                >
                  <option value="">Add to list…</option>
                  {crmLists.map((l) => (
                    <option key={l.id} value={l.id}>{l.name} ({l.count})</option>
                  ))}
                  <option value="__new__">+ New list…</option>
                </select>
                {addToListId === "__new__" && (
                  <input
                    data-testid="input-new-list-name"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") submitAddToList(); }}
                    placeholder="New list name"
                    className="h-7 w-32 rounded-md border border-[#dfe1e5] bg-white px-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-[#101112]"
                  />
                )}
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="button-add-to-list"
                  className="h-7 gap-1 rounded-md border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#101112] hover:bg-[#f4f5f6]"
                  disabled={addToListMutation.isPending || !addToListId || (addToListId === "__new__" && !newListName.trim())}
                  onClick={submitAddToList}
                >
                  <ListPlus className="size-3" /> Add
                </Button>
                {filterListId && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 rounded-md border-[#ffd9d9] bg-white px-2.5 text-[12px] text-[#b42323] hover:bg-[#ffefef]"
                    disabled={removeFromListMutation.isPending}
                    onClick={() => removeFromListMutation.mutate({ ids: Array.from(selectedIds), listId: filterListId })}
                    title={`Remove selected from "${crmLists.find(l => l.id === filterListId)?.name ?? "list"}"`}
                  >
                    Remove from list
                  </Button>
                )}
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <select
                  value={bulkTagMode}
                  onChange={(e) => setBulkTagMode(e.target.value as "merge" | "replace")}
                  className="h-7 rounded-md border border-[#dfe1e5] bg-white px-2 text-[12px] text-[#101112] focus:outline-none"
                >
                  <option value="merge">Add tags</option>
                  <option value="replace">Replace tags</option>
                </select>
                <input
                  data-testid="input-bulk-tag"
                  value={bulkTagInput}
                  onChange={(e) => setBulkTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && bulkTagInput.trim()) {
                      bulkTagsMutation.mutate({
                        ids: Array.from(selectedIds),
                        tags: bulkTagInput.split(",").map(t => t.trim()).filter(Boolean),
                        mode: bulkTagMode,
                      });
                    }
                  }}
                  placeholder="tag1, tag2…"
                  className="h-7 w-32 rounded-md border border-[#dfe1e5] bg-white px-2.5 text-[12px] focus:outline-none focus:ring-1 focus:ring-[#101112]"
                />
                <Button
                  size="sm"
                  className="h-7 rounded-md bg-[#101112] px-2.5 text-[12px] font-medium text-white hover:bg-[#26282b]"
                  disabled={!bulkTagInput.trim() || bulkTagsMutation.isPending}
                  onClick={() => bulkTagsMutation.mutate({
                    ids: Array.from(selectedIds),
                    tags: bulkTagInput.split(",").map(t => t.trim()).filter(Boolean),
                    mode: bulkTagMode,
                  })}
                >
                  Apply
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 rounded-md px-2 text-[12px] text-[#707277] hover:bg-black/[0.04] hover:text-[#101112]"
                  disabled={bulkTagsMutation.isPending}
                  onClick={() => { if (confirm(`Remove ALL tags from ${selectedIds.size} client(s)?`)) bulkTagsMutation.mutate({ ids: Array.from(selectedIds), tags: [], mode: "replace" }); }}
                >
                  Clear tags
                </Button>
              </div>
            </div>
          )}

          {/* Client Directory Panel — High-Density Attio / Clay Hairline Rows */}
          {isLoading ? (
            <PortalPanel flush>
              <div className="divide-y divide-[#ebecee]">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="animate-pulse px-5 py-4">
                    <div className="h-4 w-1/3 rounded bg-[#f4f5f6]" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-[#f4f5f6]" />
                  </div>
                ))}
              </div>
            </PortalPanel>
          ) : filteredClients.length === 0 ? (
            <PortalPanel className="py-10 text-center">
              <Users className="mx-auto size-8 text-[#cfd2d7]" />
              <p className="mt-3 text-[13.5px] font-medium text-[#101112]">
                {clients.length === 0
                  ? "No clients yet"
                  : filterWebsite
                    ? "No website form submissions match your filters"
                    : "No clients match your search or filter"}
              </p>
              <p className="mt-1 text-[12.5px] text-[#707277]">
                {clients.length === 0
                  ? 'Click "Add Client" in the top bar to create your first investor record.'
                  : "Try adjusting or resetting your active filters."}
              </p>
            </PortalPanel>
          ) : (
            <PortalPanel flush>
              {/* Select-all header strip */}
              <div className="flex items-center justify-between border-b border-[#ebecee] bg-[#f7f7f8] px-5 py-2.5">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    data-testid="checkbox-select-all"
                    checked={filteredClients.length > 0 && filteredClients.every(c => selectedIds.has(c.id))}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds(new Set(filteredClients.map(c => c.id)));
                      else setSelectedIds(new Set());
                    }}
                    className="size-3.5 cursor-pointer rounded border-[#cfd2d7] accent-[#101112]"
                  />
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#707277] tabular-nums">
                    {selectedIds.size > 0
                      ? `${selectedIds.size} of ${filteredClients.length} selected`
                      : `${filteredClients.length} client${filteredClients.length !== 1 ? "s" : ""}`}
                  </span>
                </label>
                <span className="hidden text-[11px] font-medium uppercase tracking-[0.05em] text-[#898a8d] sm:inline">
                  Actions
                </span>
              </div>

              {/* Client Rows */}
              <div className="divide-y divide-[#ebecee]">
                {filteredClients.map((client) => {
                  const isSelected = selectedIds.has(client.id);
                  return (
                    <div
                      key={client.id}
                      data-testid={`crm-client-${client.id}`}
                      className={`px-5 py-3.5 transition-colors ${
                        isSelected ? "bg-[#f4f5f6]" : "bg-white hover:bg-[#fafafb]"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          {/* Checkbox */}
                          <div className="shrink-0 pt-1">
                            <input
                              type="checkbox"
                              data-testid={`checkbox-client-${client.id}`}
                              checked={isSelected}
                              onChange={(e) => {
                                const next = new Set(selectedIds);
                                if (e.target.checked) next.add(client.id); else next.delete(client.id);
                                setSelectedIds(next);
                              }}
                              className="size-3.5 cursor-pointer rounded border-[#cfd2d7] accent-[#101112]"
                            />
                          </div>

                          <PortalAvatar name={client.fullName || client.email} size="sm" tone="subtle" className="mt-0.5 hidden sm:inline-flex" />

                          <div className="min-w-0 flex-1">
                            {/* Row 1: name + semantic Exude chips */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => { setSelectedClient(client); setShowForm(false); setEditingClient(null); }}
                                className="text-left text-[13.5px] font-semibold text-[#101112] hover:underline underline-offset-2"
                              >
                                {client.fullName}
                              </button>
                              <StatusBadge status={client.status} />
                              {client.leadTemperature ? (
                                <TemperatureBadge value={client.leadTemperature} />
                              ) : (
                                <PortalChip tone="grey">No temp</PortalChip>
                              )}
                              {client.fddSent && (
                                <PortalChip tone="purple" icon={FileText}>FDD</PortalChip>
                              )}
                              {client.receiptSigned && (
                                <PortalChip tone="teal" icon={CheckCircle2}>Receipt</PortalChip>
                              )}
                              <EmailStatusBadge status={client.emailStatus} score={client.emailScore} />
                              {client.unsubscribedAt && (
                                <span
                                  title={`Unsubscribed ${new Date(client.unsubscribedAt).toLocaleDateString()} — suppressed from all campaigns`}
                                  data-testid="badge-unsubscribed"
                                  className="inline-flex"
                                >
                                  <PortalChip tone="orange" dot>Unsubscribed</PortalChip>
                                </span>
                              )}
                            </div>

                            {/* Row 2: contact metadata */}
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#707277] tabular-nums">
                              <span className="text-[#4c4e52]">{client.email}</span>
                              {client.phone && <span>· {formatPhone(client.phone)}</span>}
                              {client.country && <span>· {client.country}</span>}
                            </div>

                            {/* Suggested replacement email when bad */}
                            {client.emailStatus === "invalid" && client.suggestedEmail && (
                              <div className="mt-1.5 flex items-center gap-2 text-[12px]">
                                <span className="text-[#707277]">
                                  Suggested: <span className="font-medium text-[#101112]">{client.suggestedEmail}</span>
                                </span>
                                <button
                                  type="button"
                                  data-testid={`button-apply-email-${client.id}`}
                                  disabled={applySuggestedEmailMutation.isPending && applySuggestedEmailMutation.variables?.id === client.id}
                                  onClick={() => applySuggestedEmailMutation.mutate({ id: client.id, email: client.suggestedEmail! })}
                                  className="inline-flex h-5 items-center rounded-md bg-[#e7f9f0] px-2 text-[11.5px] font-medium text-[#06764c] ring-1 ring-inset ring-[#c8f2dd] hover:bg-[#d5f5e5] disabled:opacity-50"
                                >
                                  Apply
                                </button>
                              </div>
                            )}

                            {/* Row 3: referral source + timestamps */}
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#898a8d] tabular-nums">
                              {getBrokerName(client.brokerId) ? (
                                <span className="inline-flex items-center gap-1 font-medium text-[#101112]">
                                  <UserCheck className="size-3 text-[#266df0]" />
                                  Referred by {getBrokerName(client.brokerId)}
                                </span>
                              ) : websiteLeadSourceLabel(client.leadSource) ? (
                                <span className="font-medium text-[#266df0]">{websiteLeadSourceLabel(client.leadSource)}</span>
                              ) : isWebsiteCrmClient(client) ? (
                                <span className="font-medium text-[#266df0]">Website</span>
                              ) : (
                                <span>Direct client</span>
                              )}
                              <span>
                                · Added {new Date(client.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                              </span>
                              {client.lastContactedAt && (
                                <span className="inline-flex items-center gap-1">
                                  · <Clock className="size-3 shrink-0" />
                                  Last contacted {new Date(client.lastContactedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                  {client.lastContactMethod && ` via ${client.lastContactMethod}`}
                                </span>
                              )}
                            </div>

                            {client.address && (
                              <div className="mt-1 flex items-center gap-1 text-[12px] text-[#707277]">
                                <MapPin className="size-3 shrink-0 text-[#898a8d]" />
                                {client.address}
                              </div>
                            )}
                            {client.notes && (
                              <div className="mt-1 line-clamp-1 text-[12px] text-[#707277]">
                                {client.notes}
                              </div>
                            )}

                            {/* Row: Tags */}
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {(client.tags || []).map(tag => (
                                <span
                                  key={tag}
                                  className="group inline-flex h-[21px] cursor-pointer items-center gap-1 rounded-md bg-[#f4f5f6] px-2 text-[11.5px] font-medium text-[#4c4e52] ring-1 ring-inset ring-[#e8e9ec] transition-colors hover:bg-[#ebecee] hover:text-[#101112]"
                                  onClick={() => setFilterTag(tag)}
                                  title="Click to filter by this tag"
                                >
                                  <Tag className="size-2.5 text-[#898a8d]" />
                                  {tag}
                                  <button
                                    type="button"
                                    className="ml-0.5 opacity-0 transition-opacity group-hover:opacity-100 text-[#898a8d] hover:text-[#b42323]"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const newTags = (client.tags || []).filter(t => t !== tag);
                                      updateTagsMutation.mutate({ id: client.id, tags: newTags });
                                    }}
                                    title="Remove tag"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}

                              {editingTagsId === client.id ? (
                                <span className="inline-flex items-center gap-1">
                                  <input
                                    autoFocus
                                    value={inlineTagInput}
                                    onChange={(e) => setInlineTagInput(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && inlineTagInput.trim()) {
                                        const newTags = [...new Set([...(client.tags || []), ...inlineTagInput.split(",").map(t => t.trim()).filter(Boolean)])];
                                        updateTagsMutation.mutate({ id: client.id, tags: newTags });
                                      }
                                      if (e.key === "Escape") { setEditingTagsId(null); setInlineTagInput(""); }
                                    }}
                                    placeholder="tag1, tag2…"
                                    className="h-6 w-28 rounded-md border border-[#cfd2d7] bg-white px-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-[#101112]"
                                  />
                                  <button
                                    type="button"
                                    className="text-[12px] font-medium text-[#101112] underline underline-offset-2"
                                    onClick={() => {
                                      if (inlineTagInput.trim()) {
                                        const newTags = [...new Set([...(client.tags || []), ...inlineTagInput.split(",").map(t => t.trim()).filter(Boolean)])];
                                        updateTagsMutation.mutate({ id: client.id, tags: newTags });
                                      } else { setEditingTagsId(null); }
                                    }}
                                  >Save</button>
                                  <button
                                    type="button"
                                    className="text-[12px] text-[#898a8d] hover:text-[#101112]"
                                    onClick={() => { setEditingTagsId(null); setInlineTagInput(""); }}
                                  >
                                    <X className="size-3" />
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`button-add-tag-${client.id}`}
                                  onClick={() => { setEditingTagsId(client.id); setInlineTagInput(""); }}
                                  className="inline-flex h-[21px] items-center gap-0.5 rounded-md border border-dashed border-[#cfd2d7] px-2 text-[11.5px] text-[#898a8d] transition-colors hover:border-[#898a8d] hover:text-[#101112]"
                                  title="Add tag"
                                >
                                  + tag
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Row Actions */}
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                          <Button
                            data-testid={`button-follow-up-${client.id}`}
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1.5 rounded-md border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#3b3d41] hover:bg-[#f4f5f6] hover:text-[#101112]"
                            disabled={!client.email || !!client.unsubscribedAt || (followUpMutation.isPending && followUpMutation.variables?.id === client.id)}
                            title={!client.email ? "No email on file" : client.unsubscribedAt ? "Client unsubscribed" : "Send Dylan's introduction email from the card"}
                            onClick={() => setFollowUpClient(client)}
                          >
                            {followUpMutation.isPending && followUpMutation.variables?.id === client.id
                              ? <Loader2 className="size-3 animate-spin" />
                              : <Mail className="size-3 text-[#707277]" />}
                            Follow up
                          </Button>
                          <Button
                            data-testid={`button-view-${client.id}`}
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-md border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#3b3d41] hover:bg-[#f4f5f6] hover:text-[#101112]"
                            onClick={() => { setSelectedClient(client); setShowForm(false); setEditingClient(null); }}
                          >
                            <Eye className="size-3 text-[#707277]" /> View
                          </Button>
                          <Button
                            data-testid={`button-edit-${client.id}`}
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-md border-[#dfe1e5] bg-white px-2.5 text-[12px] font-medium text-[#3b3d41] hover:bg-[#f4f5f6] hover:text-[#101112]"
                            onClick={() => { setEditingClient(client); setShowForm(false); setSelectedClient(null); }}
                          >
                            <Edit2 className="size-3 text-[#707277]" /> Edit
                          </Button>
                          <Button
                            data-testid={`button-delete-${client.id}`}
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 rounded-md border-[#dfe1e5] bg-white p-0 text-[#898a8d] hover:border-[#ffd9d9] hover:bg-[#ffefef] hover:text-[#b42323]"
                            onClick={() => setDeleteClientId(client.id)}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </PortalPanel>
          )}
        </div>
      )}

      {selectedClient && (
        <CrmClientDetail
          client={selectedClient}
          onClose={() => setSelectedClient(null)}
          onRefresh={() => queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] })}
        />
      )}

      <AlertDialog open={!!followUpClient} onOpenChange={(open) => { if (!open && !followUpMutation.isPending) setFollowUpClient(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send follow-up email?</AlertDialogTitle>
            <AlertDialogDescription>
              Dylan will email {followUpClient?.fullName || "this client"}
              {followUpClient?.email ? ` (${followUpClient.email})` : ""} introducing Jay Carpenter from the onsite property management team in Texas. Jay is copied so he can follow up.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={followUpMutation.isPending} onClick={() => setFollowUpClient(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!followUpClient || followUpMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (followUpClient) followUpMutation.mutate(followUpClient);
              }}
            >
              {followUpMutation.isPending ? "Sending…" : "Send email"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteClientId} onOpenChange={(open) => { if (!open) setDeleteClientId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete client?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the client and all associated records. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteClientId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => {
                if (deleteClientId) {
                  deleteMutation.mutate(deleteClientId);
                  setDeleteClientId(null);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BulkEnrichDialog
        open={bulkEnrichOpen}
        onOpenChange={setBulkEnrichOpen}
        ids={Array.from(selectedIds)}
        endpoint="/api/crm/clients/bulk-enrich"
        entityNoun="client"
        onComplete={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/crm/clients"] });
          setSelectedIds(new Set());
        }}
      />
    </PortalShell>
  );
}

// ─── API Status Tab ────────────────────────────────────────────────────────────

interface ApiHealthResult {
  key: string;
  name: string;
  status: "ok" | "error" | "unconfigured";
  message: string;
  latencyMs?: number;
  checkedAt: string;
  category: "ai" | "email" | "comms" | "data" | "analytics" | "platform";
}

const CATEGORY_LABELS: Record<string, string> = {
  ai: "Artificial Intelligence",
  email: "Email",
  comms: "Communications",
  data: "Data & Enrichment",
  analytics: "Analytics",
  platform: "Platform",
};

const CATEGORY_ORDER = ["ai", "email", "comms", "data", "analytics", "platform"];

function ApiStatusTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [running, setRunning] = useState(false);

  const { data: results = [], isLoading, dataUpdatedAt } = useQuery<ApiHealthResult[]>({
    queryKey: ["/api/admin/api-health"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/api-health");
      return res.json();
    },
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  async function runCheckNow() {
    setRunning(true);
    try {
      const res = await apiRequest("POST", "/api/admin/api-health/run-now");
      const fresh = await res.json();
      queryClient.setQueryData(["/api/admin/api-health"], fresh);
      const errors = fresh.filter((r: ApiHealthResult) => r.status === "error");
      if (errors.length === 0) {
        toast({ title: "All systems operational", description: `${fresh.length} APIs checked — all healthy.` });
      } else {
        toast({
          title: `${errors.length} API${errors.length > 1 ? "s" : ""} reporting errors`,
          description: `Check results below. Alert email sent to jamie.greene736@gmail.com.`,
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({ title: "Check failed", description: e.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  }

  const grouped = CATEGORY_ORDER.reduce((acc, cat) => {
    acc[cat] = results.filter(r => r.category === cat);
    return acc;
  }, {} as Record<string, ApiHealthResult[]>);

  const errorCount = results.filter(r => r.status === "error").length;
  const okCount = results.filter(r => r.status === "ok").length;
  const unconfiguredCount = results.filter(r => r.status === "unconfigured").length;
  const lastChecked = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" }) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#101112]">
            API Status Monitor
          </h2>
          <p className="mt-0.5 text-[13px] text-[#707277]">
            Live health checks every hour · Alerts sent to <span className="font-medium text-[#101112]">jamie.greene736@gmail.com</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {lastChecked && (
            <span className="inline-flex items-center gap-1 text-[12px] text-[#898a8d] tabular-nums">
              <Clock className="size-3" /> Last checked {lastChecked}
            </span>
          )}
          <button
            type="button"
            onClick={runCheckNow}
            disabled={running || isLoading}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#101112] px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:opacity-50"
          >
            {running ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            {running ? "Checking…" : "Run check now"}
          </button>
        </div>
      </div>

      {/* Alert banner if errors */}
      {!isLoading && errorCount > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[#ffd9d9] bg-[#ffefef] p-4">
          <WifiOff className="mt-0.5 size-4 shrink-0 text-[#b42323]" />
          <div>
            <p className="text-[13.5px] font-semibold text-[#b42323]">
              {errorCount} service{errorCount > 1 ? "s are" : " is"} currently offline or erroring
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#b42323]/85">
              An alert email has been sent to jamie.greene736@gmail.com. You will also be notified when the service recovers.
            </p>
          </div>
        </div>
      )}

      {/* All OK banner */}
      {!isLoading && errorCount === 0 && okCount > 0 && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#c8f2dd] bg-[#e7f9f0] px-4 py-3">
          <CheckCircle className="size-4 shrink-0 text-[#06764c]" />
          <p className="text-[13px] font-medium text-[#06764c]">
            All {okCount} active API{okCount > 1 ? "s" : ""} are operational
            {unconfiguredCount > 0 && ` · ${unconfiguredCount} optional service${unconfiguredCount > 1 ? "s" : ""} not configured`}
          </p>
        </div>
      )}

      {/* Summary strip */}
      {!isLoading && results.length > 0 && (
        <PortalStatStrip
          items={[
            { label: "Operational", value: okCount, tone: "green" },
            { label: "Errors", value: errorCount, tone: errorCount > 0 ? "orange" : "default" },
            { label: "Not configured", value: unconfiguredCount, tone: "default" },
          ]}
        />
      )}

      {/* Loading state */}
      {(isLoading || running) && results.length === 0 && (
        <PortalPanel flush>
          <div className="divide-y divide-[#ebecee]">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse px-5 py-4">
                <div className="mb-2 h-4 w-1/3 rounded bg-[#f4f5f6]" />
                <div className="h-3 w-2/3 rounded bg-[#f4f5f6]" />
              </div>
            ))}
          </div>
        </PortalPanel>
      )}

      {/* API panels by category */}
      {!isLoading && CATEGORY_ORDER.map(cat => {
        const items = grouped[cat];
        if (!items?.length) return null;
        return (
          <PortalPanel key={cat} flush title={CATEGORY_LABELS[cat]} meta={`${items.length} service${items.length !== 1 ? "s" : ""}`}>
            <div className="divide-y divide-[#ebecee]">
              {items.map(api => (
                <ApiStatusCard key={api.key} api={api} />
              ))}
            </div>
          </PortalPanel>
        );
      })}

      {/* Info footer */}
      <div className="flex items-start gap-3 rounded-xl border border-[#ebecee] bg-[#f7f7f8] p-4">
        <Bell className="mt-0.5 size-4 shrink-0 text-[#707277]" />
        <div className="text-[12.5px] leading-relaxed text-[#4c4e52]">
          <strong className="font-semibold text-[#101112]">Automatic monitoring:</strong> Health checks run every hour. Alerts are emailed to{" "}
          <span className="font-medium text-[#101112]">jamie.greene736@gmail.com</span> when a service goes down and again upon recovery.
        </div>
      </div>
    </div>
  );
}

function ApiStatusCard({ api }: { api: ApiHealthResult }) {
  const isOk = api.status === "ok";
  const isError = api.status === "error";

  return (
    <div className={`flex items-center gap-4 px-5 py-3.5 transition-colors ${isError ? "bg-[#ffefef]/50" : "bg-white hover:bg-[#fafafb]"}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[13.5px] font-medium text-[#101112]">{api.name}</span>
          <PortalChip tone={isOk ? "green" : isError ? "red" : "grey"} dot>
            {isOk ? "Operational" : isError ? "Error" : "Not configured"}
          </PortalChip>
        </div>
        <p className={`mt-0.5 truncate text-[12px] ${isError ? "text-[#b42323]" : "text-[#707277]"}`}>
          {api.message}
        </p>
      </div>

      {api.latencyMs !== undefined && isOk && (
        <div className="shrink-0 text-right tabular-nums">
          <div className={`text-[12px] font-medium ${api.latencyMs < 500 ? "text-[#06764c]" : api.latencyMs < 2000 ? "text-[#8a5300]" : "text-[#b42323]"}`}>
            {api.latencyMs}ms
          </div>
          <div className="text-[11px] text-[#898a8d]">latency</div>
        </div>
      )}

      {api.checkedAt && (
        <div className="shrink-0 text-right text-[11.5px] text-[#898a8d] tabular-nums">
          {new Date(api.checkedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
        </div>
      )}
    </div>
  );
}
