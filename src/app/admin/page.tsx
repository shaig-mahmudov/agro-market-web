"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { AdminUserItem, UserRole } from "@/lib/types";

export default function AdminVerifyPage() {
  const { user } = useAuth();
  const { t, translateRole } = useLanguage();
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [filterVerified, setFilterVerified] = useState<"" | "false" | "true">("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!user || user.role !== "Admin") return;
    let active = true;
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
    return () => {
      active = false;
    };
  }, [user, filterVerified, search]);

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

  async function handleVerifyToggle(item: AdminUserItem, nextVerified: boolean, role?: UserRole) {
    try {
      await adminApi.verifyUser(item.id, nextVerified, role);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.admin.verifyError);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1B4332]">{t.admin.title}</h1>
          <p className="text-sm text-stone-500">
            {t.admin.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error === "__LOAD_ERROR__" ? t.admin.loadError : error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-xs">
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
                        <p className="font-semibold text-[#1F2933]">{item.businessName}</p>
                        <p>{item.region}</p>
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
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.isVerified
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.isVerified ? t.common.verified : t.common.pending}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleVerifyToggle(item, !item.isVerified)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          item.isVerified
                            ? "border border-stone-300 text-stone-700 hover:bg-stone-100"
                            : "bg-[#1B4332] text-white hover:bg-[#2D6A4F]"
                        }`}
                      >
                        {item.isVerified ? t.admin.revoke : t.admin.approve}
                      </button>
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
    </div>
  );
}
