"use client";

import { useEffect, useState } from "react";
import { ApiError, ratingsApi } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { FarmerReviewsPage } from "@/lib/types";

interface FarmerReviewsModalProps {
  farmerId: string;
  farmerName: string;
  onClose: () => void;
}

export function FarmerReviewsModal({
  farmerId,
  farmerName,
  onClose,
}: FarmerReviewsModalProps) {
  const { t, dateLocale, translateFarmName, translateReviewComment } = useLanguage();
  const [data, setData] = useState<FarmerReviewsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ratingsApi
      .listByFarmer(farmerId, 1, 20)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : "__LOAD_ERROR__");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmerId]);

  const criteria = data
    ? [
        { label: t.ratings.qualityLabel, score: data.summary.avgQualityRating },
        { label: t.ratings.accuracyLabel, score: data.summary.avgAccuracyRating },
        { label: t.ratings.packagingLabel, score: data.summary.avgPackagingRating },
        { label: t.ratings.deliveryLabel, score: data.summary.avgDeliveryRating },
        { label: t.ratings.communicationLabel, score: data.summary.avgCommunicationRating },
        { label: t.ratings.valueLabel, score: data.summary.avgValueRating },
      ]
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE6DF] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#F0F3F1] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
              {t.ratings.reviewsModalTitle}
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-[#1B4332]">
              {translateFarmName(farmerName) || farmerName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D4DFD7] px-3 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100"
          >
            {t.common.close}
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-stone-500">...</div>
        ) : error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {error === "__LOAD_ERROR__" ? t.ratings.loadReviewsError : error}
          </div>
        ) : data ? (
          <div className="mt-4 space-y-5">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E8E4] bg-[#FAF9F6] p-4 sm:grid-cols-3">
              <div className="flex flex-col items-center justify-center border-b border-[#E2E8E4] pb-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
                <p className="text-3xl font-bold text-[#1B4332]">
                  {data.summary.reviewCount > 0 ? data.summary.averageRating.toFixed(1) : "—"}
                </p>
                <p className="text-xs font-semibold text-amber-600">
                  {"★".repeat(Math.round(data.summary.averageRating))}
                  {"☆".repeat(Math.max(0, 5 - Math.round(data.summary.averageRating)))}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  {data.summary.reviewCount} {t.ratings.reviewsCountSuffix}
                </p>
                {data.summary.isTopRated && (
                  <span className="mt-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    {t.discovery.topRatedBadge}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                {criteria.map((c) => (
                  <div key={c.label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-stone-600">{c.label}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E2E8E4]">
                        <div
                          className="h-full rounded-full bg-[#1B4332]"
                          style={{ width: `${Math.min(100, (c.score / 5) * 100)}%` }}
                        />
                      </div>
                      <span className="w-7 text-right font-semibold text-[#1F2933]">
                        {c.score > 0 ? c.score.toFixed(1) : "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {data.reviews.items.length === 0 ? (
              <p className="py-6 text-center text-sm text-stone-500">
                {t.ratings.noReviewsYet}
              </p>
            ) : (
              <div className="space-y-3">
                {data.reviews.items.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-xl border border-[#E2E8E4] bg-white p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#1F2933]">
                        {translateFarmName(review.restaurantName) || t.ratings.verifiedBuyerFallback}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-amber-600">
                          ★ {review.overallRating.toFixed(1)}
                        </span>
                        <span className="text-stone-400">
                          {new Date(review.createdAt).toLocaleDateString(dateLocale)}
                        </span>
                      </div>
                    </div>

                    {review.comment && (
                      <p className="mt-2 text-sm text-stone-700">
                        {translateReviewComment(review.comment)}
                      </p>
                    )}

                    {review.photoUrls && review.photoUrls.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {review.photoUrls.map((url, idx) => (
                          <a
                            key={`${url}-${idx}`}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="overflow-hidden rounded-lg border border-[#D4DFD7]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Review photo ${idx + 1}`}
                              className="h-14 w-14 object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-stone-500">
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.ratings.qualityLabel}: {review.qualityRating}/5
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.ratings.accuracyLabel}: {review.accuracyRating}/5
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.ratings.packagingLabel}: {review.packagingRating}/5
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.ratings.deliveryLabel}: {review.deliveryRating}/5
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.ratings.communicationLabel}: {review.communicationRating}/5
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5">
                        {t.ratings.valueLabel}: {review.valueRating}/5
                      </span>
                    </div>

                    {review.farmerReply && (
                      <div className="mt-3 rounded-lg border border-[#DCE6DF] bg-[#F7FAF8] p-2.5 text-xs text-stone-700">
                        <strong className="text-[#1B4332]">{t.ratings.farmerReplyLabel}</strong>{" "}
                        {review.farmerReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
