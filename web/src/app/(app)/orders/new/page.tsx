"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, CardHeader, ErrorBanner, Field, PageHeader, Skeleton, cx, inputClass } from "@/components/ui";
import { ApiError, postJson } from "@/lib/api";
import { CHANNEL_LABEL, money } from "@/lib/format";
import { CHANNELS, type Channel, type OrderDetail, type Product } from "@/lib/types";
import { useApi } from "@/lib/useApi";

interface Line {
  key: number;
  productId: string;
  quantity: string;
}

let nextKey = 1;
const emptyLine = (): Line => ({ key: nextKey++, productId: "", quantity: "1" });

export default function NewOrderPage() {
  const router = useRouter();
  const products = useApi<Product[]>("/products?activeOnly=true");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState<Channel>("WEBSITE");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>(() => [emptyLine()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  // Fields edited since the last save attempt: their old messages are hidden until the next try.
  const [edited, setEdited] = useState<string[]>([]);
  const touch = (field: string) => setEdited((f) => (f.includes(field) ? f : [...f, field]));

  const byId = new Map((products.data ?? []).map((p) => [String(p.id), p]));
  const estimate = lines.reduce((sum, l) => sum + (byId.get(l.productId)?.price ?? 0) * (Number(l.quantity) || 0), 0);
  const allFieldErrors = error?.fieldErrors ?? {};
  const fieldErrors = Object.fromEntries(Object.entries(allFieldErrors).filter(([field]) => !edited.includes(field)));
  const showBanner = error && (Object.keys(allFieldErrors).length === 0 || Object.keys(fieldErrors).length > 0);

  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setEdited([]);
    try {
      const order = await postJson<OrderDetail>("/orders", {
        customerName: name,
        customerEmail: email,
        channel,
        notes,
        items: lines.map((l) => ({ productId: l.productId ? Number(l.productId) : null, quantity: Number(l.quantity) })),
      });
      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(err as ApiError);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="New order" subtitle={<Link href="/orders" className="hover:text-stone-800">← Back to orders</Link>} />
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {showBanner && <ErrorBanner message={error.message} />}
          <Card>
            <CardHeader title="Customer" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Name" error={fieldErrors.customerName}>
                <input className={inputClass(!!fieldErrors.customerName)} value={name} onChange={(e) => { setName(e.target.value); touch("customerName"); }} placeholder="Jamie Baker" />
              </Field>
              <Field label="Email" error={fieldErrors.customerEmail}>
                <input className={inputClass(!!fieldErrors.customerEmail)} type="email" value={email} onChange={(e) => { setEmail(e.target.value); touch("customerEmail"); }} placeholder="jamie@example.com" />
              </Field>
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-stone-700">Channel</span>
                <div className="flex gap-2" role="radiogroup" aria-label="Channel">
                  {CHANNELS.map((c) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={channel === c}
                      key={c}
                      onClick={() => setChannel(c)}
                      className={cx(
                        "rounded-lg px-3.5 py-2 text-sm font-medium ring-1 transition",
                        channel === c ? "bg-amber-50 text-amber-800 ring-amber-500" : "bg-white text-stone-600 ring-stone-300 hover:bg-stone-50",
                      )}
                    >
                      {CHANNEL_LABEL[c]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Field label="Notes (optional)" error={fieldErrors.notes} hint="Pickup time, cake message, allergies…">
                  <textarea className={inputClass(!!fieldErrors.notes)} rows={2} value={notes} onChange={(e) => { setNotes(e.target.value); touch("notes"); }} />
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Items" subtitle={fieldErrors.items} />
            <div className="space-y-3 p-5">
              {!products.data && <Skeleton className="h-10" />}
              {products.data && lines.map((line, i) => {
                const product = byId.get(line.productId);
                const productError = fieldErrors[`items[${i}].productId`];
                const qtyError = fieldErrors[`items[${i}].quantity`];
                return (
                  <div key={line.key} className="flex flex-wrap items-start gap-3">
                    <div className="min-w-56 flex-1">
                      <select aria-label={`Product ${i + 1}`} className={inputClass(!!productError)} value={line.productId} onChange={(e) => { update(line.key, { productId: e.target.value }); touch(`items[${i}].productId`); touch("items"); }}>
                        <option value="">Choose a product…</option>
                        {products.data!.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} · {money(p.price)}</option>
                        ))}
                      </select>
                      {productError && <p role="alert" className="mt-1 text-xs text-rose-700">{productError}</p>}
                    </div>
                    <div className="w-24">
                      <input aria-label={`Quantity ${i + 1}`} className={inputClass(!!qtyError)} type="number" min={1} max={100} value={line.quantity} onChange={(e) => { update(line.key, { quantity: e.target.value }); touch(`items[${i}].quantity`); }} />
                      {qtyError && <p role="alert" className="mt-1 text-xs text-rose-700">{qtyError}</p>}
                    </div>
                    <div className="tabular w-24 py-2 text-right text-sm font-medium text-stone-700">
                      {product ? money(product.price * (Number(line.quantity) || 0)) : "—"}
                    </div>
                    <Button type="button" variant="ghost" aria-label={`Remove line ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}>
                      ✕
                    </Button>
                  </div>
                );
              })}
              <Button type="button" variant="secondary" onClick={() => setLines((ls) => [...ls, emptyLine()])}>+ Add item</Button>
            </div>
          </Card>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader title="Summary" />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex justify-between text-stone-600"><span>Lines</span><span className="tabular">{lines.filter((l) => l.productId).length}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Estimated total</span><span className="tabular">{money(estimate)}</span></div>
              <p className="text-xs text-stone-500">The server works out the final total from current prices.</p>
              <Button type="submit" className="w-full" disabled={busy || !products.data}>{busy ? "Saving…" : "Create order"}</Button>
            </div>
          </Card>
        </div>
      </form>
    </>
  );
}
