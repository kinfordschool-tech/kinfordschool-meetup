"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Download,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import type { RegistrationRow } from "@/lib/supabase";
import { Logo } from "@/components/Logo";
import { useToast } from "@/components/ToastProvider";

interface HealthResponse {
  ok: boolean;
  env: { name: string; ok: boolean }[];
  checks: {
    supabaseConnection: { ok: boolean; message: string };
    tableExists: { ok: boolean; message: string };
    insertDeleteTest: { ok: boolean; message: string };
    cashfree: { ok: boolean; message: string };
  };
}

function csvEscape(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const STATUS_BADGE: Record<RegistrationRow["payment_status"], string> = {
  paid: "bg-emerald-100 text-emerald-900 border-emerald-200",
  pending: "bg-amber-soft text-amber-accent border-amber-accent/25",
  failed: "bg-red-100 text-red-900 border-red-200",
  expired: "bg-surface-muted text-roast border-border-warm",
  needs_refund: "bg-orange-100 text-orange-950 border-orange-300",
};

export function AdminDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const [selected, setSelected] = useState<RegistrationRow | null>(null);
  const [pendingAction, setPendingAction] = useState<
    "mark_paid" | "mark_cancelled" | null
  >(null);
  const [updating, setUpdating] = useState(false);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/registrations", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast({
          variant: "error",
          title: "Could not load registrations",
          description: data?.error,
        });
        return;
      }
      setRegistrations(data.registrations ?? []);
    } catch {
      toast({
        variant: "error",
        title: "Network error",
        description: "Failed to fetch registrations.",
      });
    } finally {
      setLoading(false);
    }
  }, [router, toast]);

  const fetchHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const res = await fetch("/api/admin/health", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as HealthResponse;
        setHealth(data);
      }
    } catch {
      // Ignore transient error
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
    fetchHealth();
  }, [fetchRegistrations, fetchHealth]);

  const stats = useMemo(() => {
    const now = Date.now();
    let paid = 0;
    let pending = 0;
    let failed = 0;
    let revenue = 0;

    for (const r of registrations) {
      if (r.payment_status === "paid") {
        paid += 1;
        revenue += r.amount;
      } else if (
        r.payment_status === "pending" &&
        new Date(r.expires_at).getTime() > now
      ) {
        pending += 1;
      } else if (r.payment_status === "failed") {
        failed += 1;
      }
    }

    const seatsLeft = Math.max(0, EVENT_CONFIG.MAX_SEATS - (paid + pending));
    return { paid, pending, failed, revenue, seatsLeft };
  }, [registrations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = registrations.filter((r) => {
      if (statusFilter !== "all" && r.payment_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.ticket_id ?? "").toLowerCase().includes(q) ||
        r.cashfree_order_id.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const diff =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortOrder === "newest" ? -diff : diff;
    });
    return list;
  }, [registrations, search, statusFilter, sortOrder]);

  function openDetail(row: RegistrationRow) {
    setSelected(row);
    setPendingAction(null);
    dialogRef.current?.showModal();
  }

  function closeDetail() {
    dialogRef.current?.close();
    setSelected(null);
    setPendingAction(null);
  }

  async function handleAdminAction(
    action: "mark_paid" | "mark_cancelled" | "resend_ticket"
  ) {
    if (!selected || updating) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/registrations/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          variant: "error",
          title: "Action failed",
          description: data?.error,
        });
        return;
      }

      setRegistrations((prev) =>
        prev.map((r) => (r.id === selected.id ? data.registration : r))
      );
      setSelected(data.registration);
      setPendingAction(null);
      toast({
        variant: "success",
        title:
          action === "mark_paid"
            ? "Marked as Paid"
            : action === "resend_ticket"
            ? "Invite email sent"
            : "Registration Cancelled",
      });
    } catch {
      toast({ variant: "error", title: "Network error" });
    } finally {
      setUpdating(false);
    }
  }

  async function copyPaidWhatsAppNumbers() {
    const paidNumbers = registrations
      .filter((r) => r.payment_status === "paid")
      .map((r) => `+91${r.phone}`);

    if (paidNumbers.length === 0) {
      toast({
        variant: "info",
        title: "No paid registrations yet",
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(paidNumbers.join("\n"));
      toast({
        variant: "success",
        title: `Copied ${paidNumbers.length} WhatsApp number(s)`,
      });
    } catch {
      toast({
        variant: "error",
        title: "Could not copy to clipboard",
      });
    }
  }

  function exportCsv(paidOnly: boolean) {
    const rows = paidOnly
      ? registrations.filter((r) => r.payment_status === "paid")
      : filtered;

    const headers = [
      "Ticket ID",
      "Registration ID",
      "Created At",
      "Full Name",
      "Phone",
      "Email",
      "Age",
      "Occupation / College",
      "Source",
      "Amount (INR)",
      "Tier",
      "Order ID",
      "Status",
      "Paid At",
      "Email Sent At",
    ];

    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((r) =>
        [
          r.ticket_id ?? "",
          r.id,
          r.created_at,
          r.full_name,
          r.phone,
          r.email,
          r.age,
          r.occupation,
          r.source,
          r.amount,
          r.price_tier,
          r.cashfree_order_id,
          r.payment_status,
          r.paid_at ?? "",
          r.email_sent_at ?? "",
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `coffee-meetup-calicut-${paidOnly ? "paid" : "all"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast({
      variant: "success",
      title: `Exported ${rows.length} row(s) to CSV`,
    });
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="border-b border-border-warm bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="group flex items-center gap-3">
            <Logo size={40} />
            <div>
              <h1 className="font-display text-lg text-espresso">
                {EVENT_CONFIG.EVENT_NAME} — Admin
              </h1>
              <p className="text-xs text-roast">{EVENT_CONFIG.ORGANISER_BYLINE}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                fetchRegistrations();
                fetchHealth();
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-surface px-4 py-2 text-xs font-semibold text-espresso hover:bg-surface-muted disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-espresso-light"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {/* Stat Cards */}
        <section
          aria-label="Registration statistics"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="rounded-2xl border border-border-warm bg-surface p-5 shadow-xs">
            <p className="text-xs font-medium text-roast">Paid Seats</p>
            <p className="mt-2 font-display text-3xl text-espresso">
              {stats.paid}{" "}
              <span className="text-base font-normal text-roast">
                / {EVENT_CONFIG.MAX_SEATS}
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-5 shadow-xs">
            <p className="text-xs font-medium text-roast">Seats Left</p>
            <p className="mt-2 font-display text-3xl text-amber-accent">
              {stats.seatsLeft}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-5 shadow-xs">
            <p className="text-xs font-medium text-roast">Total Revenue</p>
            <p className="mt-2 font-display text-3xl text-emerald-800">
              ₹{stats.revenue.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-5 shadow-xs">
            <p className="text-xs font-medium text-roast">Active Pending</p>
            <p className="mt-2 font-display text-3xl text-espresso">
              {stats.pending}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-5 shadow-xs">
            <p className="text-xs font-medium text-roast">Failed</p>
            <p className="mt-2 font-display text-3xl text-red-700">
              {stats.failed}
            </p>
          </div>
        </section>

        {/* System Check Card */}
        <section
          aria-label="System check"
          className="rounded-2xl border border-border-warm bg-surface p-4 sm:p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-4 w-4 ${
                  health?.ok ? "text-emerald-700" : "text-amber-accent"
                }`}
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-espresso">
                System check
              </h2>
              {health ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    health.ok
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-red-100 text-red-900"
                  }`}
                >
                  {health.ok ? "All checks passed" : "Action needed"}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={fetchHealth}
              disabled={healthLoading}
              className="text-xs font-semibold text-amber-accent hover:underline disabled:opacity-50"
            >
              {healthLoading ? "Checking…" : "Re-run check"}
            </button>
          </div>

          {health ? (
            <div className="mt-3 space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                {[
                  { label: "Supabase", ...health.checks.supabaseConnection },
                  { label: "Table", ...health.checks.tableExists },
                  { label: "Write/Delete", ...health.checks.insertDeleteTest },
                  { label: "Cashfree", ...health.checks.cashfree },
                ].map((c) => (
                  <div
                    key={c.label}
                    className={`rounded-xl border px-3 py-2 ${
                      c.ok
                        ? "border-emerald-200 bg-emerald-50/60 text-emerald-950"
                        : "border-red-200 bg-red-50/60 text-red-950"
                    }`}
                  >
                    <div className="font-semibold">
                      {c.label}: {c.ok ? "PASS" : "FAIL"}
                    </div>
                    <div className="opacity-80 truncate" title={c.message}>
                      {c.message}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {health.env.map((e) => (
                  <span
                    key={e.name}
                    className={`rounded-md border px-2 py-0.5 font-mono ${
                      e.ok
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-red-200 bg-red-50 text-red-900"
                    }`}
                  >
                    {e.name}: {e.ok ? "ok" : "missing"}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Filters & Export */}
        <section className="rounded-2xl border border-border-warm bg-surface p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <search className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-roast"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, email, or ticket ID…"
                  aria-label="Search registrations"
                  className="w-full rounded-xl border border-border-warm bg-background py-2.5 pl-10 pr-4 text-sm text-espresso focus:border-amber-accent focus:outline-2 focus:outline-amber-accent/30"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by payment status"
                className="rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-sm font-medium text-espresso"
              >
                <option value="all">All statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="needs_refund">Needs Refund</option>
                <option value="failed">Failed / Cancelled</option>
                <option value="expired">Expired</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(e.target.value as "newest" | "oldest")
                }
                aria-label="Sort by registration date"
                className="rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-sm font-medium text-espresso"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </search>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={copyPaidWhatsAppNumbers}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/30 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy all paid WhatsApp numbers</span>
              </button>
              <button
                type="button"
                onClick={() => exportCsv(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-accent px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-bright"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Paid CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportCsv(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-surface px-4 py-2.5 text-xs font-semibold text-espresso hover:bg-surface-muted"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Filtered CSV</span>
              </button>
            </div>
          </div>
        </section>

        {/* Registrations Table */}
        <section className="rounded-2xl border border-border-warm bg-surface shadow-xs overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="registrations-table-caption"
            className="overflow-x-auto"
          >
            <table className="w-full border-collapse text-left text-sm">
              <caption id="registrations-table-caption" className="sr-only">
                Event registrations list
              </caption>
              <thead className="border-b border-border-warm bg-surface-muted/70 text-xs font-semibold uppercase tracking-wider text-roast">
                <tr>
                  <th className="px-4 py-3.5">Ticket</th>
                  <th className="px-4 py-3.5">Attendee</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">WhatsApp</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-roast">
                      Loading registrations…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-roast">
                      No registrations match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => openDetail(row)}
                      className="cursor-pointer transition-colors hover:bg-surface-muted/50"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-espresso whitespace-nowrap">
                        {row.ticket_id || "—"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-espresso whitespace-nowrap">
                        {row.full_name}
                        <span className="ml-2 text-xs font-normal text-roast">
                          ({row.age})
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs text-espresso">
                          {row.phone}
                        </div>
                        <div className="text-xs text-roast">{row.email}</div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <a
                          href={`https://wa.me/91${row.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3 w-3" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-espresso whitespace-nowrap">
                        ₹{row.amount}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                            STATUS_BADGE[row.payment_status]
                          }`}
                        >
                          {row.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-roast whitespace-nowrap">
                        {row.payment_status === "paid"
                          ? row.email_sent_at
                            ? "Sent"
                            : "Pending / Failed"
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-roast whitespace-nowrap">
                        {formatDateTime(row.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Native <dialog> Modal for Row Details */}
      <dialog
        ref={dialogRef}
        aria-labelledby="detail-dialog-title"
        onClose={() => {
          setSelected(null);
          setPendingAction(null);
        }}
        className="m-auto w-[calc(100vw-2rem)] max-w-lg rounded-3xl border border-border-warm bg-surface p-0 text-espresso shadow-2xl"
      >
        {selected ? (
          <div className="p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-border-warm pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-accent">
                  Registration Details
                </p>
                <h1
                  id="detail-dialog-title"
                  className="mt-1 font-display text-2xl text-espresso"
                >
                  {selected.full_name}
                </h1>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                aria-label="Close details dialog"
                className="rounded-full p-2 text-roast hover:bg-surface-muted hover:text-espresso"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-roast">Ticket ID</dt>
                <dd className="font-mono font-bold text-espresso">
                  {selected.ticket_id || "Not assigned"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Status</dt>
                <dd className="font-semibold uppercase">
                  {selected.payment_status}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Phone</dt>
                <dd className="font-mono font-semibold">{selected.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Age</dt>
                <dd className="font-semibold">{selected.age}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-roast">Email</dt>
                <dd className="font-semibold break-all">{selected.email}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-roast">Occupation / College</dt>
                <dd className="font-semibold">{selected.occupation}</dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Source</dt>
                <dd className="font-semibold">{selected.source}</dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Amount &amp; Tier</dt>
                <dd className="font-semibold">
                  ₹{selected.amount} ({selected.price_tier})
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-roast">Cashfree Order ID</dt>
                <dd className="font-mono text-xs break-all">
                  {selected.cashfree_order_id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Paid At</dt>
                <dd className="text-xs">{formatDateTime(selected.paid_at)}</dd>
              </div>
              <div>
                <dt className="text-xs text-roast">Invite Email Sent</dt>
                <dd className="text-xs">
                  {formatDateTime(selected.email_sent_at)}
                </dd>
              </div>
            </dl>

            {/* Manual Override Actions with Confirmation */}
            <div className="mt-6 border-t border-border-warm pt-5">
              {pendingAction ? (
                <div className="rounded-2xl border border-amber-accent/30 bg-amber-soft/50 p-4">
                  <p className="text-sm font-semibold text-espresso">
                    {pendingAction === "mark_paid"
                      ? "Confirm marking this registration as PAID (assigns ticket ID and sends invite email)?"
                      : "Confirm cancelling this registration (marks as failed)?"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleAdminAction(pendingAction)}
                      className="rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-espresso-light disabled:opacity-60"
                    >
                      {updating ? "Updating…" : "Yes, Confirm"}
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => setPendingAction(null)}
                      className="rounded-full border border-border-warm bg-surface px-4 py-2 text-xs font-semibold text-espresso"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {selected.payment_status === "paid" ? (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleAdminAction("resend_ticket")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-accent px-4 py-2 text-xs font-semibold text-white hover:bg-amber-bright disabled:opacity-60"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {updating ? "Sending…" : "Resend invite email"}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingAction("mark_paid")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Paid</span>
                    </button>
                  )}
                  {selected.payment_status !== "failed" ? (
                    <button
                      type="button"
                      onClick={() => setPendingAction("mark_cancelled")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Cancelled</span>
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
