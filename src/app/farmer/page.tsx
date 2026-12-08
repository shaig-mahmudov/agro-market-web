"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, productsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCurrency } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n";
import type { Product, StockMovement } from "@/lib/types";

export default function FarmerHubPage() {
  const { user } = useAuth();
  const { config: currencyConfig, formatPrice, toDisplayAmount, fromDisplayAmount } =
    useCurrency();
  const { t, translateCategory, translateProductTitle, translateStockMovementType } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState("Tomatoes");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [availableStockKg, setAvailableStockKg] = useState("150");
  const [minOrderKg, setMinOrderKg] = useState("15");
  const [basePricePerKg, setBasePricePerKg] = useState("0.85");
  const [tiers, setTiers] = useState<{ minKg: string; price: string }[]>([
    { minKg: "50", price: "0.75" },
  ]);
  const [variety, setVariety] = useState("");
  const [harvestDate, setHarvestDate] = useState("");
  const [grade, setGrade] = useState("A");
  const [packaging, setPackaging] = useState("10kg crate");
  const [isOrganic, setIsOrganic] = useState(false);
  const [lowStockThresholdKg, setLowStockThresholdKg] = useState("");
  const [dailyAutoRestockKg, setDailyAutoRestockKg] = useState("");
  const [autoPauseWhenOutOfStock, setAutoPauseWhenOutOfStock] = useState(true);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editStockKg, setEditStockKg] = useState("");
  const [editMinOrderKg, setEditMinOrderKg] = useState("");
  const [editBasePrice, setEditBasePrice] = useState("");
  const [editLowStockThresholdKg, setEditLowStockThresholdKg] = useState("");
  const [editDailyAutoRestockKg, setEditDailyAutoRestockKg] = useState("");
  const [editAutoPause, setEditAutoPause] = useState(true);
  const [editImageUrls, setEditImageUrls] = useState<string[]>([]);
  const [uploadingEditPhoto, setUploadingEditPhoto] = useState(false);
  const [editTiers, setEditTiers] = useState<{ minKg: string; price: string }[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const [historyProductId, setHistoryProductId] = useState<string | null>(null);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadMine = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await productsApi.listMine();
      setProducts(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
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
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user || (user.role !== "Farmer" && user.role !== "Admin")) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#DCE6DF] bg-white p-6 text-center">
        <p className="font-semibold">{t.farmer.authRequired}</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white"
        >
          {t.common.signIn}
        </Link>
      </div>
    );
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const priceTiers = tiers
        .filter((t) => Number(t.minKg) > 0 && Number(t.price) > 0)
        .map((t) => ({
          minQuantityKg: Number(t.minKg),
          pricePerKg: fromDisplayAmount(Number(t.price)),
        }));

      await productsApi.create({
        category,
        title,
        description: description || undefined,
        availableStockKg: Number(availableStockKg),
        minOrderKg: Number(minOrderKg),
        basePricePerKg: fromDisplayAmount(Number(basePricePerKg)),
        metadata: {
          variety: variety || null,
          harvestDate: harvestDate || null,
          grade: grade || null,
          packaging: packaging || null,
          isOrganic,
        },
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        priceTiers,
        lowStockThresholdKg: lowStockThresholdKg ? Number(lowStockThresholdKg) : undefined,
        autoPauseWhenOutOfStock,
        dailyAutoRestockKg: dailyAutoRestockKg ? Number(dailyAutoRestockKg) : undefined,
      });

      setTitle("");
      setDescription("");
      setLowStockThresholdKg("");
      setDailyAutoRestockKg("");
      setImageUrls([]);
      await loadMine();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.publishError);
    } finally {
      setCreating(false);
    }
  }

  function startEditing(product: Product) {
    if (editingId === product.id) {
      setEditingId(null);
      return;
    }
    setEditingId(product.id);
    setEditTitle(product.title);
    setEditStockKg(String(product.availableStockKg));
    setEditMinOrderKg(String(product.minOrderKg));
    setEditBasePrice(String(toDisplayAmount(product.basePricePerKg)));
    setEditLowStockThresholdKg(
      product.lowStockThresholdKg !== undefined && product.lowStockThresholdKg !== null
        ? String(product.lowStockThresholdKg)
        : ""
    );
    setEditDailyAutoRestockKg(
      product.dailyAutoRestockKg !== undefined && product.dailyAutoRestockKg !== null
        ? String(product.dailyAutoRestockKg)
        : ""
    );
    setEditAutoPause(product.autoPauseWhenOutOfStock ?? true);
    setEditImageUrls(product.imageUrls ? [...product.imageUrls] : []);
    setEditTiers(
      product.priceTiers.map((t) => ({
        minKg: String(t.minQuantityKg),
        price: String(toDisplayAmount(t.pricePerKg)),
      }))
    );
  }

  async function handleSaveEdit(product: Product) {
    setSavingEdit(true);
    setError(null);
    try {
      const priceTiers = editTiers
        .filter((t) => Number(t.minKg) > 0 && Number(t.price) > 0)
        .map((t) => ({
          minQuantityKg: Number(t.minKg),
          pricePerKg: fromDisplayAmount(Number(t.price)),
        }));

      await productsApi.update(product.id, {
        title: editTitle.trim() || product.title,
        availableStockKg: Number(editStockKg),
        minOrderKg: Number(editMinOrderKg),
        basePricePerKg: fromDisplayAmount(Number(editBasePrice)),
        imageUrls: editImageUrls,
        priceTiers,
        rowVersion: product.rowVersion,
        lowStockThresholdKg: editLowStockThresholdKg ? Number(editLowStockThresholdKg) : undefined,
        clearLowStockThreshold: !editLowStockThresholdKg,
        autoPauseWhenOutOfStock: editAutoPause,
        dailyAutoRestockKg: editDailyAutoRestockKg ? Number(editDailyAutoRestockKg) : undefined,
        clearDailyAutoRestock: !editDailyAutoRestockKg,
      });
      setEditingId(null);
      await loadMine();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.saveEditError);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleToggleActive(product: Product) {
    try {
      await productsApi.update(product.id, {
        isActive: !product.isActive,
        rowVersion: product.rowVersion,
      });
      await loadMine();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.updateError);
    }
  }

  async function handleAddStock(product: Product, deltaKg: number) {
    try {
      await productsApi.update(product.id, {
        availableStockKg: Math.max(0, product.availableStockKg + deltaKg),
        rowVersion: product.rowVersion,
      });
      await loadMine();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.stockError);
    }
  }

  async function handleToggleStockHistory(productId: string) {
    if (historyProductId === productId) {
      setHistoryProductId(null);
      return;
    }
    setHistoryProductId(productId);
    setLoadingHistory(true);
    try {
      const res = await productsApi.listStockMovements(productId, 15);
      setStockMovements(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load stock history.");
    } finally {
      setLoadingHistory(false);
    }
  }

  async function handleDelete(productId: string) {
    try {
      await productsApi.remove(productId);
      await loadMine();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.deleteError);
    }
  }

  async function handlePhotoUpload(file: File | null) {
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const uploaded = await productsApi.uploadImage(file);
      setImageUrls((prev) => [...prev, uploaded.url]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.uploadPhotoError);
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleEditPhotoUpload(file: File | null) {
    if (!file) return;
    setUploadingEditPhoto(true);
    setError(null);
    try {
      const uploaded = await productsApi.uploadImage(file);
      setEditImageUrls((prev) => [...prev, uploaded.url]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.farmer.uploadPhotoError);
    } finally {
      setUploadingEditPhoto(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick Customer Discovery Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B7E4C7] bg-[#E9F5EE] p-4">
        <div>
          <p className="text-sm font-bold text-[#1B4332]">
            {t.requests.farmerHubBannerTitle}
          </p>
          <p className="mt-0.5 text-xs text-[#2D6A4F]">
            {t.requests.farmerHubBannerSubtitle}
          </p>
        </div>
        <Link
          href="/requests"
          className="shrink-0 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
        >
          {t.requests.farmerHubBannerBtn} →
        </Link>
      </div>

      {!user.isVerified && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {t.farmer.pendingBanner}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error === "__LOAD_ERROR__" ? t.farmer.loadError : error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* New Produce Form */}
        <section className="rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-xs lg:col-span-5">
          <h1 className="text-xl font-bold text-[#1B4332]">{t.farmer.publishTitle}</h1>
          <form onSubmit={handleCreate} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.farmer.categoryLabel}
                </label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.farmer.varietyLabel}
                </label>
                <input
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder={t.farmer.varietyPlaceholder}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.farmer.titleLabel}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.farmer.titlePlaceholder}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.farmer.descriptionLabel}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.farmer.stockLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={availableStockKg}
                  onChange={(e) => setAvailableStockKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.farmer.minLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={minOrderKg}
                  onChange={(e) => setMinOrderKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  {t.farmer.baseLabel} {currencyConfig.symbol}/{t.common.kg}
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={basePricePerKg}
                  onChange={(e) => setBasePricePerKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2 rounded-xl bg-[#F7FAF8] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1B4332]">
                  {t.farmer.volumeTiersLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setTiers((prev) => [...prev, { minKg: "", price: "" }])}
                  className="text-xs font-semibold text-[#2D6A4F] hover:underline"
                >
                  {t.farmer.addTier}
                </button>
              </div>
              {tiers.map((tier, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder={t.farmer.minKgTierPlaceholder}
                    value={tier.minKg}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, minKg: e.target.value } : row))
                      )
                    }
                    className="w-1/2 rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder={`${currencyConfig.symbol}/${t.common.kg}`}
                    value={tier.price}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, price: e.target.value } : row))
                      )
                    }
                    className="w-1/2 rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                    className="px-1.5 text-xs text-stone-400 hover:text-red-600"
                    title={t.farmer.removeTierTitle}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder={t.farmer.gradePlaceholder}
                className="rounded-xl border border-[#D4DFD7] px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                value={packaging}
                onChange={(e) => setPackaging(e.target.value)}
                placeholder={t.farmer.packagingPlaceholder}
                className="rounded-xl border border-[#D4DFD7] px-2.5 py-2 text-xs"
              />
              <input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                title={t.farmer.harvestDateTitle}
                className="rounded-xl border border-[#D4DFD7] px-2 py-2 text-xs"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isOrganic}
                onChange={(e) => setIsOrganic(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
              <span>{t.farmer.organicLabel}</span>
            </label>

            {/* Auto Stock Control Settings */}
            <div className="space-y-2 rounded-xl border border-[#E2E8E4] bg-[#F7FAF8] p-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs">
                  <span className="font-semibold text-stone-700">
                    {t.stock.lowStockThresholdLabel}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={lowStockThresholdKg}
                    onChange={(e) => setLowStockThresholdKg(e.target.value)}
                    placeholder={t.stock.lowStockThresholdPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="text-xs">
                  <span className="font-semibold text-stone-700">
                    {t.stock.dailyAutoRestockLabel}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={dailyAutoRestockKg}
                    onChange={(e) => setDailyAutoRestockKg(e.target.value)}
                    placeholder={t.stock.dailyAutoRestockPlaceholder}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-700">
                <input
                  type="checkbox"
                  checked={autoPauseWhenOutOfStock}
                  onChange={(e) => setAutoPauseWhenOutOfStock(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#1B4332]"
                />
                <span>{t.stock.autoPauseLabel}</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t.farmer.photosLabel}
              </label>
              <input
                type="file"
                accept="image/webp,image/jpeg,image/png,.png,.jpg,.jpeg,.webp"
                disabled={uploadingPhoto || !user.isVerified || imageUrls.length >= 8}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  void handlePhotoUpload(file);
                }}
                className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-1.5 text-xs"
              />
              {uploadingPhoto && (
                <p className="mt-1 text-xs text-stone-500">
                  {t.farmer.convertingUploading}
                </p>
              )}
              {imageUrls.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {imageUrls.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${t.farmer.previewAlt} ${idx + 1}`}
                        className="h-14 w-14 rounded-lg border border-[#D4DFD7] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImageUrls((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow"
                        title={t.farmer.removePhotoTitle}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={creating || !user.isVerified}
              className="w-full rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
            >
              {creating ? t.farmer.publishing : t.farmer.publishButton}
            </button>
          </form>
        </section>

        {/* Farmer Listings */}
        <section className="space-y-3 lg:col-span-7">
          <h2 className="text-xl font-bold text-[#1B4332]">{t.farmer.inventoryTitle}</h2>
          {loading ? (
            <div className="rounded-2xl border border-[#E2E8E4] bg-white p-6 text-sm text-stone-500">
              {t.farmer.loadingListings}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-8 text-center text-sm text-stone-500">
              {t.farmer.noListings}
            </div>
          ) : (
            products.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {p.imageUrls && p.imageUrls.length > 0 && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.imageUrls[0]}
                        alt={p.title}
                        className="h-14 w-14 rounded-xl border border-[#E2E8E4] object-cover"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-[#1F2933]">
                          {translateProductTitle(p.title)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            p.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-stone-200 text-stone-600"
                          }`}
                        >
                          {p.isActive ? t.farmer.activeBadge : t.farmer.pausedBadge}
                        </span>
                        {p.stockStatus === "AutoPaused" && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            {t.stock.autoPausedBadge}
                          </span>
                        )}
                        {p.stockStatus === "LowStock" && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            {t.stock.lowStockBadge}
                          </span>
                        )}
                        {p.stockStatus === "OutOfStock" && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                            {t.stock.outOfStockBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {translateCategory(p.category)} • {t.farmer.stockPrefix}{" "}
                        <strong>
                          {p.availableStockKg} {t.common.kg}
                        </strong>{" "}
                        • {t.farmer.minPrefix} {p.minOrderKg} {t.common.kg} • {t.farmer.basePrefix}{" "}
                        {formatPrice(p.basePricePerKg)}/{t.common.kg}
                      </p>
                      {p.priceTiers.length > 0 && (
                        <p className="mt-0.5 text-[11px] text-[#2D6A4F]">
                          {t.farmer.tiersPrefix}{" "}
                          {p.priceTiers
                            .map(
                              (tier) =>
                                `${tier.minQuantityKg}+ ${t.common.kg} @ ${formatPrice(tier.pricePerKg)}`
                            )
                            .join(" | ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleAddStock(p, 25)}
                      className="rounded-lg border border-[#D4DFD7] px-2.5 py-1 text-xs font-semibold hover:bg-[#E9F5EE]"
                    >
                      {t.farmer.addStock25}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleStockHistory(p.id)}
                      className="rounded-lg border border-[#D4DFD7] px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-[#F7FAF8]"
                    >
                      {historyProductId === p.id
                        ? t.stock.closeHistoryButton
                        : t.stock.stockHistoryButton}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditing(p)}
                      className="rounded-lg border border-[#1B4332] px-2.5 py-1 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE]"
                    >
                      {editingId === p.id ? t.farmer.closeEdit : t.farmer.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(p)}
                      className="rounded-lg border border-[#D4DFD7] px-2.5 py-1 text-xs font-semibold hover:bg-stone-100"
                    >
                      {p.isActive ? t.farmer.pause : t.farmer.activate}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      {t.farmer.delete}
                    </button>
                  </div>
                </div>

                {historyProductId === p.id && (
                  <div className="mt-3 rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-3 text-xs">
                    {loadingHistory ? (
                      <p className="text-stone-500">...</p>
                    ) : stockMovements.length === 0 ? (
                      <p className="text-stone-500">{t.stock.noMovements}</p>
                    ) : (
                      <div className="space-y-1.5">
                        {stockMovements.map((m) => (
                          <div
                            key={m.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2EF] pb-1.5 last:border-b-0 last:pb-0"
                          >
                            <div>
                              <span className="font-semibold text-[#1B4332]">
                                {translateStockMovementType(m.movementType)}
                              </span>
                              {m.reason && (
                                <span className="ml-1.5 text-stone-500">{m.reason}</span>
                              )}
                            </div>
                            <span className="whitespace-nowrap font-mono text-[11px] text-stone-700">
                              {m.deltaKg >= 0 ? `+${m.deltaKg}` : m.deltaKg} {t.common.kg} →{" "}
                              <strong>
                                {m.balanceAfterKg} {t.common.kg}
                              </strong>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {editingId === p.id && (
                  <div className="mt-4 space-y-3 rounded-xl border border-[#DCE6DF] bg-[#FAF9F6] p-3.5 text-xs">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <label className="sm:col-span-2">
                        <span className="font-semibold text-stone-700">
                          {t.farmer.editTitleLabel}
                        </span>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                        />
                      </label>
                      <label>
                        <span className="font-semibold text-stone-700">
                          {t.farmer.stockLabel}
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          value={editStockKg}
                          onChange={(e) => setEditStockKg(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label>
                          <span className="font-semibold text-stone-700">
                            {t.farmer.minLabel}
                          </span>
                          <input
                            type="number"
                            step="0.5"
                            value={editMinOrderKg}
                            onChange={(e) => setEditMinOrderKg(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2 py-1.5"
                          />
                        </label>
                        <label>
                          <span className="font-semibold text-stone-700">
                            {t.farmer.baseLabel} {currencyConfig.symbol}/{t.common.kg}
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            value={editBasePrice}
                            onChange={(e) => setEditBasePrice(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2 py-1.5"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="font-semibold text-[#1B4332]">
                        {t.farmer.editPhotosLabel}
                      </span>
                      <input
                        type="file"
                        accept="image/webp,image/jpeg,image/png,.png,.jpg,.jpeg,.webp"
                        disabled={uploadingEditPhoto || editImageUrls.length >= 8}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          e.target.value = "";
                          void handleEditPhotoUpload(file);
                        }}
                        className="w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1 text-xs"
                      />
                      {uploadingEditPhoto && (
                        <p className="text-stone-500">{t.farmer.convertingShort}</p>
                      )}
                      {editImageUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {editImageUrls.map((url, idx) => (
                            <div key={`${url}-${idx}`} className="relative">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={url}
                                alt={`${t.farmer.previewAlt} ${idx + 1}`}
                                className="h-12 w-12 rounded-lg border border-[#D4DFD7] object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditImageUrls((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white"
                                title={t.farmer.removePhotoTitle}
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1B4332]">
                          {t.farmer.editTiersLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditTiers((prev) => [...prev, { minKg: "", price: "" }])
                          }
                          className="font-semibold text-[#2D6A4F] hover:underline"
                        >
                          {t.farmer.addTier}
                        </button>
                      </div>
                      {editTiers.map((tier, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder={t.farmer.minKgPlaceholder}
                            value={tier.minKg}
                            onChange={(e) =>
                              setEditTiers((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, minKg: e.target.value } : r
                                )
                              )
                            }
                            className="w-1/2 rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1"
                          />
                          <input
                            type="number"
                            step="0.01"
                            placeholder={`${currencyConfig.symbol}/${t.common.kg}`}
                            value={tier.price}
                            onChange={(e) =>
                              setEditTiers((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, price: e.target.value } : r
                                )
                              )
                            }
                            className="w-1/2 rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditTiers((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="px-1.5 text-stone-400 hover:text-red-600"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <label>
                        <span className="font-semibold text-stone-700">
                          {t.stock.lowStockThresholdLabel}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={editLowStockThresholdKg}
                          onChange={(e) => setEditLowStockThresholdKg(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                        />
                      </label>
                      <label>
                        <span className="font-semibold text-stone-700">
                          {t.stock.dailyAutoRestockLabel}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={editDailyAutoRestockKg}
                          onChange={(e) => setEditDailyAutoRestockKg(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                        />
                      </label>
                      <label className="flex items-end gap-2 pb-1.5">
                        <input
                          type="checkbox"
                          checked={editAutoPause}
                          onChange={(e) => setEditAutoPause(e.target.checked)}
                          className="h-4 w-4 accent-[#1B4332]"
                        />
                        <span className="font-semibold text-stone-700">
                          {t.stock.autoPauseLabel}
                        </span>
                      </label>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-[#D4DFD7] bg-white px-3 py-1.5 font-medium text-stone-600"
                      >
                        {t.common.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => void handleSaveEdit(p)}
                        className="rounded-lg bg-[#1B4332] px-3.5 py-1.5 font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                      >
                        {savingEdit ? t.common.saving : t.farmer.saveChanges}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
