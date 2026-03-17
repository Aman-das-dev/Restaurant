export type OrderStatus = "pending" | "preparing" | "ready" | "delivered";

export type OrderItem = {
  name: string;
  qty: number;
  price: number;
};

export type Order = {
  id: string;
  mongoId?: string;
  customerName: string;
  phone: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentId?: string;
  paymentStatus?: "pending" | "paid" | "failed";
  gatewayOrderId?: string;
  createdAt: string;
  time: string;
};

export type DashboardStats = {
  total: number;
  pending: number;
  preparing: number;
  ready: number;
  revenue: number;
};

export type CreateOrderInput = {
  customerName: string;
  phone: string;
  items: OrderItem[];
};

export type CreatePaymentInput = CreateOrderInput;

export type PaymentOrderResponse = {
  keyId: string;
  amount: number;
  currency: string;
  razorpayOrderId: string;
  customerName: string;
  customerPhone: string;
};

export type VerifyPaymentInput = CreateOrderInput & {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};
