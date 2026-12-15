"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FarmerReviewsModal } from "@/components/FarmerReviewsModal";
import { farmersApi, ordersApi, productsApi, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { computeEffectiveUnitPrice, useCart } from "@/lib/cart";
import { useCurrency } from "@/lib/currency";
import { useLanguage } from "@/lib/i18n";
import {
  CATALOG_CATEGORIES,
  translateRegionQueryToApi,
  translateSearchQueryToApi,
} from "@/lib/search";
import type {
  FarmerDirectoryItem,
  FulfillmentType,
  HighlightedFarmer,
  PaymentMethod,
  Product,
} from "@/lib/types";

export default function CatalogPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, farmerGroups, totalKg, subtotal, addItem, updateQuantity, removeItem, clearCart } =
    useCart();
  const { formatPrice } = useCurrency();
  const {
    t,
    translateCategory,
    translateFulfillmentType,
    translatePaymentMethod,
    translateProductTitle,
    translateProductDescription,
    translateFarmName,
    translateRegion,
    translateHighlightBadge,
    translateGrade,
    translatePackaging,
  } = useLanguage();

  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [isOrganic, setIsOrganic] = useState(false);

  // Advanced discovery & filtering state
  const [viewMode, setViewMode] = useState<"products" | "farmers">("products");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [minRating, setMinRating] = useState("");
  const [maxDeliveryHours, setMaxDeliveryHours] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [highlightedOnly, setHighlightedOnly] = useState(false);
  const [filterFulfillment, setFilterFulfillment] = useState<"" | FulfillmentType>("");
  const [sortBy, setSortBy] = useState("recommended");
  const [selectedFarmer, setSelectedFarmer] = useState<{ id: string; name: string } | null>(null);
  const [highlightedFarmers, setHighlightedFarmers] = useState<HighlightedFarmer[]>([]);
  const [farmers, setFarmers] = useState<FarmerDirectoryItem[]>([]);
  const [farmersLoading, setFarmersLoading] = useState(false);
  const [reviewsModalFarmer, setReviewsModalFarmer] = useState<{ id: string; name: string } | null>(
    null
  );

  const [qtyInputs, setQtyInputs] = useState<Record<string, number>>({});
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [scheduledDeliveryDate, setScheduledDeliveryDate] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("PlatformCourier");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CashOnDelivery");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  async function handleCheckout() {
    if (!user) {
      router.push("/login");
      return;
    }
    setCheckingOut(true);
    setCheckoutError(null);
    try {
      await ordersApi.checkout({
        items: items.map((i) => ({ productId: i.product.id, weightKg: i.quantityKg })),
        deliveryAddress: deliveryAddress.trim() || undefined,
        scheduledDeliveryDate: scheduledDeliveryDate || undefined,
        fulfillmentType,
        paymentMethod,
      });
      clearCart();
      router.push("/orders");
    } catch (err) {
      setCheckoutError(err instanceof ApiError ? err.message : t.catalog.checkoutError);
    } finally {
      setCheckingOut(false);
    }
  }

  useEffect(() => {
    let active = true;
    farmersApi
      .listHighlighted(6)
      .then((res) => {
        if (active) setHighlightedFarmers(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (viewMode !== "products") return;
    let active = true;
    const apiRegion = translateRegionQueryToApi(region);
    const apiSearch = translateSearchQueryToApi(search);

    productsApi
      .listCatalog({
        category: category || undefined,
        region: apiRegion || undefined,
        search: apiSearch || undefined,
        farmerId: selectedFarmer?.id || undefined,
        isOrganic: isOrganic || undefined,
        minRating: minRating ? Number(minRating) : undefined,
        maxDeliveryHours: maxDeliveryHours ? Number(maxDeliveryHours) : undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        inStockOnly: inStockOnly || undefined,
        highlightedOnly: highlightedOnly || undefined,
        fulfillmentType: filterFulfillment || undefined,
        sortBy: sortBy || undefined,
        page,
        pageSize: 12,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotalPages(Math.max(1, res.totalPages));
        setTotalCount(res.totalCount);
        setError(null);
        setQtyInputs((prev) => {
          const next = { ...prev };
          for (const p of res.items) {
            if (next[p.id] === undefined) {
              next[p.id] = p.minOrderKg;
            }
          }
          return next;
        });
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
  }, [
    viewMode,
    category,
    region,
    search,
    selectedFarmer,
    isOrganic,
    minRating,
    maxDeliveryHours,
    minPrice,
    maxPrice,
    inStockOnly,
    highlightedOnly,
    filterFulfillment,
    sortBy,
    page,
  ]);

  useEffect(() => {
    if (viewMode !== "farmers") return;
    let active = true;
    const apiRegion = translateRegionQueryToApi(region);
    const apiSearch = translateSearchQueryToApi(search);

    farmersApi
      .list({
        category: category || undefined,
        region: apiRegion || undefined,
        search: apiSearch || undefined,
        isOrganic: isOrganic || undefined,
        minRating: minRating ? Number(minRating) : undefined,
        maxDeliveryHours: maxDeliveryHours ? Number(maxDeliveryHours) : undefined,
        highlightedOnly: highlightedOnly || undefined,
        fulfillmentType: filterFulfillment || undefined,
        sortBy: sortBy === "price_asc" || sortBy === "price_desc" ? "recommended" : sortBy,
        page,
        pageSize: 12,
      })
      .then((res) => {
        if (!active) return;
        setFarmers(res.items);
        setTotalPages(Math.max(1, res.totalPages));
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
      })
      .finally(() => {
        if (active) setFarmersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    viewMode,
    category,
    region,
    search,
    isOrganic,
    minRating,
    maxDeliveryHours,
    highlightedOnly,
    filterFulfillment,
    sortBy,
    page,
  ]);

  const activeFilterCount =
    (minRating ? 1 : 0) +
    (maxDeliveryHours ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (highlightedOnly ? 1 : 0) +
    (filterFulfillment ? 1 : 0);

  function resetAdvancedFilters() {
    setMinRating("");
    setMaxDeliveryHours("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setHighlightedOnly(false);
    setFilterFulfillment("");
    setSortBy("recommended");
    setCategory("");
    setSelectedFarmer(null);
    setPage(1);
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Catalog & Filters */}
      <section className="space-y-6 lg:col-span-8">
        <div className="rounded-2xl border border-[#DCE6DF] bg-[#1B4332] p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#95D5B2]">
                {t.catalog.heroEyebrow}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {t.catalog.heroTitle}
              </h1>
              <p className="mt-1.5 text-sm text-[#D8F3DC]">
                {t.catalog.heroSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/requests"
                className="rounded-xl border border-[#74C69D]/60 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                {t.requests.catalogCtaBtn}
              </Link>
              {!user && (
                <Link
                  href="/login"
                  className="rounded-xl bg-[#52B788] px-4 py-2.5 text-sm font-semibold text-[#081C15] hover:bg-[#74C69D]"
                >
                  {t.catalog.heroSignIn}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="rounded-2xl border border-[#E2E8E4] bg-white p-4 shadow-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder={t.catalog.searchPlaceholder}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none sm:col-span-2"
            />
            <input
              type="text"
              placeholder={t.catalog.regionPlaceholder}
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={isOrganic}
                onChange={(e) => {
                  setIsOrganic(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-[#1B4332]"
              />
              <span>{t.catalog.organicOnly}</span>
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {CATALOG_CATEGORIES.map((cat) => (
                <button
                  key={cat || "all"}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    category === cat
                      ? "bg-[#1B4332] text-white"
                      : "bg-[#F1F5F2] text-[#1F2933] hover:bg-[#D8F3DC]"
                  }`}
                >
                  {translateCategory(cat)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#D4DFD7] bg-[#F7FAF8] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("products");
                    setPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                    viewMode === "products"
                      ? "bg-[#1B4332] text-white"
                      : "text-[#1F2933] hover:text-[#1B4332]"
                  }`}
                >
                  {t.discovery.productsTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFarmersLoading(true);
                    setViewMode("farmers");
                    setSelectedFarmer(null);
                    setPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                    viewMode === "farmers"
                      ? "bg-[#1B4332] text-white"
                      : "text-[#1F2933] hover:text-[#1B4332]"
                  }`}
                >
                  {t.discovery.farmersTab}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showAdvancedFilters || activeFilterCount > 0
                    ? "border-[#1B4332] bg-[#E9F5EE] text-[#1B4332]"
                    : "border-[#D4DFD7] bg-white text-[#1F2933] hover:bg-[#F7FAF8]"
                }`}
              >
                {t.discovery.filtersToggle}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="mt-3 space-y-3 border-t border-[#EEF2EF] pt-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label>
                  <span className="font-semibold text-stone-600">{t.discovery.minRatingLabel}</span>
                  <select
                    value={minRating}
                    onChange={(e) => {
                      setMinRating(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                  >
                    <option value="">{t.discovery.anyRating}</option>
                    <option value="4.5">★ 4.5+</option>
                    <option value="4">★ 4.0+</option>
                    <option value="3.5">★ 3.5+</option>
                  </select>
                </label>

                <label>
                  <span className="font-semibold text-stone-600">{t.discovery.maxDeliveryLabel}</span>
                  <select
                    value={maxDeliveryHours}
                    onChange={(e) => {
                      setMaxDeliveryHours(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                  >
                    <option value="">{t.discovery.anyDelivery}</option>
                    <option value="12">{t.discovery.upTo12h}</option>
                    <option value="24">{t.discovery.upTo24h}</option>
                    <option value="48">{t.discovery.upTo48h}</option>
                  </select>
                </label>

                <label>
                  <span className="font-semibold text-stone-600">{t.catalog.fulfillmentLabel}</span>
                  <select
                    value={filterFulfillment}
                    onChange={(e) => {
                      setFilterFulfillment(e.target.value as "" | FulfillmentType);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                  >
                    <option value="">{t.discovery.fulfillmentAny}</option>
                    <option value="PlatformCourier">{translateFulfillmentType("PlatformCourier")}</option>
                    <option value="FarmerDelivery">{translateFulfillmentType("FarmerDelivery")}</option>
                    <option value="BuyerPickup">{translateFulfillmentType("BuyerPickup")}</option>
                  </select>
                </label>

                <label>
                  <span className="font-semibold text-stone-600">{t.discovery.sortLabel}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-2.5 py-1.5"
                  >
                    <option value="recommended">{t.discovery.sortRecommended}</option>
                    <option value="rating_desc">{t.discovery.sortRating}</option>
                    <option value="delivery_asc">{t.discovery.sortDelivery}</option>
                    {viewMode === "products" && (
                      <>
                        <option value="price_asc">{t.discovery.sortPriceAsc}</option>
                        <option value="price_desc">{t.discovery.sortPriceDesc}</option>
                        <option value="newest">{t.discovery.sortNewest}</option>
                      </>
                    )}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {viewMode === "products" && (
                  <>
                    <input
                      type="number"
                      min="0"
                      step="0.05"
                      placeholder={t.discovery.minPriceLabel}
                      value={minPrice}
                      onChange={(e) => {
                        setMinPrice(e.target.value);
                        setPage(1);
                      }}
                      className="w-28 rounded-xl border border-[#D4DFD7] px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.05"
                      placeholder={t.discovery.maxPriceLabel}
                      value={maxPrice}
                      onChange={(e) => {
                        setMaxPrice(e.target.value);
                        setPage(1);
                      }}
                      className="w-28 rounded-xl border border-[#D4DFD7] px-2.5 py-1.5"
                    />
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(e) => {
                          setInStockOnly(e.target.checked);
                          setPage(1);
                        }}
                        className="h-3.5 w-3.5 accent-[#1B4332]"
                      />
                      <span>{t.discovery.inStockOnly}</span>
                    </label>
                  </>
                )}

                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={highlightedOnly}
                    onChange={(e) => {
                      setHighlightedOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="h-3.5 w-3.5 accent-[#1B4332]"
                  />
                  <span>{t.discovery.highlightedOnly}</span>
                </label>

                {(activeFilterCount > 0 || selectedFarmer) && (
                  <button
                    type="button"
                    onClick={resetAdvancedFilters}
                    className="ml-auto font-semibold text-[#1B4332] hover:underline"
                  >
                    {t.discovery.resetFilters}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Highlighted Farmers Strip (non-intrusive, only when highlighted farms exist) */}
        {highlightedFarmers.length > 0 && !selectedFarmer && viewMode === "products" && (
          <div className="rounded-2xl border border-[#DCE6DF] bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#1B4332]">
                ★ {t.discovery.highlightedTitle}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {highlightedFarmers.slice(0, 4).map(({ farmer, topProducts }) => {
                const displayName = translateFarmName(farmer.businessName) || farmer.fullName;
                return (
                  <div
                    key={farmer.id}
                    className="rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-[#1F2933]">{displayName}</span>
                          {farmer.isHighlighted && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              {farmer.highlightBadge
                                ? translateHighlightBadge(farmer.highlightBadge)
                                : t.discovery.highlightedBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {translateRegion(farmer.region)}
                          {farmer.approxDeliveryHoursMin && farmer.approxDeliveryHoursMax
                            ? ` • ${t.discovery.approxDeliveryPrefix}${farmer.approxDeliveryHoursMin}–${farmer.approxDeliveryHoursMax}${t.discovery.hoursUnit}`
                            : ""}
                        </p>
                      </div>
                      {farmer.reviewCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setReviewsModalFarmer({
                              id: farmer.id,
                              name: farmer.businessName || farmer.fullName,
                            })
                          }
                          className="shrink-0 rounded-lg bg-white px-2 py-0.5 font-semibold text-amber-700 shadow-2xs hover:bg-amber-50"
                        >
                          ★ {farmer.averageRating.toFixed(1)} ({farmer.reviewCount})
                        </button>
                      )}
                    </div>

                    {topProducts.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {topProducts.slice(0, 3).map((tp) => (
                          <button
                            key={tp.id}
                            type="button"
                            onClick={() => {
                              setSelectedFarmer({
                                id: farmer.id,
                                name: farmer.businessName || farmer.fullName,
                              });
                              setPage(1);
                            }}
                            className="rounded-md border border-[#D4DFD7] bg-white px-2 py-0.5 text-[11px] text-[#1B4332] hover:bg-[#E9F5EE]"
                          >
                            {translateProductTitle(tp.title)} • {formatPrice(tp.basePricePerKg)}/{t.common.kg}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {selectedFarmer && (
          <div className="flex items-center justify-between rounded-xl border border-[#B7E4C7] bg-[#E9F5EE] px-4 py-2.5 text-xs text-[#1B4332]">
            <span>
              {t.discovery.filteringByFarmer}{" "}
              <strong>{translateFarmName(selectedFarmer.name) || selectedFarmer.name}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedFarmer(null);
                setPage(1);
              }}
              className="font-semibold underline"
            >
              {t.discovery.clearFarmerFilter}
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error === "__LOAD_ERROR__" ? t.catalog.loadError : error}
          </div>
        )}

        {viewMode === "farmers" ? (
          farmersLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 animate-pulse rounded-2xl border border-[#E2E8E4] bg-white p-5"
                />
              ))}
            </div>
          ) : farmers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-10 text-center text-sm text-stone-500">
              {t.discovery.noFarmers}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {farmers.map((farmer) => {
                const displayName = translateFarmName(farmer.businessName) || farmer.fullName;
                return (
                  <article
                    key={farmer.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {farmer.isHighlighted && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                ★{" "}
                                {farmer.highlightBadge
                                  ? translateHighlightBadge(farmer.highlightBadge)
                                  : t.discovery.highlightedBadge}
                              </span>
                            )}
                            {farmer.isTopRated && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                {t.discovery.topRatedBadge}
                              </span>
                            )}
                          </div>
                          <h2 className="mt-1.5 text-lg font-bold text-[#1F2933]">{displayName}</h2>
                          <p className="text-xs text-stone-500">
                            {translateRegion(farmer.region)} • {farmer.activeProductCount}{" "}
                            {t.discovery.activeListingsSuffix}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold text-amber-600">
                            ★ {farmer.reviewCount > 0 ? farmer.averageRating.toFixed(1) : "—"}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {farmer.reviewCount} {t.ratings.reviewsCountSuffix}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-stone-600">
                        {farmer.approxDeliveryHoursMin && farmer.approxDeliveryHoursMax && (
                          <span className="rounded-md bg-stone-100 px-2 py-1">
                            {t.discovery.maxDeliveryLabel}: {t.discovery.approxDeliveryPrefix}
                            {farmer.approxDeliveryHoursMin}–{farmer.approxDeliveryHoursMax}
                            {t.discovery.hoursUnit}
                          </span>
                        )}
                        {farmer.categories.slice(0, 4).map((cat) => (
                          <span
                            key={cat}
                            className="rounded-md bg-[#E9F5EE] px-2 py-1 text-[#1B4332]"
                          >
                            {translateCategory(cat)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F0F3F1] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setReviewsModalFarmer({
                            id: farmer.id,
                            name: farmer.businessName || farmer.fullName,
                          })
                        }
                        className="rounded-xl border border-[#D4DFD7] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#E9F5EE]"
                      >
                        {t.discovery.viewReviews}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFarmer({
                            id: farmer.id,
                            name: farmer.businessName || farmer.fullName,
                          });
                          setViewMode("products");
                          setPage(1);
                        }}
                        className="rounded-xl bg-[#1B4332] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                      >
                        {t.discovery.viewProducts}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-2xl border border-[#E2E8E4] bg-white p-5"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C7D3CC] bg-white p-10 text-center">
            <p className="text-base font-semibold text-[#1F2933]">
              {t.catalog.emptyTitle}
            </p>
            <p className="mt-1 text-sm text-stone-500">
              {t.catalog.emptySubtitlePrefix}
              <Link href="/farmer" className="font-semibold text-[#1B4332] underline">
                {t.catalog.emptySubtitleLink}
              </Link>
              {t.catalog.emptySubtitleSuffix}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {products.map((product) => {
              const selectedQty = qtyInputs[product.id] ?? product.minOrderKg;
              const unitPrice = computeEffectiveUnitPrice(
                product.basePricePerKg,
                product.priceTiers,
                selectedQty
              );
              const outOfStock = product.availableStockKg < product.minOrderKg;

              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div>
                    {product.imageUrls && product.imageUrls.length > 0 && (
                      <div className="mb-3 overflow-hidden rounded-xl border border-[#E2E8E4] bg-[#F7FAF8]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.imageUrls[0]}
                          alt={product.title}
                          className="h-36 w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block rounded-full bg-[#E9F5EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                          {translateCategory(product.category)}
                        </span>
                        {product.metadata.isOrganic && (
                          <span className="ml-1.5 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            {t.catalog.organicBadge}
                          </span>
                        )}
                        {(product.isHighlighted || product.farmer?.isHighlighted) && (
                          <span className="ml-1.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            ★{" "}
                            {product.farmer?.highlightBadge
                              ? translateHighlightBadge(product.farmer.highlightBadge)
                              : t.discovery.highlightedBadge}
                          </span>
                        )}
                        <h2 className="mt-2 text-lg font-bold text-[#1F2933]">
                          {translateProductTitle(product.title)}
                        </h2>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                          <span>
                            {translateFarmName(product.farmer?.businessName) ||
                              product.farmer?.fullName ||
                              t.catalog.localFarm}
                            {product.farmer?.region
                              ? ` • ${translateRegion(product.farmer.region)}`
                              : ""}
                          </span>
                          {product.farmer && (product.farmer.reviewCount ?? 0) > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setReviewsModalFarmer({
                                  id: product.farmer!.id,
                                  name:
                                    product.farmer!.businessName ||
                                    product.farmer!.fullName ||
                                    t.catalog.localFarm,
                                })
                              }
                              className="font-semibold text-amber-600 hover:underline"
                            >
                              ★ {(product.farmer.averageRating ?? 0).toFixed(1)} (
                              {product.farmer.reviewCount})
                            </button>
                          )}
                          {product.farmer?.approxDeliveryHoursMin &&
                            product.farmer?.approxDeliveryHoursMax && (
                              <span className="text-[11px] text-stone-400">
                                • {t.discovery.approxDeliveryPrefix}
                                {product.farmer.approxDeliveryHoursMin}–
                                {product.farmer.approxDeliveryHoursMax}
                                {t.discovery.hoursUnit}
                              </span>
                            )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="whitespace-nowrap text-xl font-bold text-[#1B4332]">
                          {formatPrice(unitPrice)}
                          <span className="text-xs font-normal text-stone-500">
                            /{t.common.kg}
                          </span>
                        </p>
                        {unitPrice < product.basePricePerKg ? (
                          <p className="whitespace-nowrap text-[11px] font-medium text-emerald-700">
                            {t.catalog.tierAppliedPrefix}
                            {formatPrice(product.basePricePerKg)}
                            {t.catalog.tierAppliedSuffix}
                          </p>
                        ) : (
                          <p className="whitespace-nowrap text-[11px] text-stone-400">
                            {t.catalog.farmGateRate}
                          </p>
                        )}
                      </div>
                    </div>

                    {product.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-stone-600">
                        {translateProductDescription(product.title, product.description)}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-stone-600">
                      <span className="rounded-md bg-stone-100 px-2 py-1">
                        {t.catalog.stockLabel}{" "}
                        <strong>
                          {product.availableStockKg} {t.common.kg}
                        </strong>
                      </span>
                      {product.stockStatus === "LowStock" && (
                        <span className="rounded-md bg-amber-100 px-2 py-1 font-semibold text-amber-800">
                          {t.stock.lowStockBadge}
                        </span>
                      )}
                      <span className="rounded-md bg-stone-100 px-2 py-1">
                        {t.catalog.minOrderLabel}{" "}
                        <strong>
                          {product.minOrderKg} {t.common.kg}
                        </strong>
                      </span>
                      {product.metadata.grade && (
                        <span className="rounded-md bg-stone-100 px-2 py-1">
                          {t.catalog.gradeLabel} {translateGrade(product.metadata.grade)}
                        </span>
                      )}
                      {product.metadata.packaging && (
                        <span className="rounded-md bg-stone-100 px-2 py-1">
                          {translatePackaging(product.metadata.packaging)}
                        </span>
                      )}
                    </div>

                    {product.priceTiers.length > 0 && (
                      <div className="mt-3 rounded-xl bg-[#F7FAF8] p-2.5 text-xs">
                        <p className="font-semibold text-[#1B4332]">
                          {t.catalog.bulkTiersTitle}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {product.priceTiers.map((tier, idx) => (
                            <span
                              key={tier.id ?? idx}
                              className="whitespace-nowrap rounded border border-[#D4DFD7] bg-white px-2 py-0.5"
                            >
                              {tier.minQuantityKg}+ {t.common.kg} →{" "}
                              <strong>
                                {formatPrice(tier.pricePerKg)}/{t.common.kg}
                              </strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-[#F0F3F1] pt-4">
                    <input
                      type="number"
                      min={product.minOrderKg}
                      max={product.availableStockKg}
                      step="1"
                      value={selectedQty}
                      onChange={(e) =>
                        setQtyInputs((prev) => ({
                          ...prev,
                          [product.id]: Number(e.target.value) || product.minOrderKg,
                        }))
                      }
                      disabled={outOfStock}
                      className="w-24 rounded-xl border border-[#D4DFD7] px-3 py-2 text-sm font-medium focus:border-[#1B4332] focus:outline-none"
                    />
                    <span className="text-xs text-stone-500">{t.common.kg}</span>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addItem(product, selectedQty)}
                      className="ml-auto rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:bg-stone-300"
                    >
                      {outOfStock ? t.catalog.outOfStock : t.catalog.addToCart}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E4] bg-white px-4 py-3 text-xs">
            <span className="text-stone-600">
              {t.catalog.pageLabel} <strong>{page}</strong> {t.catalog.ofLabel}{" "}
              <strong>{totalPages}</strong> ({totalCount} {t.catalog.listingsSuffix})
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#D4DFD7] px-3 py-1.5 font-semibold text-[#1B4332] disabled:opacity-40"
              >
                {t.catalog.previous}
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#D4DFD7] px-3 py-1.5 font-semibold text-[#1B4332] disabled:opacity-40"
              >
                {t.catalog.next}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Right: Multi-Farmer Milk-Run Cart Preview */}
      <aside id="cart" className="lg:col-span-4">
        <div className="sticky top-20 rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2 border-b border-[#F0F3F1] pb-3.5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#1B4332]">{t.catalog.cartTitle}</h2>
                {items.length > 0 && (
                  <span className="whitespace-nowrap rounded-full bg-[#D8F3DC] px-2.5 py-0.5 text-xs font-bold text-[#1B4332]">
                    {items.length}{" "}
                    {items.length === 1 ? t.catalog.itemSingular : t.catalog.itemPlural} •{" "}
                    {totalKg} {t.common.kg}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-stone-500">
                {farmerGroups.length === 0
                  ? t.catalog.cartEmptyHint
                  : `${farmerGroups.length} ${
                      farmerGroups.length > 1
                        ? t.catalog.cartFarmPlural
                        : t.catalog.cartFarmSingle
                    }`}
              </p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
              >
                {t.catalog.clearAll}
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-500">
              {t.catalog.cartEmptyBody}
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {farmerGroups.map((group) => (
                <div
                  key={group.farmerId}
                  className="rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#E8EFEA] pb-2 text-xs font-semibold text-[#1B4332]">
                    <span className="truncate">
                      {translateFarmName(group.farmerName) || group.farmerName}
                      {group.region ? ` • ${translateRegion(group.region)}` : ""}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-bold">
                      {formatPrice(group.subtotal)}
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {group.items.map((item) => (
                      <div
                        key={item.product.id}
                        className="rounded-xl border border-[#E8EFEA] bg-white p-2.5 text-xs shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[#1F2933]">
                            {translateProductTitle(item.product.title)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.product.id)}
                            className="shrink-0 rounded px-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                            title={t.catalog.removeItemTitle}
                          >
                            ✕
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="whitespace-nowrap text-stone-500">
                            {formatPrice(item.unitPrice)}/{t.common.kg}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={item.product.minOrderKg}
                              max={item.product.availableStockKg}
                              value={item.quantityKg}
                              onChange={(e) =>
                                updateQuantity(
                                  item.product.id,
                                  Number(e.target.value) || item.product.minOrderKg
                                )
                              }
                              className="w-16 rounded-lg border border-[#D4DFD7] px-2 py-1 text-right font-semibold text-[#1F2933] focus:border-[#1B4332] focus:outline-none"
                            />
                            <span className="text-stone-500">{t.common.kg}</span>
                          </div>

                          <span className="whitespace-nowrap font-bold text-[#1B4332]">
                            {formatPrice(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div className="space-y-3 border-t border-[#E2E8E4] pt-4 text-sm">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>{t.catalog.totalWeight}</span>
                  <span className="whitespace-nowrap font-semibold text-[#1F2933]">
                    {totalKg} {t.common.kg}
                  </span>
                </div>
                <div className="flex items-center justify-between text-base font-bold text-[#1B4332]">
                  <span>{t.catalog.estimatedSubtotal}</span>
                  <span className="whitespace-nowrap">{formatPrice(subtotal)}</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    {t.catalog.deliveryAddressLabel}
                  </label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={t.catalog.deliveryAddressPlaceholder}
                    className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      {t.catalog.fulfillmentLabel}
                    </label>
                    <select
                      value={fulfillmentType}
                      onChange={(e) => setFulfillmentType(e.target.value as FulfillmentType)}
                      className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="PlatformCourier">
                        {translateFulfillmentType("PlatformCourier")}
                      </option>
                      <option value="FarmerDelivery">
                        {translateFulfillmentType("FarmerDelivery")}
                      </option>
                      <option value="BuyerPickup">
                        {translateFulfillmentType("BuyerPickup")}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      {t.catalog.deliveryDateLabel}
                    </label>
                    <input
                      type="date"
                      value={scheduledDeliveryDate}
                      onChange={(e) => setScheduledDeliveryDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#D4DFD7] px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    {t.catalog.paymentMethodLabel}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="mt-1 w-full rounded-xl border border-[#D4DFD7] bg-white px-3 py-2 text-xs"
                  >
                    <option value="CashOnDelivery">
                      {translatePaymentMethod("CashOnDelivery")}
                    </option>
                    <option value="BankTransfer">
                      {translatePaymentMethod("BankTransfer")}
                    </option>
                    <option value="WeeklyInvoice">
                      {translatePaymentMethod("WeeklyInvoice")}
                    </option>
                  </select>
                </div>

                {checkoutError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                    {checkoutError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={checkingOut}
                  onClick={() => void handleCheckout()}
                  className="w-full rounded-xl bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] disabled:opacity-60"
                >
                  {checkingOut
                    ? t.catalog.placingOrder
                    : user
                      ? t.catalog.placeOrder
                      : t.catalog.signInToCheckout}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {reviewsModalFarmer && (
        <FarmerReviewsModal
          farmerId={reviewsModalFarmer.id}
          farmerName={reviewsModalFarmer.name}
          onClose={() => setReviewsModalFarmer(null)}
        />
      )}
    </div>
  );
}
