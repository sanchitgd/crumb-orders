// Shapes returned by the Spring Boot API (see api/src/main/java/dev/demo/orders/api/Dtos.java).

export type OrderStatus = "NEW" | "BAKING" | "READY" | "COMPLETED" | "CANCELLED";
export type Channel = "WEBSITE" | "PHONE" | "IN_STORE";

export const ORDER_STATUSES: OrderStatus[] = ["NEW", "BAKING", "READY", "COMPLETED", "CANCELLED"];
export const CHANNELS: Channel[] = ["WEBSITE", "IN_STORE", "PHONE"];

export interface User {
  email: string;
  name: string;
  roles: string[];
}

export interface Session {
  token: string;
  expiresAt: string;
  user: User;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  active: boolean;
}

export interface OrderSummary {
  id: number;
  reference: string;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  channel: Channel;
  itemCount: number;
  total: number;
  createdAt: string;
}

export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderDetail extends Omit<OrderSummary, "itemCount"> {
  notes: string | null;
  items: OrderItem[];
  nextStatuses: OrderStatus[];
  updatedAt: string;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Stats {
  days: number;
  revenue: number;
  orders: number;
  averageOrderValue: number;
  revenueChangePct: number | null;
  ordersChangePct: number | null;
  openOrders: number;
  cancelledOrders: number;
  daily: { date: string; revenue: number; orders: number }[];
  byStatus: { status: OrderStatus; count: number }[];
  topProducts: { productId: number; name: string; quantity: number; revenue: number }[];
}

/** RFC 9457 problem document, as sent by the API for every error. */
export interface Problem {
  status: number;
  title?: string;
  detail?: string;
  errors?: Record<string, string>;
}
