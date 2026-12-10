import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { STATUS_LABEL } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx("rounded-2xl border border-stone-200 bg-white shadow-sm", className)}>{children}</section>;
}

export function CardHeader({ title, action, subtitle }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

const BUTTON = {
  primary: "bg-amber-700 text-white hover:bg-amber-800 focus-visible:outline-amber-700",
  secondary: "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 focus-visible:outline-stone-400",
  danger: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 focus-visible:outline-rose-400",
  ghost: "text-stone-600 hover:bg-stone-100 focus-visible:outline-stone-400",
};

type Variant = keyof typeof BUTTON;
const buttonClass = (variant: Variant, className?: string) =>
  cx(
    "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
    BUTTON[variant],
    className,
  );

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  NEW: "bg-sky-50 text-sky-700 ring-sky-600/20",
  BAKING: "bg-amber-50 text-amber-800 ring-amber-600/25",
  READY: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  COMPLETED: "bg-stone-100 text-stone-600 ring-stone-500/20",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

export const STATUS_DOT: Record<OrderStatus, string> = {
  NEW: "bg-sky-500",
  BAKING: "bg-amber-500",
  READY: "bg-emerald-500",
  COMPLETED: "bg-stone-400",
  CANCELLED: "bg-rose-500",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", STATUS_STYLE[status])}>
      <span className={cx("size-1.5 rounded-full", STATUS_DOT[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="font-medium underline underline-offset-2">
          Try again
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-lg bg-stone-200/70", className)} />;
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  // Messages sit outside the <label> so each field's accessible name is just its label.
  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
        {children}
      </label>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>
      )}
    </div>
  );
}

export const inputClass = (invalid?: boolean) =>
  cx(
    "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900 shadow-xs outline-none transition placeholder:text-stone-400",
    "focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20",
    invalid ? "border-rose-400" : "border-stone-300",
  );
