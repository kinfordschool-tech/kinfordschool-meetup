"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  IndianRupee,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import type { RegistrationRow } from "@/lib/supabase";
import { Logo } from "@/components/Logo";
import { useToast } from "@/components/ToastProvider";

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

function bookingLabel(row: RegistrationRow): string {
  if ((row.tickets_count ?? 1) <= 1) return "Single";
  return `Booking of ${row.tickets_count}${row.is_booker ? " (Booker)" : ""}`;
}

const STATUS_BADGE: Record<RegistrationRow["payment_status"], string> = {
  paid: "bg-emerald-100 text-emerald-900 border-emerald-200",
  pending: "bg-amber-soft text-amber-accent border-amber-accent/25",
  failed: "bg-red-100 text-red-900 border-red-200",
  expired: "bg-surface-muted text-roast border-border-warm",
  needs_refund: "bg-orange-100 text-orange-950 border-orange-300",
};

type DeleteTarget =
  | { type: "single"; row: RegistrationRow }
  | { type: "booking"; bookingId: string; count: number; bookerName: string }
  | { type: "all" };

export function AdminDashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("paid");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  // Ticket price settings state
  const [ticketPriceInput, setTicketPriceInput] = useState("199");
  const [regularPriceInput, setRegularPriceInput] = useState("399");
  const [savingPrice, setSavingPrice] = useState(false);

  // Row detail dialog state
  const [selected, setSelected] = useState<RegistrationRow | null>(null);
  const [pendingAction, setPendingAction] = useState<
    "mark_paid" | "mark_cancelled" | null
  >(null);
  const [updating, setUpdating] = useState(false);

  // Double-confirm delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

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

  const fetchPricing = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.price === "number") {
        setTicketPriceInput(String(data.price));
      }
      setRegularPriceInput(
        typeof data.regularPrice === "number" ? String(data.regularPrice) : ""
      );
    } catch {
      // Keep defaults
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
    fetchPricing();
  }, [fetchRegistrations, fetchPricing]);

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
        r.occupation.toLowerCase().includes(q) ||
        (r.ticket_id ?? "").toLowerCase().includes(q) ||
        r.cashfree_order_id.toLowerCase().includes(q) ||
        (r.booking_id ?? "").toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const diff =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (diff !== 0) return sortOrder === "newest" ? -diff : diff;
      if (a.booking_id === b.booking_id) {
        return a.is_booker === b.is_booker ? 0 : a.is_booker ? -1 : 1;
      }
      return (a.booking_id || "").localeCompare(b.booking_id || "");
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

  function openDeleteConfirm(target: DeleteTarget) {
    setDeleteTarget(target);
    setDeleteStep(1);
    setDeleteConfirmText("");
    deleteDialogRef.current?.showModal();
  }

  function closeDeleteConfirm() {
    deleteDialogRef.current?.close();
    setDeleteTarget(null);
    setDeleteStep(1);
    setDeleteConfirmText("");
  }

  async function handleSavePrice(e: React.FormEvent) {
    e.preventDefault();
    if (savingPrice) return;

    const priceNum = Number(ticketPriceInput);
    if (!Number.isInteger(priceNum) || priceNum < 1 || priceNum > 10000) {
      toast({
        variant: "error",
        title: "Invalid ticket price",
        description: "Enter a whole number between 1 and 10000.",
      });
      return;
    }

    let regNum: number | null = null;
    if (regularPriceInput.trim() !== "") {
      regNum = Number(regularPriceInput);
      if (!Number.isInteger(regNum) || regNum < 1 || regNum > 10000) {
        toast({
          variant: "error",
          title: "Invalid regular price",
          description: "Leave blank or enter a whole number between 1 and 10000.",
        });
        return;
      }
    }

    setSavingPrice(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: priceNum, regularPrice: regNum }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          variant: "error",
          title: "Could not update price",
          description: data?.error,
        });
        return;
      }
      toast({
        variant: "success",
        title: `Ticket price updated to ₹${data.price}`,
      });
    } catch {
      toast({ variant: "error", title: "Network error" });
    } finally {
      setSavingPrice(false);
    }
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

      await fetchRegistrations();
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

  async function executeDelete() {
    if (!deleteTarget || deleteConfirmText !== "DELETE" || deleting) return;
    setDeleting(true);

    try {
      if (deleteTarget.type === "all") {
        const res = await fetch("/api/admin/registrations", {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) {
          toast({
            variant: "error",
            title: "Delete failed",
            description: data?.error,
          });
          return;
        }
        setRegistrations([]);
        closeDeleteConfirm();
        toast({
          variant: "success",
          title: `Deleted ${data.deletedCount ?? 0} registration(s)`,
        });
      } else if (deleteTarget.type === "booking") {
        const res = await fetch(
          `/api/admin/registrations?booking_id=${encodeURIComponent(
            deleteTarget.bookingId
          )}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (!res.ok) {
          toast({
            variant: "error",
            title: "Delete failed",
            description: data?.error,
          });
          return;
        }
        setRegistrations((prev) =>
          prev.filter((r) => r.booking_id !== deleteTarget.bookingId)
        );
        if (selected?.booking_id === deleteTarget.bookingId) {
          closeDetail();
        }
        closeDeleteConfirm();
        toast({
          variant: "success",
          title: `Deleted booking (${data.deletedCount ?? 0} attendee(s))`,
        });
      } else {
        const targetId = deleteTarget.row.id;
        const res = await fetch(`/api/admin/registrations/${targetId}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) {
          toast({
            variant: "error",
            title: "Delete failed",
            description: data?.error,
          });
          return;
        }
        setRegistrations((prev) => prev.filter((r) => r.id !== targetId));
        if (selected?.id === targetId) {
          closeDetail();
        }
        closeDeleteConfirm();
        toast({
          variant: "success",
          title: "Registration deleted",
        });
      }
    } catch {
      toast({ variant: "error", title: "Network error" });
    } finally {
      setDeleting(false);
    }
  }

  async function copyPaidWhatsAppNumbers() {
    const paidNumbers = Array.from(
      new Set(
        registrations
          .filter((r) => r.payment_status === "paid")
          .map((r) => `+91${r.phone}`)
      )
    );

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
        title: `Copied ${paidNumbers.length} unique WhatsApp number(s)`,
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
      "Booking",
      "Name",
      "Age",
      "Occupation / College",
      "Phone",
      "Email",
      "Source",
      "Amount (INR)",
      "Status",
      "Order ID",
      "Paid At",
    ];

    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((r) =>
        [
          r.ticket_id ?? "",
          bookingLabel(r),
          r.full_name,
          r.age,
          r.occupation,
          r.phone,
          r.email,
          r.source,
          r.amount,
          r.payment_status,
          r.cashfree_order_id,
          r.paid_at ?? "",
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

  function exportPaidPdf() {
    const paidRows = registrations.filter((r) => r.payment_status === "paid");

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(18);
    doc.setTextColor(44, 24, 16);
    doc.text(EVENT_CONFIG.EVENT_NAME, 14, 16);

    doc.setFontSize(10);
    doc.setTextColor(107, 78, 61);
    doc.text(
      `${EVENT_CONFIG.ORGANISER_BYLINE}  |  ${EVENT_CONFIG.DATE}, ${EVENT_CONFIG.TIME}  |  Total Paid: ${paidRows.length}`,
      14,
      23
    );

    autoTable(doc, {
      startY: 29,
      head: [
        [
          "Ticket ID",
          "Name",
          "Age",
          "Occupation / College",
          "Phone",
          "Email",
          "Booking",
          "Paid Date",
        ],
      ],
      body: paidRows.map((r) => [
        r.ticket_id ?? "—",
        r.full_name,
        String(r.age),
        r.occupation,
        r.phone,
        r.email,
        bookingLabel(r),
        formatDateTime(r.paid_at ?? r.created_at),
      ]),
      styles: {
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: [44, 24, 16],
      },
      headStyles: {
        fillColor: [44, 24, 16],
        textColor: [250, 246, 240],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [250, 246, 240],
      },
    });

    doc.save("coffee-meetup-calicut-paid-attendees.pdf");
    toast({
      variant: "success",
      title: `Exported ${paidRows.length} paid attendee(s) to PDF`,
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
                fetchPricing();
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

        {/* Ticket Price Control Card */}
        <section
          aria-label="Ticket price settings"
          className="rounded-2xl border border-border-warm bg-surface p-5 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-amber-accent" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-espresso">Ticket price</h2>
          </div>
          <form
            onSubmit={handleSavePrice}
            className="mt-3 flex flex-wrap items-end gap-4"
          >
            <div>
              <label
                htmlFor="admin-ticket-price"
                className="block text-xs font-medium text-roast"
              >
                Amount charged (₹ INR)
              </label>
              <input
                id="admin-ticket-price"
                type="number"
                min={1}
                max={10000}
                step={1}
                required
                value={ticketPriceInput}
                onChange={(e) => setTicketPriceInput(e.target.value)}
                className="mt-1 w-40 rounded-xl border border-border-warm bg-background px-3.5 py-2 text-sm font-semibold text-espresso"
              />
            </div>

            <div>
              <label
                htmlFor="admin-regular-price"
                className="block text-xs font-medium text-roast"
              >
                Strikethrough regular price (₹, optional)
              </label>
              <input
                id="admin-regular-price"
                type="number"
                min={1}
                max={10000}
                step={1}
                placeholder="e.g. 399"
                value={regularPriceInput}
                onChange={(e) => setRegularPriceInput(e.target.value)}
                className="mt-1 w-48 rounded-xl border border-border-warm bg-background px-3.5 py-2 text-sm font-semibold text-espresso"
              />
            </div>

            <button
              type="submit"
              disabled={savingPrice}
              className="rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-white hover:bg-espresso-light disabled:opacity-60"
            >
              {savingPrice ? "Saving…" : "Save price"}
            </button>
          </form>
        </section>

        {/* Filters, Export & Delete All */}
        <section className="rounded-2xl border border-border-warm bg-surface p-4 sm:p-5 shadow-xs space-y-4">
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
                  placeholder="Search name, phone, email, college, or ticket ID…"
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
                <option value="paid">Paid</option>
                <option value="all">All statuses</option>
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
                onClick={exportPaidPdf}
                className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2.5 text-xs font-semibold text-white hover:bg-espresso-light"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Paid PDF</span>
              </button>
              {registrations.length > 0 ? (
                <button
                  type="button"
                  onClick={() => openDeleteConfirm({ type: "all" })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete all</span>
                </button>
              ) : null}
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
                  <th className="px-4 py-3.5">Booking</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">WhatsApp</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-roast">
                      Loading registrations…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-roast">
                      No registrations match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => {
                    const isGroup = (row.tickets_count ?? 1) > 1;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => openDetail(row)}
                        className={`cursor-pointer transition-colors hover:bg-surface-muted/50 ${
                          isGroup ? "bg-amber-soft/15" : ""
                        }`}
                      >
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-espresso whitespace-nowrap">
                          {row.ticket_id || "—"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-semibold text-espresso">
                            {row.full_name}
                            <span className="ml-2 text-xs font-normal text-roast">
                              ({row.age})
                            </span>
                          </div>
                          <div className="text-xs text-roast truncate max-w-[180px]">
                            {row.occupation}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {isGroup ? (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="inline-flex rounded-full border border-amber-accent/30 bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-amber-accent">
                                Booking of {row.tickets_count}
                              </span>
                              {row.is_booker ? (
                                <span className="inline-flex rounded-full bg-espresso px-2 py-0.5 text-[10px] font-semibold text-white">
                                  Booker
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-roast">Single</span>
                          )}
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
                          {formatDateTime(row.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteConfirm({ type: "single", row });
                            }}
                            aria-label={`Delete registration for ${row.full_name}`}
                            className="inline-flex items-center justify-center rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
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
                  Registration Details · {bookingLabel(selected)}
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
                <dt className="text-xs text-roast">Ticket Price</dt>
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

            {/* Manual Override & Delete Actions */}
            <div className="mt-6 border-t border-border-warm pt-5">
              {pendingAction ? (
                <div className="rounded-2xl border border-amber-accent/30 bg-amber-soft/50 p-4">
                  <p className="text-sm font-semibold text-espresso">
                    {pendingAction === "mark_paid"
                      ? "Confirm marking this booking as PAID (assigns ticket IDs and sends invite email)?"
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
                  {(selected.tickets_count ?? 1) > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        openDeleteConfirm({
                          type: "booking",
                          bookingId: selected.booking_id,
                          count: selected.tickets_count,
                          bookerName: selected.full_name,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete whole booking ({selected.tickets_count})</span>
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </dialog>

      {/* Double-Confirmation Delete Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-dialog-title"
        onClose={closeDeleteConfirm}
        className="m-auto w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-red-200 bg-surface p-0 text-espresso shadow-2xl"
      >
        {deleteTarget ? (
          <div className="p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex-1">
                <h1
                  id="delete-dialog-title"
                  className="font-display text-xl text-espresso"
                >
                  {deleteTarget.type === "all"
                    ? "Delete all registrations?"
                    : deleteTarget.type === "booking"
                    ? `Delete booking of ${deleteTarget.count}?`
                    : `Delete ${deleteTarget.row.full_name}?`}
                </h1>
              </div>
              <button
                type="button"
                onClick={closeDeleteConfirm}
                aria-label="Cancel delete"
                className="rounded-full p-1 text-roast hover:bg-surface-muted"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm leading-relaxed text-roast">
                  This action cannot be undone.{" "}
                  {deleteTarget.type === "all"
                    ? "Every registration, including paid records and ticket IDs, will be permanently lost."
                    : deleteTarget.type === "booking"
                    ? `All ${deleteTarget.count} attendee rows in this booking will be permanently deleted.`
                    : deleteTarget.row.payment_status === "paid"
                    ? "This is a PAID registration. Its record and ticket ID will be permanently lost."
                    : "This registration record will be permanently deleted."}
                </p>
                <div className="rounded-xl border border-amber-accent/30 bg-amber-soft/50 p-3 text-xs text-espresso">
                  Reminder: Export Paid CSV or Paid PDF before deleting so you
                  keep a backup of attendee records.
                </div>
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeDeleteConfirm}
                    className="rounded-full border border-border-warm px-4 py-2 text-xs font-semibold text-espresso"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStep(2)}
                    className="rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    I understand, continue
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <label
                  htmlFor="confirm-delete-input"
                  className="block text-sm text-roast"
                >
                  Type <strong className="font-mono text-red-700">DELETE</strong>{" "}
                  below to permanently delete:
                </label>
                <input
                  id="confirm-delete-input"
                  type="text"
                  autoFocus
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full rounded-xl border border-red-300 bg-background px-3.5 py-2.5 font-mono text-sm text-espresso focus:border-red-600 focus:outline-none"
                />
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={closeDeleteConfirm}
                    className="rounded-full border border-border-warm px-4 py-2 text-xs font-semibold text-espresso"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteConfirmText !== "DELETE" || deleting}
                    onClick={executeDelete}
                    className="rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {deleting ? "Deleting…" : "Permanently Delete"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
