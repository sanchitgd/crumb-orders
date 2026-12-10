"use client";

import { useState } from "react";
import { Button, Card, ErrorBanner, PageHeader, Skeleton, cx, inputClass } from "@/components/ui";
import { ApiError, postJson, putJson } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/useApi";

interface Draft {
  name: string;
  category: string;
  price: string;
  active: boolean;
}

const blank: Draft = { name: "", category: "", price: "", active: true };

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const { data, error, reload } = useApi<Product[]>("/products");
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  function start(target: Product | "new") {
    setSaveError(null);
    setEditing(target === "new" ? "new" : target.id);
    setDraft(target === "new" ? blank : { name: target.name, category: target.category, price: target.price.toFixed(2), active: target.active });
  }

  async function save() {
    setBusy(true);
    setSaveError(null);
    const body = { ...draft, price: draft.price === "" ? null : Number(draft.price) };
    try {
      if (editing === "new") await postJson("/products", body);
      else await putJson(`/products/${editing}`, body);
      setEditing(null);
      reload();
    } catch (e) {
      setSaveError(e as ApiError);
    } finally {
      setBusy(false);
    }
  }

  const fe = saveError?.fieldErrors ?? {};
  const editor = (
    <tr className="bg-amber-50/50">
      <td className="px-4 py-3"><input aria-label="Name" className={inputClass(!!fe.name)} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Cheese scone" /></td>
      <td className="px-4 py-3"><input aria-label="Category" className={inputClass(!!fe.category)} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="Pastry" /></td>
      <td className="px-4 py-3"><input aria-label="Price" className={cx(inputClass(!!fe.price), "text-right")} inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="2.80" /></td>
      <td className="px-4 py-3">
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" className="size-4 accent-amber-700" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> On sale
        </label>
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
        <Button onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </td>
    </tr>
  );

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={isAdmin ? "Prices here are used for every new order." : "Only the owner account can change products."}
        actions={isAdmin && <Button onClick={() => start("new")} disabled={editing !== null}>Add product</Button>}
      />
      {error && <ErrorBanner message={error.message} onRetry={reload} />}
      {saveError && (
        <div className="mb-4">
          <ErrorBanner message={Object.values(fe).length ? Object.values(fe).join(" · ") : saveError.message} />
        </div>
      )}
      <Card>
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-xs font-medium uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {editing === "new" && editor}
            {data?.map((p) =>
              editing === p.id ? (
                <Row key={p.id}>{editor}</Row>
              ) : (
                <tr key={p.id} className={cx(!p.active && "text-stone-400")}>
                  <td className="px-4 py-3 font-medium text-stone-900">{p.name}</td>
                  <td className="px-4 py-3 text-stone-600">{p.category}</td>
                  <td className="tabular px-4 py-3 text-right">{money(p.price)}</td>
                  <td className="px-4 py-3">
                    <span className={cx("rounded-full px-2 py-0.5 text-xs font-medium", p.active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500")}>
                      {p.active ? "On sale" : "Retired"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isAdmin && <Button variant="ghost" className="py-1" disabled={editing !== null} onClick={() => start(p)}>Edit</Button>}
                  </td>
                </tr>
              ),
            )}
            {!data && !error && [0, 1, 2, 3].map((i) => <tr key={i}><td colSpan={5} className="px-4 py-3"><Skeleton className="h-8" /></td></tr>)}
          </tbody>
        </table>
      </Card>
    </>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
