import { MenuItem, normalizeMenuItem } from "@/data/menuData";
import {
  CreateOrderInput,
  CreatePaymentInput,
  DashboardStats,
  Order,
  OrderStatus,
  PaymentOrderResponse,
  VerifyPaymentInput,
} from "@/types/orders";
import { SiteSettings } from "@/types/site";

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const apiBaseUrl = configuredApiBaseUrl || (import.meta.env.DEV ? "http://127.0.0.1:3001/api" : "/api");

const buildMenuItemFormData = (item: Omit<MenuItem, "id">) => {
  const formData = new FormData();
  formData.append("name", item.name);
  formData.append("description", item.description);
  formData.append("price", String(item.price));
  formData.append("category", item.category);
  formData.append("isVeg", String(item.isVeg));

  if (item.image?.startsWith("data:image/")) {
    const [meta, data] = item.image.split(",", 2);
    const mime = meta.match(/^data:(.*?);base64$/)?.[1] || "image/jpeg";
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    const blob = new Blob([bytes], { type: mime });
    const extension = mime.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
    formData.append("imageFile", blob, `upload.${extension}`);
  } else {
    formData.append("image", item.image || "/placeholder.svg");
  }

  return formData;
};

const request = async <T>(input: string, init?: RequestInit): Promise<T> => {
  let response: Response;

  try {
    const isFormData = init?.body instanceof FormData;
    response = await fetch(`${apiBaseUrl}${input}`, {
      headers: isFormData ? init?.headers : {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the backend server. Start `npm run server` and try again.");
    }
    throw error;
  }

  if (!response.ok) {
    let message = "Request failed";

    try {
      const payload = await response.json();
      message = payload.message || message;
    } catch {
      message = response.statusText || message;
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
};

export const fetchMenu = async (): Promise<MenuItem[]> => {
  const items = await request<MenuItem[]>("/menu");
  return items.map(normalizeMenuItem);
};

export const createMenuItem = async (item: Omit<MenuItem, "id">): Promise<MenuItem> => {
  const created = await request<MenuItem>("/menu", {
    method: "POST",
    body: buildMenuItemFormData(item),
  });
  return normalizeMenuItem(created);
};

export const updateMenuItem = async (id: string, item: Omit<MenuItem, "id">): Promise<MenuItem> => {
  const updated = await request<MenuItem>(`/menu/${id}`, {
    method: "PUT",
    body: buildMenuItemFormData(item),
  });
  return normalizeMenuItem(updated);
};

export const deleteMenuItem = async (id: string) => {
  await request<void>(`/menu/${id}`, {
    method: "DELETE",
  });
};

export const fetchOrders = (params?: { phone?: string; id?: string }) => {
  const searchParams = new URLSearchParams();
  if (params?.phone) {
    searchParams.set("phone", params.phone);
  }
  if (params?.id) {
    searchParams.set("id", params.id);
  }
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return request<Order[]>(`/orders${query}`);
};

export const createOrder = (payload: CreateOrderInput) =>
  request<Order>("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const createPaymentOrder = (payload: CreatePaymentInput) =>
  request<PaymentOrderResponse>("/payments/create-order", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const verifyPayment = (payload: VerifyPaymentInput) =>
  request<Order>("/payments/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateOrderStatus = (id: string, status: OrderStatus) =>
  request<Order>(`/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const deleteOrder = (id: string) =>
  request<void>(`/orders/${id}`, {
    method: "DELETE",
  });

export const fetchDashboardStats = () => request<DashboardStats>("/dashboard/stats");

export const fetchSiteSettings = () => request<SiteSettings>("/settings/site");

export const updateSiteSettings = (payload: SiteSettings) =>
  request<SiteSettings>("/settings/site", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
