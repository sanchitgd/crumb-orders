import type { Channel, OrderStatus } from "./types";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const dayMonth = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

export const money = (n: number) => usd.format(n);
export const moneyShort = (n: number) => usdShort.format(n);
export const when = (iso: string) => dateTime.format(new Date(iso));
/** For yyyy-mm-dd dates from the API (no time zone shift). */
export const shortDay = (isoDate: string) => dayMonth.format(new Date(`${isoDate}T00:00:00Z`));
export const longDay = (isoDate: string) => fullDate.format(new Date(`${isoDate}T00:00:00Z`));

export function change(pct: number | null): { label: string; tone: "up" | "down" | "flat" } {
  if (pct === null) return { label: "new", tone: "flat" };
  if (pct === 0) return { label: "0%", tone: "flat" };
  return { label: `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`, tone: pct > 0 ? "up" : "down" };
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: "New",
  BAKING: "Baking",
  READY: "Ready",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const CHANNEL_LABEL: Record<Channel, string> = {
  WEBSITE: "Website",
  PHONE: "Phone",
  IN_STORE: "In store",
};

/** What the main button says for moving an order on. */
export const ACTION_LABEL: Record<OrderStatus, string> = {
  NEW: "Mark new",
  BAKING: "Start baking",
  READY: "Mark ready",
  COMPLETED: "Complete",
  CANCELLED: "Cancel order",
};
