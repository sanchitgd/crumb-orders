"use client";

import Link from "next/link";
import { useState } from "react";
import { RevenueChart } from "@/components/RevenueChart";
import { ButtonLink, Card, CardHeader, ErrorBanner, PageHeader, Skeleton, STATUS_DOT, StatusBadge, cx } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { change, longDay, money, STATUS_LABEL, when } from "@/lib/format";
import type { OrderSummary, Page, Stats } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const RANGES = [7, 14, 30];

export default function DashboardPage() {
  const { session } = useAuth();
  const [days, setDays] = useState(14);
  const stats = useApi<Stats>(`/stats?days=${days}`);
  const latest = useApi<Page<OrderSummary>>("/orders?size=6&sort=createdAt,desc");
  const s = stats.data;
  const firstName = session?.user.name.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName}`}
        subtitle={s ? `Here's how the last ${s.days} days went, up to ${longDay(s.daily[s.daily.length - 1].date)}.` : "Loading your numbers…"}
        actions={
          <>
            <div className="flex rounded-lg border border-stone-200 bg-white p-0.5 text-sm" role="group" aria-label="Date range">
              {RANGES.map((r) => (
                <button
                  key={r}
                  onClick={() => setDays(r)}
                  aria-pressed={days === r}
                  className={cx("rounded-md px-3 py-1.5 font-medium transition", days === r ? "bg-stone-900 text-white" : "text-stone-600 hover:text-stone-900")}
                >
                  {r} days
                </button>
              ))}
            </div>
            <ButtonLink href="/orders/new">New order</ButtonLink>
          </>
        }
      />

      {stats.error && <ErrorBanner message={stats.error.message} onRetry={stats.reload} />}

      <div className={cx("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", stats.loading && s && "opacity-60 transition-opacity")}>
        {s ? (
          <>
            <Kpi label="Revenue" value={money(s.revenue)} pct={s.revenueChangePct} />
            <Kpi label="Orders" value={s.orders.toLocaleString("en-US")} pct={s.ordersChangePct} />
            <Kpi label="Average order" value={money(s.averageOrderValue)} />
            <Kpi label="Open right now" value={String(s.openOrders)} note="New, baking or ready" />
          </>
        ) : (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[118px]" />)
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue per day" subtitle="Cancelled orders are left out" />
          <div className="px-3 pb-3 pt-4">{s ? <RevenueChart data={s.daily} /> : <Skeleton className="h-72" />}</div>
        </Card>

        <Card>
          <CardHeader title="Orders by status" subtitle={`Placed in the last ${days} days`} />
          <div className="space-y-3 px-5 py-4">
            {s ? (
              s.byStatus.map((b) => {
                const total = s.byStatus.reduce((sum, x) => sum + x.count, 0) || 1;
                return (
                  <div key={b.status}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-stone-700">
                        <span className={cx("size-2 rounded-full", STATUS_DOT[b.status])} />
                        {STATUS_LABEL[b.status]}
                      </span>
                      <span className="tabular font-medium text-stone-900">{b.count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-stone-100">
                      <div className={cx("h-1.5 rounded-full", STATUS_DOT[b.status])} style={{ width: `${(b.count / total) * 100}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <Skeleton className="h-48" />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Latest orders" action={<Link href="/orders" className="text-sm font-medium text-amber-700 hover:text-amber-800">View all</Link>} />
          {latest.error && <div className="p-5"><ErrorBanner message={latest.error.message} onRetry={latest.reload} /></div>}
          <ul className="divide-y divide-stone-100">
            {latest.data
              ? latest.data.content.map((o) => (
                  <li key={o.id}>
                    <Link href={`/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-stone-50">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-stone-900">{o.customerName}</div>
                        <div className="text-xs text-stone-500">{o.reference} · {when(o.createdAt)}</div>
                      </div>
                      <StatusBadge status={o.status} />
                      <div className="tabular w-20 text-right text-sm font-medium">{money(o.total)}</div>
                    </Link>
                  </li>
                ))
              : [0, 1, 2, 3].map((i) => <li key={i} className="px-5 py-3"><Skeleton className="h-9" /></li>)}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Best sellers" subtitle="By revenue" />
          <ol className="space-y-4 px-5 py-4">
            {s
              ? s.topProducts.map((p, i) => (
                  <li key={p.productId} className="flex items-center gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-50 text-xs font-semibold text-amber-800">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-stone-900">{p.name}</div>
                      <div className="text-xs text-stone-500">{p.quantity} sold</div>
                    </div>
                    <span className="tabular text-sm font-medium">{money(p.revenue)}</span>
                  </li>
                ))
              : <Skeleton className="h-48" />}
          </ol>
        </Card>
      </div>
    </>
  );
}

function Kpi({ label, value, pct, note }: { label: string; value: string; pct?: number | null; note?: string }) {
  const c = pct === undefined ? null : change(pct);
  return (
    <Card className="px-5 py-4">
      <div className="text-sm text-stone-500">{label}</div>
      <div className="tabular mt-2 text-2xl font-semibold tracking-tight text-stone-900">{value}</div>
      <div className="mt-2 flex items-center gap-2 text-xs">
        {c ? (
          <>
            <span
              className={cx(
                "rounded-full px-1.5 py-0.5 font-medium",
                c.tone === "up" && "bg-emerald-50 text-emerald-700",
                c.tone === "down" && "bg-rose-50 text-rose-700",
                c.tone === "flat" && "bg-stone-100 text-stone-600",
              )}
            >
              {c.label}
            </span>
            <span className="text-stone-500">vs previous period</span>
          </>
        ) : (
          <span className="text-stone-500">{note}</span>
        )}
      </div>
    </Card>
  );
}
