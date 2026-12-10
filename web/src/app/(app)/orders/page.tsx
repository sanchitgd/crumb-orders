"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, ButtonLink, Card, ErrorBanner, PageHeader, Skeleton, StatusBadge, cx, inputClass } from "@/components/ui";
import { ApiError, patchJson } from "@/lib/api";
import { ACTION_LABEL, CHANNEL_LABEL, money, STATUS_LABEL, when } from "@/lib/format";
import { ORDER_STATUSES, type OrderStatus, type OrderSummary, type Page } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const SORTS = [
  { value: "createdAt,desc", label: "Newest first" },
  { value: "createdAt,asc", label: "Oldest first" },
  { value: "total,desc", label: "Highest total" },
  { value: "customerName,asc", label: "Customer A–Z" },
];

/** The next step for an open order (cancelling lives on the order page). */
const FORWARD: Partial<Record<OrderStatus, OrderStatus>> = { NEW: "BAKING", BAKING: "READY", READY: "COMPLETED" };

export default function OrdersPage() {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(SORTS[0].value);
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Wait until typing pauses before searching.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(text.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [text]);

  const params = new URLSearchParams({ page: String(page), size: "10", sort });
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  const { data, error, loading, reload } = useApi<Page<OrderSummary>>(`/orders?${params}`);

  async function advance(order: OrderSummary, target: OrderStatus) {
    setBusyId(order.id);
    setActionError(null);
    try {
      await patchJson(`/orders/${order.id}/status`, { status: target });
      reload();
    } catch (e) {
      setActionError((e as ApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  const from = data && data.totalElements > 0 ? data.page * data.size + 1 : 0;
  const to = data ? Math.min((data.page + 1) * data.size, data.totalElements) : 0;

  return (
    <>
      <PageHeader title="Orders" subtitle="Search, filter and move orders along." actions={<ButtonLink href="/orders/new">New order</ButtonLink>} />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {(["", ...ORDER_STATUSES] as const).map((s) => (
          <button
            key={s || "all"}
            role="tab"
            aria-selected={status === s}
            onClick={() => {
              setStatus(s);
              setPage(0);
            }}
            className={cx(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition",
              status === s ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100",
            )}
          >
            {s ? STATUS_LABEL[s] : "All"}
          </button>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4">
          <div className="relative min-w-60 flex-1">
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              aria-label="Search orders"
              className={cx(inputClass(), "pl-9")}
              placeholder="Search by customer, email or order number (CR-1042)"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-52">
            <select aria-label="Sort orders" className={inputClass()} value={sort} onChange={(e) => { setSort(e.target.value); setPage(0); }}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>

        {(error || actionError) && <div className="p-4"><ErrorBanner message={actionError ?? error!.message} onRetry={error ? reload : undefined} /></div>}

        <div className="overflow-x-auto">
          <table className={cx("w-full text-left text-sm", loading && data && "opacity-60")}>
            <thead className="bg-stone-50 text-xs font-medium uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3 text-right">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data?.content.map((o) => {
                const next = FORWARD[o.status];
                return (
                  <tr key={o.id} onClick={() => router.push(`/orders/${o.id}`)} className="cursor-pointer hover:bg-amber-50/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-stone-900">{o.reference}</div>
                      <div className="text-xs text-stone-500">{when(o.createdAt)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-stone-900">{o.customerName}</div>
                      <div className="text-xs text-stone-500">{o.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{CHANNEL_LABEL[o.channel]}</td>
                    <td className="tabular px-4 py-3 text-right text-stone-600">{o.itemCount}</td>
                    <td className="tabular px-4 py-3 text-right font-medium">{money(o.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {next && (
                        <Button
                          variant="secondary"
                          className="px-2.5 py-1 text-xs"
                          disabled={busyId === o.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            advance(o, next);
                          }}
                        >
                          {ACTION_LABEL[next]}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!data && !error && [0, 1, 2, 3, 4].map((i) => (
                <tr key={i}><td colSpan={7} className="px-4 py-3"><Skeleton className="h-9" /></td></tr>
              ))}
            </tbody>
          </table>
          {data && data.totalElements === 0 && (
            <div className="px-4 py-16 text-center">
              <p className="font-medium text-stone-800">No orders match</p>
              <p className="mt-1 text-sm text-stone-500">Try another search or status.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-stone-100 px-4 py-3 text-sm text-stone-600">
          <span className="tabular">{data ? `Showing ${from}–${to} of ${data.totalElements.toLocaleString("en-US")}` : " "}</span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={!data || data.page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="secondary" disabled={!data || data.page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </Card>
    </>
  );
}
