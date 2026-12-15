import type {
  AdminOverview,
  AdminUserItem,
  AuditLogItem,
  AuthResponse,
  BootstrapAccountsResponse,
  BuyerRequest,
  BuyerRequestOffer,
  BuyerRequestStatus,
  BuyerType,
  CheckoutGroup,
  DeliveryRun,
  DeliveryRunStatus,
  FarmerDirectoryItem,
  FarmerReview,
  FarmerReviewsPage,
  FarmerSentOfferItem,
  FraudAlert,
  FraudAlertCategory,
  FraudAlertSeverity,
  FraudAlertStatus,
  FulfillmentType,
  HighlightedFarmer,
  Order,
  OrderStatus,
  PagedResult,
  PaymentMethod,
  PaymentStatus,
  MediaUploadResult,
  Product,
  ProductMetadata,
  ProfileResponse,
  ReviewModerationStatus,
  SendOtpResponse,
  StockMovement,
  TelegramDeepLinkResponse,
  UserRole,
  UserSummary,
} from "./types";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5095"
).replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "agromarket_access_token";
const REFRESH_TOKEN_KEY = "agromarket_refresh_token";

export class ApiError extends Error {
  status: number;
  details?: Record<string, string[]>;

  constructor(message: string, status: number, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function getStoredTokens() {
  if (typeof window === "undefined") return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json();
    const message =
      body.detail || body.title || `Request failed with status ${res.status}`;
    return new ApiError(message, res.status, body.errors);
  } catch {
    return new ApiError(`Request failed with status ${res.status}`, res.status);
  }
}

export async function tryRefreshTokens(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  const res = await fetch(`${API_BASE}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    clearStoredTokens();
    return null;
  }

  const data = (await res.json()) as AuthResponse;
  setStoredTokens(data.accessToken, data.refreshToken);
  return data.accessToken;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers, ...rest } = options;
  const { accessToken } = getStoredTokens();

  const buildHeaders = (token: string | null) => ({
    ...(rest.body ? { "Content-Type": "application/json" } : {}),
    ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  });

  let res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: buildHeaders(accessToken),
  });

  if (res.status === 401 && auth) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      res = await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers: buildHeaders(refreshed),
      });
    }
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export async function convertImageToWebp(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (width <= 0 || height <= 0) {
        resolve(file);
        return;
      }

      if (width > maxDimension || height > maxDimension) {
        const scale = Math.min(maxDimension / width, maxDimension / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, "") || "image";
          const webpFile = new File([blob], `${baseName}.webp`, {
            type: "image/webp",
            lastModified: Date.now(),
          });
          resolve(webpFile);
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadMultipartImage(
  path: string,
  file: File
): Promise<MediaUploadResult> {
  const webpFile = await convertImageToWebp(file);
  const { accessToken } = getStoredTokens();

  const sendUpload = async (token: string | null) => {
    const formData = new FormData();
    formData.append("file", webpFile);

    return fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
  };

  let res = await sendUpload(accessToken);

  if (res.status === 401) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      res = await sendUpload(refreshed);
    }
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  return (await res.json()) as MediaUploadResult;
}

export const authApi = {
  sendOtp: (phoneNumber: string) =>
    apiFetch<SendOtpResponse>("/api/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ phoneNumber }),
    }),

  verifyOtp: (payload: {
    phoneNumber: string;
    code: string;
    fullName?: string;
    role?: "Farmer" | "Restaurant";
  }) =>
    apiFetch<AuthResponse>("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  me: () => apiFetch<UserSummary>("/api/auth/me", { auth: true }),

  telegramDeepLink: () =>
    apiFetch<TelegramDeepLinkResponse>("/api/auth/telegram-deep-link", {
      auth: true,
    }),

  linkTelegram: (payload: { telegramChatId: number; deepLinkToken?: string }) =>
    apiFetch<{ userId: string; telegramChatId: number }>("/api/auth/link-telegram", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  bootstrapAccounts: () =>
    apiFetch<BootstrapAccountsResponse>("/api/auth/bootstrap-accounts"),

  demoLogin: async (phoneNumber: string): Promise<AuthResponse> => {
    try {
      return await apiFetch<AuthResponse>("/api/auth/demo-login", {
        method: "POST",
        body: JSON.stringify({ phoneNumber }),
      });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 405)) {
        const otp = await authApi.sendOtp(phoneNumber);
        return await authApi.verifyOtp({
          phoneNumber,
          code: otp.devOtpCode || "123456",
        });
      }
      throw err;
    }
  },

  logout: async () => {
    const { refreshToken } = getStoredTokens();
    if (refreshToken) {
      await apiFetch<void>("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }).catch(() => undefined);
    }
    clearStoredTokens();
  },
};

export const profileApi = {
  getMine: () => apiFetch<ProfileResponse>("/api/profiles/me", { auth: true }),

  upsertMine: (payload: {
    fullName?: string;
    businessName: string;
    region: string;
    address: string;
    preferredDeliveryWindow?: string;
    taxId?: string;
    approxDeliveryHoursMin?: number;
    approxDeliveryHoursMax?: number;
    supportedFulfillmentTypes?: string[];
  }) =>
    apiFetch<ProfileResponse>("/api/profiles/me", {
      method: "PUT",
      auth: true,
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  listUsers: (params?: {
    role?: UserRole | "";
    isVerified?: boolean | "";
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.isVerified !== "" && params?.isVerified !== undefined) {
      qs.set("isVerified", String(params.isVerified));
    }
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<AdminUserItem>>(`/api/admin/users${suffix}`, {
      auth: true,
    });
  },

  verifyUser: (id: string, isVerified: boolean, role?: UserRole) =>
    apiFetch<AdminUserItem>(`/api/admin/users/${id}/verify`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ isVerified, ...(role ? { role } : {}) }),
    }),

  highlightFarmer: (
    id: string,
    payload: {
      isHighlighted: boolean;
      highlightBadge?: string;
      highlightPriority?: number;
      highlightedUntil?: string | null;
    }
  ) =>
    apiFetch<AdminUserItem>(`/api/admin/farmers/${id}/highlight`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify(payload),
    }),

  highlightProduct: (id: string, isHighlighted: boolean, highlightPriority = 10) =>
    apiFetch<Product>(`/api/admin/products/${id}/highlight`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ isHighlighted, highlightPriority }),
    }),

  suspendUser: (id: string, isSuspended: boolean, reason?: string) =>
    apiFetch<AdminUserItem>(`/api/admin/users/${id}/suspend`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ isSuspended, ...(reason ? { reason } : {}) }),
    }),

  listFraudAlerts: (params?: {
    status?: FraudAlertStatus | "";
    severity?: FraudAlertSeverity | "";
    category?: FraudAlertCategory | "";
  }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.severity) qs.set("severity", params.severity);
    if (params?.category) qs.set("category", params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<FraudAlert>>(`/api/admin/fraud-alerts${suffix}`, {
      auth: true,
    });
  },

  resolveFraudAlert: (id: string, status: FraudAlertStatus, resolutionNote?: string) =>
    apiFetch<FraudAlert>(`/api/admin/fraud-alerts/${id}`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ status, ...(resolutionNote ? { resolutionNote } : {}) }),
    }),

  listRatingsForModeration: (status?: ReviewModerationStatus | "") => {
    const suffix = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<PagedResult<FarmerReview>>(`/api/admin/ratings${suffix}`, {
      auth: true,
    });
  },

  moderateRating: (id: string, status: ReviewModerationStatus, moderationNote?: string) =>
    apiFetch<FarmerReview>(`/api/admin/ratings/${id}/moderation`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ status, ...(moderationNote ? { moderationNote } : {}) }),
    }),

  markOrderPaid: (id: string, paymentStatus: PaymentStatus, paymentMethod?: PaymentMethod) =>
    apiFetch<Order>(`/api/admin/orders/${id}/payment`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ paymentStatus, ...(paymentMethod ? { paymentMethod } : {}) }),
    }),

  getOverview: () => apiFetch<AdminOverview>("/api/admin/overview", { auth: true }),

  listAuditLogs: (page = 1, pageSize = 30) =>
    apiFetch<PagedResult<AuditLogItem>>(
      `/api/admin/audit-logs?page=${page}&pageSize=${pageSize}`,
      { auth: true }
    ),

  seedSampleData: () =>
    apiFetch<{
      usersCreated: number;
      profilesCreated: number;
      productsCreated: number;
      ordersCreated: number;
      deliveryRunsCreated: number;
    }>("/api/admin/seed", { method: "POST", auth: true }),
};

export const productsApi = {
  listCatalog: (params?: {
    category?: string;
    region?: string;
    search?: string;
    farmerId?: string;
    isOrganic?: boolean;
    minRating?: number;
    maxDeliveryHours?: number;
    minPrice?: number;
    maxPrice?: number;
    maxMinOrderKg?: number;
    grade?: string;
    inStockOnly?: boolean;
    highlightedOnly?: boolean;
    fulfillmentType?: FulfillmentType;
    sortBy?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.region) qs.set("region", params.region);
    if (params?.search) qs.set("search", params.search);
    if (params?.farmerId) qs.set("farmerId", params.farmerId);
    if (params?.isOrganic) qs.set("isOrganic", "true");
    if (params?.minRating !== undefined) qs.set("minRating", String(params.minRating));
    if (params?.maxDeliveryHours !== undefined) qs.set("maxDeliveryHours", String(params.maxDeliveryHours));
    if (params?.minPrice !== undefined) qs.set("minPrice", String(params.minPrice));
    if (params?.maxPrice !== undefined) qs.set("maxPrice", String(params.maxPrice));
    if (params?.maxMinOrderKg !== undefined) qs.set("maxMinOrderKg", String(params.maxMinOrderKg));
    if (params?.grade) qs.set("grade", params.grade);
    if (params?.inStockOnly) qs.set("inStockOnly", "true");
    if (params?.highlightedOnly) qs.set("highlightedOnly", "true");
    if (params?.fulfillmentType) qs.set("fulfillmentType", params.fulfillmentType);
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<Product>>(`/api/products${suffix}`);
  },

  listMine: () =>
    apiFetch<PagedResult<Product>>("/api/products/mine", { auth: true }),

  listStockMovements: (productId: string, pageSize = 15) =>
    apiFetch<PagedResult<StockMovement>>(
      `/api/products/${productId}/stock-movements?pageSize=${pageSize}`,
      { auth: true }
    ),

  uploadImage: (file: File) =>
    uploadMultipartImage("/api/products/images", file),

  create: (payload: {
    category: string;
    title: string;
    description?: string;
    availableStockKg: number;
    minOrderKg: number;
    basePricePerKg: number;
    metadata?: Partial<ProductMetadata>;
    imageUrls?: string[];
    priceTiers?: { minQuantityKg: number; pricePerKg: number }[];
    lowStockThresholdKg?: number;
    autoPauseWhenOutOfStock?: boolean;
    dailyAutoRestockKg?: number;
  }) =>
    apiFetch<Product>("/api/products", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  update: (
    id: string,
    payload: {
      category?: string;
      title?: string;
      description?: string;
      availableStockKg?: number;
      minOrderKg?: number;
      basePricePerKg?: number;
      imageUrls?: string[];
      priceTiers?: { minQuantityKg: number; pricePerKg: number }[];
      isActive?: boolean;
      rowVersion?: number;
      lowStockThresholdKg?: number;
      clearLowStockThreshold?: boolean;
      autoPauseWhenOutOfStock?: boolean;
      dailyAutoRestockKg?: number;
      clearDailyAutoRestock?: boolean;
    }
  ) =>
    apiFetch<Product>(`/api/products/${id}`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiFetch<void>(`/api/products/${id}`, {
      method: "DELETE",
      auth: true,
    }),
};

export const farmersApi = {
  list: (params?: {
    search?: string;
    region?: string;
    category?: string;
    minRating?: number;
    maxDeliveryHours?: number;
    isOrganic?: boolean;
    highlightedOnly?: boolean;
    fulfillmentType?: FulfillmentType;
    sortBy?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.region) qs.set("region", params.region);
    if (params?.category) qs.set("category", params.category);
    if (params?.minRating !== undefined) qs.set("minRating", String(params.minRating));
    if (params?.maxDeliveryHours !== undefined) qs.set("maxDeliveryHours", String(params.maxDeliveryHours));
    if (params?.isOrganic) qs.set("isOrganic", "true");
    if (params?.highlightedOnly) qs.set("highlightedOnly", "true");
    if (params?.fulfillmentType) qs.set("fulfillmentType", params.fulfillmentType);
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<FarmerDirectoryItem>>(`/api/farmers${suffix}`);
  },

  listHighlighted: (limit = 6) =>
    apiFetch<HighlightedFarmer[]>(`/api/farmers/highlighted?limit=${limit}`),
};

export const ratingsApi = {
  listByFarmer: (farmerId: string, page = 1, pageSize = 10) =>
    apiFetch<FarmerReviewsPage>(
      `/api/farmers/${farmerId}/ratings?page=${page}&pageSize=${pageSize}`
    ),

  submitForOrder: (
    orderId: string,
    payload: {
      qualityRating: number;
      accuracyRating: number;
      packagingRating: number;
      deliveryRating: number;
      communicationRating: number;
      valueRating: number;
      comment?: string;
      photoUrls?: string[];
    }
  ) =>
    apiFetch<FarmerReview>(`/api/orders/${orderId}/rating`, {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  reply: (ratingId: string, reply: string) =>
    apiFetch<FarmerReview>(`/api/ratings/${ratingId}/reply`, {
      method: "POST",
      auth: true,
      body: JSON.stringify({ reply }),
    }),

  uploadPhoto: (file: File) => uploadMultipartImage("/api/ratings/photos", file),
};

export const ordersApi = {
  checkout: (payload: {
    items: { productId: string; weightKg: number }[];
    deliveryAddress?: string;
    scheduledDeliveryDate?: string;
    paymentMethod?: PaymentMethod;
    fulfillmentType?: FulfillmentType;
  }) =>
    apiFetch<CheckoutGroup>("/api/orders/checkout", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  repeatOrder: (checkoutGroupId: string) =>
    apiFetch<CheckoutGroup>(`/api/orders/${checkoutGroupId}/repeat`, {
      method: "POST",
      auth: true,
      body: JSON.stringify({}),
    }),

  listCheckoutGroups: () =>
    apiFetch<PagedResult<CheckoutGroup>>("/api/orders/checkout-groups", {
      auth: true,
    }),

  listOrders: (params?: { status?: OrderStatus; unassignedOnly?: boolean; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.unassignedOnly) qs.set("unassignedOnly", "true");
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<Order>>(`/api/orders${suffix}`, { auth: true });
  },

  respond: (id: string, accept: boolean) =>
    apiFetch<Order>(`/api/orders/${id}/respond`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ accept }),
    }),

  uploadProofPhoto: (id: string, file: File) =>
    uploadMultipartImage(`/api/orders/${id}/proof-photo`, file),

  reconcile: (
    id: string,
    items: {
      orderItemId: string;
      actualDeliveredWeightKg: number;
      rejectedWeightKg: number;
      proofPhotoUrl?: string;
    }[]
  ) =>
    apiFetch<Order>(`/api/orders/${id}/reconcile`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ items }),
    }),

  confirmReceipt: (id: string, approve: boolean, disputeNote?: string) =>
    apiFetch<Order>(`/api/orders/${id}/confirm`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ approve, ...(disputeNote ? { disputeNote } : {}) }),
    }),

  simulateTelegramCallback: (payload: {
    telegramChatId: number;
    orderId: string;
    accept: boolean;
  }) =>
    apiFetch<{ handled: string }>("/api/webhooks/telegram", {
      method: "POST",
      body: JSON.stringify({
        update_id: Date.now(),
        callback_query: {
          id: `demo_${Date.now()}`,
          from: { id: payload.telegramChatId },
          data: `order:${payload.accept ? "accept" : "reject"}:${payload.orderId}`,
        },
      }),
    }),
};

export const logisticsApi = {
  listRuns: (params?: { status?: DeliveryRunStatus; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<DeliveryRun>>(`/api/logistics/runs${suffix}`, {
      auth: true,
    });
  },

  getRun: (id: string) =>
    apiFetch<DeliveryRun>(`/api/logistics/runs/${id}`, { auth: true }),

  createRun: (payload: {
    driverName: string;
    driverPhone: string;
    vehicleNote?: string;
    runDate?: string;
    orderIds: string[];
  }) =>
    apiFetch<DeliveryRun>("/api/logistics/runs", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  updateRunStatus: (id: string, status: DeliveryRunStatus) =>
    apiFetch<DeliveryRun>(`/api/logistics/runs/${id}/status`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ status }),
    }),
};

export const buyerRequestsApi = {
  list: (params?: {
    search?: string;
    category?: string;
    buyerType?: BuyerType | "";
    region?: string;
    status?: BuyerRequestStatus | "All" | "";
    neededWithinDays?: number;
    maxNeededDate?: string;
    minQuantityKg?: number;
    organicOnly?: boolean;
    sortBy?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.category) qs.set("category", params.category);
    if (params?.buyerType) qs.set("buyerType", params.buyerType);
    if (params?.region) qs.set("region", params.region);
    if (params?.status) qs.set("status", params.status);
    if (params?.neededWithinDays !== undefined) {
      qs.set("neededWithinDays", String(params.neededWithinDays));
    }
    if (params?.maxNeededDate) qs.set("maxNeededDate", params.maxNeededDate);
    if (params?.minQuantityKg !== undefined) {
      qs.set("minQuantityKg", String(params.minQuantityKg));
    }
    if (params?.organicOnly) qs.set("organicOnly", "true");
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PagedResult<BuyerRequest>>(`/api/buyer-requests${suffix}`, {
      auth: true,
    });
  },

  listMine: (page = 1, pageSize = 20) =>
    apiFetch<PagedResult<BuyerRequest>>(
      `/api/buyer-requests/mine?page=${page}&pageSize=${pageSize}`,
      { auth: true }
    ),

  listMyOffers: (page = 1, pageSize = 20) =>
    apiFetch<PagedResult<FarmerSentOfferItem>>(
      `/api/buyer-requests/my-offers?page=${page}&pageSize=${pageSize}`,
      { auth: true }
    ),

  create: (payload: {
    buyerType: BuyerType;
    category: string;
    productName: string;
    quantityKg: number;
    neededByDate: string;
    region: string;
    deliveryAddress?: string;
    targetMaxPricePerKg?: number;
    fulfillmentType?: FulfillmentType;
    isOrganicPreferred?: boolean;
    contactPhone?: string;
    notes?: string;
  }) =>
    apiFetch<BuyerRequest>("/api/buyer-requests", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  updateStatus: (id: string, status: BuyerRequestStatus) =>
    apiFetch<BuyerRequest>(`/api/buyer-requests/${id}/status`, {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ status }),
    }),

  remove: (id: string) =>
    apiFetch<void>(`/api/buyer-requests/${id}`, {
      method: "DELETE",
      auth: true,
    }),

  submitOffer: (
    requestId: string,
    payload: {
      offeredPricePerKg: number;
      availableQuantityKg: number;
      proposedDeliveryDate: string;
      message?: string;
    }
  ) =>
    apiFetch<BuyerRequestOffer>(`/api/buyer-requests/${requestId}/offers`, {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  respondOffer: (requestId: string, offerId: string, accept: boolean) =>
    apiFetch<BuyerRequest>(
      `/api/buyer-requests/${requestId}/offers/${offerId}/respond`,
      {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ accept }),
      }
    ),

  withdrawOffer: (requestId: string, offerId: string) =>
    apiFetch<BuyerRequestOffer>(
      `/api/buyer-requests/${requestId}/offers/${offerId}/withdraw`,
      {
        method: "PATCH",
        auth: true,
      }
    ),

  convertToOrder: (requestId: string, paymentMethod: PaymentMethod = "CashOnDelivery") =>
    apiFetch<CheckoutGroup>(`/api/buyer-requests/${requestId}/convert-to-order`, {
      method: "POST",
      auth: true,
      body: JSON.stringify({ paymentMethod }),
    }),
};
