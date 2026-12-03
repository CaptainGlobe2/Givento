'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { MlForecastResponse } from '../../lib/mlTypes';
import { decryptApiResponse } from '../../lib/networkCrypto';

interface AdminMlForecastPanelProps {
  compact?: boolean;
  dataKey?: string;
  onOpenFullForecast?: () => void;
}

const HORIZONS = [
  { days: 7, label: 'Next 7 Days' },
  { days: 14, label: 'Next 14 Days' },
  { days: 30, label: 'Next 30 Days' },
] as const;

export default function AdminMlForecastPanel({
  compact = false,
  dataKey,
  onOpenFullForecast,
}: AdminMlForecastPanelProps) {
  const [horizonDays, setHorizonDays] = useState<number>(14);
  const [refreshNonce, setRefreshNonce] = useState<number>(0);
  const [forecast, setForecast] = useState<MlForecastResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/ml/predict?horizon=${horizonDays}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const body = await decryptApiResponse<{ error?: string }>(
            await res.json().catch(() => ({}))
          );
          throw new Error(body.error || 'Could not run ML prediction');
        }
        return decryptApiResponse<MlForecastResponse>(await res.json());
      })
      .then((data) => {
        if (!active) return;
        setForecast(data);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'ML prediction failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [horizonDays, refreshNonce, dataKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError('');
    setRefreshNonce((n) => n + 1);
  };

  const handleSelectHorizon = (days: number) => {
    if (days === horizonDays) return;
    setLoading(true);
    setError('');
    setHorizonDays(days);
  };

  const topPick = forecast?.topPick || null;
  const engineBadge = forecast
    ? forecast.engine === 'python'
      ? `Python ${forecast.pythonVersion || '3'} · Ridge Regression`
      : 'Ridge Regression Engine'
    : 'Python ML Engine';

  if (compact) {
    return (
      <div className="bg-white border border-[#EFE8E1] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#F6E9EE] border border-[#FADDE3] flex items-center justify-center text-[#7A1C3B]">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-lg text-[#1C1917]">
                  ML Next Top-Selling Prediction
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] text-[10px] font-semibold text-[#7A1C3B]">
                  {engineBadge}
                </span>
              </div>
              <p className="text-xs text-[#78716C]">
                Predicts highest-demand craft for the next {horizonDays} days from order history
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl border border-[#EFE8E1] bg-[#FAF7F2] hover:bg-[#F3ECE2] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Re-run</span>
            </button>
            {onOpenFullForecast && (
              <button
                type="button"
                onClick={onOpenFullForecast}
                className="px-3.5 py-1.5 rounded-xl bg-[#7A1C3B] hover:bg-[#5E132C] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Full ML Report</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading && !forecast ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#78716C]">
            <Loader2 className="w-4 h-4 animate-spin text-[#7A1C3B]" />
            <span>Running Python ML model across catalog &amp; orders...</span>
          </div>
        ) : error ? (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        ) : topPick ? (
          <div className="rounded-2xl bg-[#FAF7F2] border border-[#EFE8E1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {topPick.image ? (
                <img
                  src={topPick.image}
                  alt={topPick.name}
                  className="w-14 h-14 rounded-xl object-cover border border-[#EFE8E1] bg-white shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-white border border-[#EFE8E1] flex items-center justify-center text-[#7A1C3B] shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#7A1C3B] text-white text-[10px] font-bold">
                    #1 Predicted Winner
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-[#EFE8E1] text-[10px] font-semibold text-[#57534E]">
                    {topPick.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                    {topPick.trend}
                  </span>
                </div>
                <p className="font-heading text-base font-semibold text-[#1C1917] truncate">
                  {topPick.name}
                </p>
                <p className="text-[11px] text-[#78716C] truncate">
                  {topPick.reasons.join(' · ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0 text-center sm:text-right">
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3 py-2">
                <span className="text-[10px] text-[#78716C] block">Win Prob.</span>
                <b className="text-sm font-bold text-[#7A1C3B] tabular-nums">
                  {topPick.winProbability}%
                </b>
              </div>
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3 py-2">
                <span className="text-[10px] text-[#78716C] block">Est. Units</span>
                <b className="text-sm font-bold text-[#1C1917] tabular-nums">
                  {topPick.predictedUnits}
                </b>
              </div>
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3 py-2">
                <span className="text-[10px] text-[#78716C] block">Confidence</span>
                <b className="text-sm font-bold text-emerald-700 tabular-nums">
                  {topPick.confidence}%
                </b>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#78716C]">No active products available for prediction.</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EFE8E1]">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F6E9EE] border border-[#FADDE3] flex items-center justify-center text-[#7A1C3B] shrink-0">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-xl text-[#1c1917]">
                Next Top-Selling Product (Python ML)
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] text-[10px] font-bold text-[#7A1C3B]">
                {engineBadge}
              </span>
            </div>
            <p className="text-xs text-[#78716c] mt-0.5">
              Time-decay weighted Ridge Regression scoring across{' '}
              <strong>{forecast?.ordersAnalyzed ?? 0}</strong> active orders and{' '}
              <strong>{forecast?.productsEvaluated ?? 0}</strong> products.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] p-1">
            {HORIZONS.map((h) => (
              <button
                key={h.days}
                type="button"
                onClick={() => handleSelectHorizon(h.days)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  horizonDays === h.days
                    ? 'bg-[#7A1C3B] text-white shadow-2xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-[#1C1917] hover:bg-[#7A1C3B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Run ML Model</span>
          </button>
        </div>
      </div>

      {loading && !forecast ? (
        <div className="py-10 flex items-center justify-center gap-2.5 text-sm text-[#78716C]">
          <Loader2 className="w-5 h-5 animate-spin text-[#7A1C3B]" />
          <span>Running Python ML demand model...</span>
        </div>
      ) : error ? (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      ) : !forecast || !topPick ? (
        <p className="text-xs text-[#78716c]">No product data available to predict.</p>
      ) : (
        <div className="space-y-5">
          {/* #1 Predicted Winner Highlight Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#FAF7F2] via-white to-[#FDF4F6] border border-[#EADDE2] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              {topPick.image ? (
                <img
                  src={topPick.image}
                  alt={topPick.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#EFE8E1] bg-white shrink-0"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-[#EFE8E1] flex items-center justify-center text-[#7A1C3B] shrink-0">
                  <TrendingUp className="w-7 h-7" />
                </div>
              )}

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#7A1C3B] text-white text-[10px] font-bold uppercase tracking-wider">
                    #1 Predicted Next Top Seller
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#EFE8E1] text-[10px] font-semibold text-[#57534E]">
                    {topPick.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                    {topPick.trend}
                  </span>
                  {topPick.restockAlert && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800">
                      <AlertTriangle className="w-3 h-3" />
                      Restock Soon ({topPick.stock ?? 0} left)
                    </span>
                  )}
                </div>

                <h4 className="font-heading text-xl sm:text-2xl text-[#1C1917] leading-snug">
                  {topPick.name}
                </h4>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {topPick.reasons.map((reason) => (
                    <span
                      key={reason}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-[#EFE8E1] text-[11px] text-[#57534E]"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3.5 py-2.5 text-center">
                <span className="text-[10px] text-[#78716C] block">Win Probability</span>
                <b className="text-lg font-bold text-[#7A1C3B] tabular-nums">
                  {topPick.winProbability}%
                </b>
              </div>
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3.5 py-2.5 text-center">
                <span className="text-[10px] text-[#78716C] block">
                  Est. {forecast.horizonDays}d Sales
                </span>
                <b className="text-lg font-bold text-[#1C1917] tabular-nums">
                  {topPick.predictedUnits} units
                </b>
              </div>
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3.5 py-2.5 text-center">
                <span className="text-[10px] text-[#78716C] block">Est. Revenue</span>
                <b className="text-lg font-bold text-emerald-700 tabular-nums">
                  ₹{topPick.projectedRevenue.toLocaleString('en-IN')}
                </b>
              </div>
              <div className="bg-white rounded-xl border border-[#EFE8E1] px-3.5 py-2.5 text-center">
                <span className="text-[10px] text-[#78716C] block">Confidence</span>
                <b className="text-lg font-bold text-[#1C1917] tabular-nums">
                  {topPick.confidence}%
                </b>
              </div>
            </div>
          </div>

          {/* Ranked Leaderboard + Category Demand */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 overflow-x-auto border border-[#EFE8E1] rounded-xl">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFE8E1] bg-[#FAF7F2] text-[#78716C] font-semibold">
                    <th className="py-2.5 px-3">Rank</th>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3 text-right">14d Velocity</th>
                    <th className="py-2.5 px-3 text-right">Forecast</th>
                    <th className="py-2.5 px-3 text-right">Probability</th>
                    <th className="py-2.5 px-3 text-center">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFE8]">
                  {forecast.predictions.map((item, idx) => (
                    <tr key={item.productId} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-2.5 px-3 font-bold text-[#7A1C3B]">#{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#1C1917]">{item.name}</div>
                        <div className="text-[10px] text-[#78716C]">
                          {item.category} · {item.trend}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span className="font-semibold text-[#1C1917]">
                          {item.recent14dUnits} units
                        </span>
                        {item.growthPct !== 0 && (
                          <span
                            className={`block text-[10px] font-semibold ${
                              item.growthPct > 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {item.growthPct > 0 ? '+' : ''}
                            {item.growthPct}%
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span className="font-bold text-[#1C1917]">
                          {item.predictedUnits} units
                        </span>
                        <span className="block text-[10px] text-[#78716C]">
                          ₹{item.projectedRevenue.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-[#EFE8E1] overflow-hidden hidden sm:block">
                            <div
                              className="h-full rounded-full bg-[#7A1C3B]"
                              style={{ width: `${Math.min(100, Math.max(4, item.winProbability))}%` }}
                            />
                          </div>
                          <span className="font-bold text-[#7A1C3B]">{item.winProbability}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {item.stock === null ? (
                          <span className="text-[10px] text-[#78716C]">Custom</span>
                        ) : item.restockAlert ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800 tabular-nums">
                            Low ({item.stock})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800 tabular-nums">
                            {item.stock} in stock
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border border-[#EFE8E1] rounded-xl p-4 bg-[#FAF7F2]/60 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A1C3B]">
                Top Rising Categories
              </h4>
              <div className="space-y-2.5">
                {forecast.categoryForecast.map((cat, idx) => (
                  <div
                    key={cat.category}
                    className="rounded-xl bg-white border border-[#EFE8E1] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1C1917]">
                        #{idx + 1} {cat.category}
                      </span>
                      <span className="text-[11px] font-bold text-[#7A1C3B] tabular-nums">
                        {cat.predictedUnits} units
                      </span>
                    </div>
                    <p className="text-[11px] text-[#78716C] truncate">
                      Lead product: {cat.topProduct}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
