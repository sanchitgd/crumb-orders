"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, CardHeader, ErrorBanner, PageHeader, Skeleton, StatusBadge, cx } from "@/components/ui";
import { ApiError, patchJson } from "@/lib/api";
import { ACTION_LABEL, CHANNEL_LABEL, money, STATUS_LABEL, when } from "@/lib/format";
import type { OrderDetail, OrderStatus } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const STEPS: OrderStatus[] = ["NEW", "BAKING", "READY", "COMPLETED"];

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error, reload } = useApi<OrderDetail>(`/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function move(target: OrderStatus) {
    setBusy(true);
    setActionError(null);
    try {
      await patchJson(`/orders/${id}/status`, { status: target });
      reload();
    } catch (e) {
      setActionError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !order) {
    return (
      <>
        <PageHeader title="Order" subtitle={<Link href="/orders" className="hover:text-stone-800">← Back to orders</Link>} />
        <ErrorBanner message={error.message} onRetry={error.problem.status === 404 ? undefined : reload} />
      </>
    );
  }
  if (!order) return <Skeleton className="h-96" />;

  const forward = order.nextStatuses.filter((s) => s !== "CANCELLED");
  const canCancel = order.nextStatuses.includes("CANCELLED");
  const reached = STEPS.indexOf(order.status);

  return (
    <>
      <PageHeader
        title={order.reference}
        subtitle={<><Link href="/orders" className="hover:text-stone-800">← Orders</Link> · Placed {when(order.createdAt)}</>}
        actions={
          <>
            {canCancel && <Button variant="danger" disabled={busy} onClick={() => move("CANCELLED")}>Cancel order</Button>}
            {forward.map((s) => <Button key={s} disabled={busy} onClick={() => move(s)}>{ACTION_LABEL[s]}</Button>)}
          </>
        }
      />
      {actionError && <div className="mb-4"><ErrorBanner message={actionError} /></div>}

      <Card className="mb-6 p-5">
        {order.status === "CANCELLED" ? (
          <div className="flex items-center gap-3 text-sm text-rose-700"><StatusBadge status="CANCELLED" /> This order was cancelled on {when(order.updatedAt)}.</div>
        ) : (
          <ol className="grid grid-cols-4 gap-2">
            {STEPS.map((step, i) => (
              <li key={step}>
                <div className={cx("h-1.5 rounded-full", i <= reached ? "bg-amber-600" : "bg-stone-200")} />
                <div className={cx("mt-2 text-sm", i === reached ? "font-semibold text-stone-900" : i < reached ? "text-stone-700" : "text-stone-400")}>
                  {STATUS_LABEL[step]}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Items" />
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
              <tr><th className="px-5 py-2.5">Product</th><th className="px-5 py-2.5 text-right">Qty</th><th className="px-5 py-2.5 text-right">Price</th><th className="px-5 py-2.5 text-right">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td className="px-5 py-3 text-stone-900">{item.productName}</td>
                  <td className="tabular px-5 py-3 text-right">{item.quantity}</td>
                  <td className="tabular px-5 py-3 text-right text-stone-600">{money(item.unitPrice)}</td>
                  <td className="tabular px-5 py-3 text-right font-medium">{money(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-stone-200"><td colSpan={3} className="px-5 py-3 text-right font-medium">Total</td><td className="tabular px-5 py-3 text-right text-base font-semibold">{money(order.total)}</td></tr>
            </tfoot>
          </table>
        </Card>

        <Card>
          <CardHeader title="Customer" />
          <dl className="space-y-4 p-5 text-sm">
            <div><dt className="text-stone-500">Name</dt><dd className="mt-0.5 font-medium text-stone-900">{order.customerName}</dd></div>
            <div><dt className="text-stone-500">Email</dt><dd className="mt-0.5 text-stone-900">{order.customerEmail}</dd></div>
            <div><dt className="text-stone-500">Channel</dt><dd className="mt-0.5 text-stone-900">{CHANNEL_LABEL[order.channel]}</dd></div>
            <div><dt className="text-stone-500">Status</dt><dd className="mt-1"><StatusBadge status={order.status} /></dd></div>
            {order.notes && <div><dt className="text-stone-500">Notes</dt><dd className="mt-0.5 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">{order.notes}</dd></div>}
            <div><dt className="text-stone-500">Last update</dt><dd className="mt-0.5 text-stone-900">{when(order.updatedAt)}</dd></div>
          </dl>
        </Card>
      </div>
    </>
  );
}
