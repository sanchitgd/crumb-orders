"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyShort, shortDay } from "@/lib/format";
import type { Stats } from "@/lib/types";

export function RevenueChart({ data }: { data: Stats["daily"] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#d97706" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e7e5e4" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDay} tick={{ fontSize: 12, fill: "#78716c" }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tickFormatter={moneyShort} tick={{ fontSize: 12, fill: "#78716c" }} tickLine={false} axisLine={false} width={56} />
          <Tooltip
            cursor={{ stroke: "#d6d3d1" }}
            content={({ active, payload }) => {
              const point = active && payload?.[0]?.payload as Stats["daily"][number] | undefined;
              if (!point) return null;
              return (
                <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs shadow-md">
                  <div className="font-medium text-stone-900">{shortDay(point.date)}</div>
                  <div className="mt-1 text-stone-600">{money(point.revenue)} · {point.orders} orders</div>
                </div>
              );
            }}
          />
          <Area type="monotone" dataKey="revenue" stroke="#b45309" strokeWidth={2.2} fill="url(#revenueFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
