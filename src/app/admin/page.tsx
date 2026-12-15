"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, ApiError, productsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCurrency } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n";
import type {
  AdminOverview,
  AdminUserItem,
  AuditLogItem,
  FarmerReview,
  FraudAlert,
  FraudAlertSeverity,
  FraudAlertStatus,
  Product,
  ReviewModerationStatus,
  UserRole,
} from "@/lib/types";

type AdminTab = "users" | "fraud" | "reviews" | "products" | "audit";

export default function AdminVerifyPage() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const {
    t,
    dateLocale,
    translateRole,
    translateCategory,
    translateProductTitle,
    translateFarmName,
    translateRegion,
    translateAlertStatus,
    translateAlertSeverity,
    translateAlertCategory,
    translateModerationStatus,
    translateReviewComment,
    translateModerationNote,
  } = useLanguage();
  const [activeTab, setActiveTab] = useState<AdminTab>("users");

  // Overview state
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [reseeding, setReseeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Users tab state
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [filterVerified, setFilterVerified] = useState<"" | "false" | "true">("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Fraud Alerts tab state
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [alertStatus, setAlertStatus] = useState<"" | FraudAlertStatus>("Open");
  const [alertSeverity, setAlertSeverity] = useState<"" | FraudAlertSeverity>("");
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  // Reviews Moderation tab state
  const [reviews, setReviews] = useState<FarmerReview[]>([]);
  const [reviewStatus, setReviewStatus] = useState<"" | ReviewModerationStatus>("Flagged");
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Products & Highlights tab state
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Audit Logs tab state
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== "Admin") return;
    try {
      const res = await adminApi.getOverview();
      setOverview(res);
    } catch {
      // Non-blocking overview fetch
    }
  }, [user]);

  const loadUsers = useCallback(async () => {
    if (!user || user.role !== "Admin") return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.listUsers({
        isVerified: filterVerified === "" ? "" : filterVerified === "true",
        search: search || undefined,
      });
      setUsers(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoading(false);
    }
  }, [user, filterVerified, search]);

  const loadAlerts = useCallback(async () => {
    if (!user || user.role !== "Admin") return;
    setLoadingAlerts(true);
    setError(null);
    try {
      const res = await adminApi.listFraudAlerts({
        status: alertStatus || undefined,
        severity: alertSeverity || undefined,
      });
      setAlerts(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoadingAlerts(false);
    }
  }, [user, alertStatus, alertSeverity]);

  const loadReviews = useCallback(async () => {
    if (!user || user.role !== "Admin") return;
    setLoadingReviews(true);
    setError(null);
    try {
      const res = await adminApi.listRatingsForModeration(reviewStatus || undefined);
      setReviews(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoadingReviews(false);
    }
  }, [user, reviewStatus]);

  const loadProducts = useCallback(async () => {
    if (!user || user.role !== "Admin") return;
    setLoadingProducts(true);
    setError(null);
    try {
      const res = await productsApi.listMine();
      setProducts(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoadingProducts(false);
    }
  }, [user]);

  const loadAuditLogs = useCallback(async () => {
    if (!user || user.role !== "Admin") return;
    setLoadingAudit(true);
    setError(null);
    try {
      const res = await adminApi.listAuditLogs(1, 40);
      setAuditLogs(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoadingAudit(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "Admin") return;
    let active = true;
    adminApi
      .getOverview()
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "Admin") return;
    let active = true;

    if (activeTab === "users") {
      adminApi
        .listUsers({
          isVerified: filterVerified === "" ? "" : filterVerified === "true",
          search: search || undefined,
        })
        .then((res) => {
          if (!active) return;
          setUsers(res.items);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (activeTab === "fraud") {
      adminApi
        .listFraudAlerts({
          status: alertStatus || undefined,
          severity: alertSeverity || undefined,
        })
        .then((res) => {
          if (!active) return;
          setAlerts(res.items);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
        })
        .finally(() => {
          if (active) setLoadingAlerts(false);
        });
    } else if (activeTab === "reviews") {
      adminApi
        .listRatingsForModeration(reviewStatus || undefined)
        .then((res) => {
          if (!active) return;
          setReviews(res.items);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
        })
        .finally(() => {
          if (active) setLoadingReviews(false);
        });
    } else if (activeTab === "products") {
      productsApi
        .listMine()
        .then((res) => {
          if (!active) return;
          setProducts(res.items);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
        })
        .finally(() => {
          if (active) setLoadingProducts(false);
        });
    } else {
      adminApi
        .listAuditLogs(1, 40)
        .then((res) => {
          if (!active) return;
          setAuditLogs(res.items);
          setError(null);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
        })
        .finally(() => {
          if (active) setLoadingAudit(false);
        });
    }

    return () => {
      active = false;
    };
  }, [user, activeTab, filterVerified, search, alertStatus, alertSeverity, reviewStatus]);

  if (!user || user.role !== "Admin") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#DCE6DF] bg-white p-6 text-center">
        <p className="font-semibold">{t.admin.authRequired}</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white"
        >
          {t.common.signIn}
        </Link>
      </div>
    );
  }

  async function handleReseed() {
    setReseeding(true);
    setError(null);
    setNotice(null);
    try {
      await adminApi.seedSampleData();
      setNotice(t.showcase.adminReseedSuccess);
      await Promise.all([
        loadOverview(),
        activeTab === "users"
          ? loadUsers()
          : activeTab === "fraud"
            ? loadAlerts()
            : activeTab === "reviews"
              ? loadReviews()
              : activeTab === "products"
                ? loadProducts()
                : loadAuditLogs(),
      ]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setReseeding(false);
    }
  }

  async function handleVerifyToggle(item: AdminUserItem, nextVerified: boolean, role?: UserRole) {
    try {
      await adminApi.verifyUser(item.id, nextVerified, role);
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.admin.verifyError);
    }
  }

  async function handleHighlightToggle(item: AdminUserItem) {
    try {
      const next = !item.isHighlighted;
      await adminApi.highlightFarmer(item.id, {
        isHighlighted: next,
        highlightBadge: next ? "Featured Farm" : undefined,
        highlightPriority: next ? 100 : 0,
      });
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update highlight status.");
    }
  }

  async function handleSuspendToggle(item: AdminUserItem) {
    try {
      const next = !item.isSuspended;
      await adminApi.suspendUser(
        item.id,
        next,
        next ? "Suspended by admin review" : undefined
      );
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update suspension status.");
    }
  }

  async function handleAlertAction(id: string, status: FraudAlertStatus) {
    try {
      await adminApi.resolveFraudAlert(id, status);
      await Promise.all([loadAlerts(), loadOverview()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update alert.");
    }
  }

  async function handleReviewModeration(id: string, status: ReviewModerationStatus) {
    try {
      await adminApi.moderateRating(id, status);
      await Promise.all([loadReviews(), loadOverview()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.trust.moderateError);
    }
  }

  async function handleProductHighlightToggle(product: Product) {
    try {
      const next = !product.isHighlighted;
      await adminApi.highlightProduct(product.id, next, next ? 100 : 0);
      await Promise.all([loadProducts(), loadOverview()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update product highlight.");
    }
  }

  function switchTab(tab: AdminTab) {
    if (tab === "products") setLoadingProducts(true);
    if (tab === "audit") setLoadingAudit(true);
    if (tab === "fraud") setLoadingAlerts(true);
    if (tab === "reviews") setLoadingReviews(true);
    setActiveTab(tab);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1B4332]">{t.admin.title}</h1>
          <p className="text-sm text-stone-500">{t.admin.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={reseeding}
            onClick={() => void handleReseed()}
            className="rounded-xl border border-[#1B4332] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE] disabled:opacity-50"
          >
            {reseeding ? t.common.updating : t.showcase.adminReseedBtn}
          </button>

          <div className="inline-flex flex-wrap rounded-xl border border-[#D4DFD7] bg-white p-1 text-xs shadow-2xs">
            {(
              [
                ["users", t.trust.usersTab],
                ["fraud", t.trust.fraudTab],
                ["reviews", t.trust.reviewsTab],
                ["products", t.showcase.adminProductsTab],
                ["audit", t.showcase.adminAuditTab],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => switchTab(tabId)}
                className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                  activeTab === tabId
                    ? "bg-[#1B4332] text-white"
                    : "text-[#1F2933] hover:bg-[#E9F5EE]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Platform KPI Overview Strip */}
      {overview && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">{t.showcase.adminOverviewGmv}</p>
            <p className="mt-1 text-lg font-bold text-[#1B4332]">
              {formatPrice(overview.totalGmvUsd)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">{t.showcase.adminOverviewFees}</p>
            <p className="mt-1 text-lg font-bold text-[#2D6A4F]">
              {formatPrice(overview.totalPlatformFeesUsd)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">
              {t.showcase.adminOverviewOrders}
            </p>
            <p className="mt-1 text-lg font-bold text-[#1F2933]">
              {overview.pendingOrdersCount} / {overview.totalOrdersCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">
              {t.showcase.adminOverviewUsers}
            </p>
            <p className="mt-1 text-lg font-bold text-[#1F2933]">
              {overview.verifiedUsers} / {overview.pendingUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">
              {t.showcase.adminOverviewTrust}
            </p>
            <p className="mt-1 text-lg font-bold text-amber-700">
              {overview.openFraudAlertsCount} / {overview.flaggedReviewsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">
              {t.showcase.adminOverviewStock}
            </p>
            <p className="mt-1 text-lg font-bold text-[#1F2933]">
              {overview.lowStockProductsCount} / {overview.autoPausedProductsCount}
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          ✓ {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error === "__LOAD_ERROR__" ? t.admin.loadError : error}
        </div>
      )}

      {activeTab === "users" && (
        <>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <input
              type="text"
              placeholder={t.admin.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm"
            />
            <select
              value={filterVerified}
              onChange={(e) => setFilterVerified(e.target.value as "" | "false" | "true")}
              className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t.admin.allStatuses}</option>
              <option value="false">{t.admin.pendingVerification}</option>
              <option value="true">{t.admin.verified}</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8E4] bg-[#F7FAF8] text-xs uppercase text-stone-600">
                <tr>
                  <th className="px-4 py-3">{t.admin.userCol}</th>
                  <th className="px-4 py-3">{t.admin.businessCol}</th>
                  <th className="px-4 py-3">{t.admin.roleCol}</th>
                  <th className="px-4 py-3">{t.admin.statusCol}</th>
                  <th className="px-4 py-3 text-right">{t.admin.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3F1]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                      {t.admin.loadingUsers}
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                      {t.admin.noUsers}
                    </td>
                  </tr>
                ) : (
                  users.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1F2933]">{item.fullName}</p>
                        <p className="text-xs text-stone-500">{item.phoneNumber}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {item.businessName ? (
                          <>
                            <p className="font-semibold text-[#1F2933]">
                              {translateFarmName(item.businessName) || item.businessName}
                            </p>
                            <p>
                              {translateRegion(item.region)}
                              {item.role === "Farmer" && (item.reviewCount ?? 0) > 0
                                ? ` • ★ ${(item.averageRating ?? 0).toFixed(1)} (${item.reviewCount})`
                                : ""}
                            </p>
                          </>
                        ) : (
                          <span className="text-stone-400">{t.admin.noProfile}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold">
                          {translateRole(item.role)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.isVerified
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {item.isVerified ? t.common.verified : t.common.pending}
                          </span>
                          {item.isHighlighted && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              ★ {t.discovery.highlightedBadge}
                            </span>
                          )}
                          {item.isSuspended && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                              {t.trust.suspendedBadge}
                            </span>
                          )}
                          <span className="text-[11px] text-stone-500">
                            {t.trust.trustScoreLabel}: {item.trustScore ?? 100}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleVerifyToggle(item, !item.isVerified)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              item.isVerified
                                ? "border border-stone-300 text-stone-700 hover:bg-stone-100"
                                : "bg-[#1B4332] text-white hover:bg-[#2D6A4F]"
                            }`}
                          >
                            {item.isVerified ? t.admin.revoke : t.admin.approve}
                          </button>
                          {item.role === "Farmer" && item.isVerified && (
                            <button
                              type="button"
                              onClick={() => void handleHighlightToggle(item)}
                              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                item.isHighlighted
                                  ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                  : "border border-[#D4DFD7] text-[#1B4332] hover:bg-[#E9F5EE]"
                              }`}
                            >
                              {item.isHighlighted ? t.trust.unhighlightBtn : t.trust.highlightBtn}
                            </button>
                          )}
                          {item.role !== "Admin" && (
                            <button
                              type="button"
                              onClick={() => void handleSuspendToggle(item)}
                              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                item.isSuspended
                                  ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                                  : "border border-red-200 text-red-700 hover:bg-red-50"
                              }`}
                            >
                              {item.isSuspended ? t.trust.unsuspendBtn : t.trust.suspendBtn}
                            </button>
                          )}
                          {item.role !== "Driver" && item.role !== "Admin" && (
                            <button
                              type="button"
                              onClick={() => void handleVerifyToggle(item, true, "Driver")}
                              className="rounded-lg border border-[#D4DFD7] px-2.5 py-1.5 text-xs font-medium text-[#1B4332] hover:bg-[#E9F5EE]"
                            >
                              {t.admin.makeDriver}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === "fraud" && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-end gap-2">
            <select
              value={alertStatus}
              onChange={(e) => setAlertStatus(e.target.value as "" | FraudAlertStatus)}
              className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t.admin.allStatuses}</option>
              <option value="Open">{translateAlertStatus("Open")}</option>
              <option value="Investigating">{translateAlertStatus("Investigating")}</option>
              <option value="Resolved">{translateAlertStatus("Resolved")}</option>
              <option value="Dismissed">{translateAlertStatus("Dismissed")}</option>
            </select>
            <select
              value={alertSeverity}
              onChange={(e) => setAlertSeverity(e.target.value as "" | FraudAlertSeverity)}
              className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t.trust.allSeverities}</option>
              <option value="Critical">{translateAlertSeverity("Critical")}</option>
              <option value="High">{translateAlertSeverity("High")}</option>
              <option value="Medium">{translateAlertSeverity("Medium")}</option>
              <option value="Low">{translateAlertSeverity("Low")}</option>
            </select>
          </div>

          {loadingAlerts ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-8 text-center text-sm text-stone-500">
              ...
            </div>
          ) : alerts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-8 text-center text-sm text-stone-500">
              {t.trust.noAlerts}
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-2xl border border-[#E2E8E4] bg-white p-4 text-xs shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            alert.severity === "Critical" || alert.severity === "High"
                              ? "bg-red-100 text-red-800"
                              : alert.severity === "Medium"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {translateAlertSeverity(alert.severity)}
                        </span>
                        <span className="rounded bg-[#F1F5F2] px-2 py-0.5 font-mono font-semibold text-[#1B4332]">
                          {alert.ruleCode}
                        </span>
                        <span className="text-stone-500">
                          {translateAlertCategory(alert.category)}
                        </span>
                        <span className="text-stone-400">
                          {new Date(alert.createdAt).toLocaleString(dateLocale)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-medium text-[#1F2933]">{alert.summary}</p>
                      {alert.subjectUserName && (
                        <p className="mt-1 text-stone-500">
                          {alert.subjectUserName} ({alert.subjectUserPhone})
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-semibold text-stone-700">
                        {translateAlertStatus(alert.status)}
                      </span>
                      {alert.status === "Open" || alert.status === "Investigating" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleAlertAction(alert.id, "Resolved")}
                            className="rounded-lg bg-[#1B4332] px-2.5 py-1 font-semibold text-white hover:bg-[#2D6A4F]"
                          >
                            {t.trust.resolveBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleAlertAction(alert.id, "Dismissed")}
                            className="rounded-lg border border-[#D4DFD7] px-2.5 py-1 font-semibold text-stone-600 hover:bg-stone-100"
                          >
                            {t.trust.dismissBtn}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "reviews" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value as "" | ReviewModerationStatus)}
              className="rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t.admin.allStatuses}</option>
              <option value="Flagged">{translateModerationStatus("Flagged")}</option>
              <option value="Published">{translateModerationStatus("Published")}</option>
              <option value="Hidden">{translateModerationStatus("Hidden")}</option>
            </select>
          </div>

          {loadingReviews ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-8 text-center text-sm text-stone-500">
              ...
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-8 text-center text-sm text-stone-500">
              {t.trust.noReviewsToModerate}
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-[#E2E8E4] bg-white p-4 text-xs shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#1F2933]">
                          {translateFarmName(rev.restaurantName) || t.ratings.buyerFallback}
                        </span>
                        <span className="font-semibold text-amber-600">
                          ★ {rev.overallRating.toFixed(1)}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                          {translateModerationStatus(rev.moderationStatus)}
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="mt-1.5 text-sm text-stone-700">
                          {translateReviewComment(rev.comment)}
                        </p>
                      )}
                      {rev.moderationNote && (
                        <p className="mt-1 text-red-700">
                          {translateModerationNote(rev.moderationNote)}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-1.5">
                      {rev.moderationStatus !== "Published" && (
                        <button
                          type="button"
                          onClick={() => void handleReviewModeration(rev.id, "Published")}
                          className="rounded-lg bg-[#1B4332] px-3 py-1.5 font-semibold text-white hover:bg-[#2D6A4F]"
                        >
                          {t.trust.publishReviewBtn}
                        </button>
                      )}
                      {rev.moderationStatus !== "Hidden" && (
                        <button
                          type="button"
                          onClick={() => void handleReviewModeration(rev.id, "Hidden")}
                          className="rounded-lg border border-red-200 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-50"
                        >
                          {t.trust.hideReviewBtn}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "products" && (
        <div className="space-y-3">
          {loadingProducts ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-8 text-center text-sm text-stone-500">
              ...
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-8 text-center text-sm text-stone-500">
              {t.farmer.noListings}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8E4] bg-white p-4 text-xs shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-[#1F2933]">
                        {translateProductTitle(p.title)}
                      </span>
                      {p.isHighlighted && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          ★ {t.discovery.highlightedBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-stone-500">
                      {translateFarmName(p.farmer?.businessName) || p.farmer?.fullName || "—"} •{" "}
                      {translateCategory(p.category)} • {p.availableStockKg} {t.common.kg} •{" "}
                      {formatPrice(p.basePricePerKg)}/{t.common.kg}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleProductHighlightToggle(p)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 font-semibold ${
                      p.isHighlighted
                        ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border border-[#D4DFD7] text-[#1B4332] hover:bg-[#E9F5EE]"
                    }`}
                  >
                    {p.isHighlighted
                      ? t.showcase.unhighlightProductBtn
                      : t.showcase.highlightProductBtn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "audit" && (
        <div className="overflow-x-auto rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8E4] bg-[#F7FAF8] uppercase text-stone-600">
              <tr>
                <th className="px-4 py-3">{t.showcase.auditActionCol}</th>
                <th className="px-4 py-3">{t.showcase.auditTargetCol}</th>
                <th className="px-4 py-3">{t.showcase.auditDetailsCol}</th>
                <th className="px-4 py-3 text-right">{t.showcase.auditTimeCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F3F1]">
              {loadingAudit ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-500">
                    ...
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-500">
                    {t.showcase.noAuditLogs}
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-[#1B4332]">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      {log.targetType}
                      {log.targetId ? ` • ${log.targetId.slice(0, 8)}` : ""}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-stone-500">
                      {log.detailsJson || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-stone-500">
                      {new Date(log.createdAt).toLocaleString(dateLocale)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
