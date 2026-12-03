import { Category, Product } from '../types';
import { AdminOrder } from './storeTypes';
import { MlCategoryForecast, MlForecastResponse, MlProductPrediction } from './mlTypes';

const HALF_LIFE_DAYS = 14;
const WEEKS_WINDOW = 8;
const RIDGE_ALPHA = 1.5;

function normName(v: unknown): string {
  return typeof v === 'string' ? v.trim().toLowerCase().replace(/\s+/g, ' ') : '';
}

function scalePositive(values: number[]): number[] {
  const hi = values.length ? Math.max(...values) : 0;
  if (hi <= 1e-9) return values.map(() => 0);
  return values.map((v) => Math.max(0, v) / hi);
}

function ridgeLinearForecast(weekly: number[], weeksAhead: number): [number, number, number] {
  const n = weekly.length;
  if (n === 0) return [0, 0, 0];
  const weights = weekly.map((_, i) => 0.65 + 0.35 * (i / Math.max(1, n - 1)));
  const sumW = weights.reduce((a, b) => a + b, 0);
  const meanT = weights.reduce((a, w, i) => a + w * i, 0) / sumW;
  const meanY = weights.reduce((a, w, i) => a + w * weekly[i], 0) / sumW;

  let num = 0;
  let den = RIDGE_ALPHA;
  for (let i = 0; i < n; i++) {
    num += weights[i] * (i - meanT) * (weekly[i] - meanY);
    den += weights[i] * (i - meanT) ** 2;
  }
  const slope = den > 0 ? num / den : 0;
  const intercept = meanY - slope * meanT;

  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    ssTot += weights[i] * (weekly[i] - meanY) ** 2;
    ssRes += weights[i] * (weekly[i] - (intercept + slope * i)) ** 2;
  }
  const r2 = ssTot > 1e-6 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 0.35;
  const nextRate = Math.max(0, intercept + slope * n);
  const recentRate = n >= 2 ? weekly[n - 1] * 0.65 + weekly[n - 2] * 0.35 : weekly[n - 1];
  const blended = Math.max(0, 0.6 * nextRate + 0.4 * recentRate);
  return [Math.max(0, blended * weeksAhead), slope, r2];
}

/**
 * Node parity fallback mirroring `scripts/ml/predict_top_selling.py` when running
 * inside a cloud container without a Python runtime.
 */
export function runTsForecastFallback(
  products: Product[],
  orders: AdminOrder[],
  categories: Category[],
  horizonDays: number
): MlForecastResponse {
  const now = new Date();
  const weeksAhead = horizonDays / 7;

  const catNameByKey = new Map<string, string>();
  categories.forEach((c) => {
    if (c.id) catNameByKey.set(c.id, c.name);
    if (c.slug) catNameByKey.set(c.slug, c.name);
  });

  const productById = new Map<string, Product>();
  const productByName = new Map<string, Product>();
  products.forEach((p) => {
    if (!p.id) return;
    productById.set(p.id, p);
    const nn = normName(p.name);
    if (nn) productByName.set(nn, p);
  });

  const weeklyMap = new Map<string, number[]>();
  productById.forEach((_, pid) => weeklyMap.set(pid, Array(WEEKS_WINDOW).fill(0)));
  const ewmaMap = new Map<string, number>();
  const totUnitsMap = new Map<string, number>();
  const totRevMap = new Map<string, number>();
  const recent14Map = new Map<string, number>();
  const prev14Map = new Map<string, number>();
  const orders30Map = new Map<string, Set<string>>();
  const ordersAllMap = new Map<string, Set<string>>();

  let validOrdersCount = 0;
  for (const order of orders) {
    const st = String(order.status || '').trim().toLowerCase();
    const ps = String(order.paymentStatus || '').trim().toLowerCase();
    if (st === 'cancelled' || ps === 'failed') continue;

    validOrdersCount += 1;
    const orderTime = Date.parse(order.createdAt || '');
    const daysAgo = Number.isFinite(orderTime) ? Math.max(0, (now.getTime() - orderTime) / 86400000) : 0;
    const decay = Math.exp((-Math.LN2 * daysAgo) / HALF_LIFE_DAYS);
    const weekAgo = Math.floor(daysAgo / 7);
    const bucket = weekAgo < WEEKS_WINDOW ? WEEKS_WINDOW - 1 - weekAgo : -1;
    const oid = order.id || `ord-${validOrdersCount}`;

    for (const item of order.items || []) {
      const qty = Math.max(0, Number(item.quantity || 1) || 0);
      if (qty <= 0) continue;
      const matched =
        (item.productId ? productById.get(item.productId) : undefined) ||
        productByName.get(normName(item.productName));
      if (!matched) continue;

      const pid = matched.id;
      const unitPrice = Number(item.price ?? matched.price ?? matched.priceFrom ?? 0) || 0;
      const lineRev = unitPrice * qty;

      totUnitsMap.set(pid, (totUnitsMap.get(pid) || 0) + qty);
      totRevMap.set(pid, (totRevMap.get(pid) || 0) + Math.max(0, lineRev));
      ewmaMap.set(pid, (ewmaMap.get(pid) || 0) + qty * decay);
      if (!ordersAllMap.has(pid)) ordersAllMap.set(pid, new Set());
      ordersAllMap.get(pid)!.add(oid);

      if (bucket >= 0) {
        const arr = weeklyMap.get(pid)!;
        arr[bucket] += qty;
      }
      if (daysAgo <= 14) recent14Map.set(pid, (recent14Map.get(pid) || 0) + qty);
      else if (daysAgo <= 28) prev14Map.set(pid, (prev14Map.get(pid) || 0) + qty);
      if (daysAgo <= 30) {
        if (!orders30Map.has(pid)) orders30Map.set(pid, new Set());
        orders30Map.get(pid)!.add(oid);
      }
    }
  }

  interface RawRow {
    pred: MlProductPrediction;
    ewma: number;
    ordersAll: number;
    momentumRaw: number;
    prior: number;
    totalRevenue: number;
    r2: number;
    stockFactor: number;
    ridgeUnits: number;
  }

  const rows: RawRow[] = [];
  productById.forEach((p, pid) => {
    const weekly = weeklyMap.get(pid) || Array(WEEKS_WINDOW).fill(0);
    const [ridgeUnits, slope, r2] = ridgeLinearForecast(weekly, weeksAhead);
    const ewma = ewmaMap.get(pid) || 0;
    const recent14 = recent14Map.get(pid) || 0;
    const prev14 = prev14Map.get(pid) || 0;
    const orders30 = orders30Map.get(pid)?.size || 0;
    const ordersAll = ordersAllMap.get(pid)?.size || 0;
    const totUnits = totUnitsMap.get(pid) || 0;
    const totRev = totRevMap.get(pid) || 0;
    const growthPct = prev14 > 0 ? ((recent14 - prev14) / prev14) * 100 : recent14 > 0 ? 100 : 0;
    const momentumRaw = Math.max(0, (recent14 + 0.5) / (prev14 + 0.5) + Math.max(0, slope));

    let prior = 0;
    const badgeText = String(p.badge || '').trim().toLowerCase();
    if (badgeText.includes('bestseller') || badgeText.includes('popular') || badgeText.includes('best')) {
      prior += 0.35;
    }
    if (p.featured) prior += 0.28;
    if (p.isNew) prior += 0.15;
    if ((p.rating || 0) > 0) prior += Math.min(0.25, ((p.rating || 0) / 5) * 0.25);
    if ((p.reviewCount || 0) > 0) prior += Math.min(0.25, Math.log1p(p.reviewCount || 0) / 10);

    const stock =
      p.inStock === false
        ? 0
        : typeof p.stockQuantity === 'number'
        ? Math.round(p.stockQuantity)
        : null;
    const stockFactor = stock === 0 ? 0.35 : stock !== null && stock <= 3 ? 0.85 : 1.0;
    const price = Number(p.price ?? p.priceFrom ?? 0) || 0;
    const avgRev = totUnits > 0 ? totRev / totUnits : price;
    let predUnits = Math.max(ridgeUnits, ewma * weeksAhead * 0.55);
    if (validOrdersCount === 0 || (predUnits === 0 && prior > 0)) {
      predUnits = Math.max(predUnits, Math.round(prior * 2.5 * weeksAhead * 10) / 10);
    }

    const dailyRate = Math.max(0.01, predUnits / horizonDays);
    const daysLeft = stock !== null ? stock / dailyRate : null;
    const restockAlert = stock !== null && (stock <= 5 || (daysLeft !== null && daysLeft < horizonDays));
    const catKey = String(p.categoryId || p.realmId || '');

    rows.push({
      ewma,
      ordersAll,
      momentumRaw,
      prior,
      totalRevenue: totRev,
      r2,
      stockFactor,
      ridgeUnits: predUnits,
      pred: {
        productId: pid,
        name: p.name,
        slug: p.slug || pid,
        category:
          catNameByKey.get(catKey) ||
          p.categoryName ||
          p.realmName ||
          p.artCategory ||
          catKey ||
          'Gift Crafts',
        image: p.images?.[0] || null,
        price,
        stock,
        restockAlert,
        mlScore: 0,
        winProbability: 0,
        confidence: 50,
        trend: 'Catalog Signal',
        predictedUnits: Math.max(1, Math.round(predUnits)),
        projectedRevenue: Math.round(predUnits * avgRev),
        totalUnitsSold: Math.round(totUnits),
        recent14dUnits: Math.round(recent14),
        prev14dUnits: Math.round(prev14),
        growthPct: Math.round(growthPct * 10) / 10,
        orders30d: orders30,
        weeklySeries: weekly,
        reasons: [],
      },
    });
  });

  if (rows.length === 0) {
    return {
      engine: 'ts-fallback',
      algorithm: 'Time-Decay Weighted Ridge Regression & Softmax Demand Scoring (TS Fallback)',
      generatedAt: now.toISOString(),
      horizonDays,
      ordersAnalyzed: validOrdersCount,
      productsEvaluated: 0,
      topPick: null,
      predictions: [],
      categoryForecast: [],
    };
  }

  const nRidge = scalePositive(rows.map((r) => r.ridgeUnits));
  const nEwma = scalePositive(rows.map((r) => r.ewma));
  const nFreq = scalePositive(rows.map((r) => r.pred.orders30d * 2 + r.ordersAll));
  const nMom = scalePositive(rows.map((r) => r.momentumRaw));
  const nPrior = scalePositive(rows.map((r) => r.prior));
  const nRev = scalePositive(rows.map((r) => r.totalRevenue));

  const priorW = validOrdersCount < 3 ? 0.45 : validOrdersCount < 10 ? 0.18 : 0.08;
  const salesW = 1 - priorW;

  const logits = rows.map((r, i) => {
    const salesSignal =
      0.34 * nRidge[i] + 0.28 * nEwma[i] + 0.18 * nFreq[i] + 0.12 * nMom[i] + 0.08 * nRev[i];
    const raw = (salesW * salesSignal + priorW * nPrior[i]) * r.stockFactor;
    r.pred.mlScore = Math.round(raw * 1000) / 10;
    return raw * 5.2;
  });

  const maxLogit = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxLogit));
  const expSum = exps.reduce((a, b) => a + b, 0) || 1;

  rows.forEach((r, i) => {
    const p = r.pred;
    p.winProbability = Math.round((exps[i] / expSum) * 1000) / 10;
    const support = Math.min(1, (r.ordersAll / 6) * 0.65 + (validOrdersCount / 20) * 0.35);
    p.confidence = Math.round(Math.min(96, 48 + 46 * (0.7 * support + 0.3 * r.r2)) * 10) / 10;
    p.trend =
      p.growthPct >= 25 && p.recent14dUnits > 0
        ? 'Rising Fast'
        : p.mlScore >= 60 && r.ordersAll > 0
        ? 'Top Contender'
        : p.recent14dUnits > 0 || r.ordersAll > 0
        ? 'Steady Demand'
        : 'Catalog Signal';
    p.predictedUnits = Math.max(p.mlScore > 10 ? 1 : 0, Math.round(r.ridgeUnits));

    const reasons: string[] = [];
    if (p.recent14dUnits > 0) {
      reasons.push(`${p.recent14dUnits} ${p.recent14dUnits === 1 ? 'unit' : 'units'} ordered in last 14 days`);
    }
    if (p.growthPct >= 15 && p.recent14dUnits > 0) {
      reasons.push(`+${Math.round(p.growthPct)}% demand momentum`);
    }
    if (p.orders30d >= 2) reasons.push(`${p.orders30d} separate orders in last 30 days`);
    if (r.prior >= 0.35 && p.recent14dUnits === 0) reasons.push('Featured/bestseller storefront priority');
    if (p.restockAlert) reasons.push('Low stock warning for upcoming demand');
    else if (p.stock !== null && p.stock > 5) reasons.push('Healthy inventory ready to fulfill');
    if (reasons.length === 0) reasons.push('Baseline catalog forecast');
    p.reasons = reasons.slice(0, 3);
  });

  const ranked = [...rows]
    .sort((a, b) => b.pred.mlScore - a.pred.mlScore || b.ewma - a.ewma || b.pred.totalUnitsSold - a.pred.totalUnitsSold)
    .map((r) => r.pred);

  const catMap = new Map<string, MlCategoryForecast>();
  ranked.forEach((r) => {
    const cur = catMap.get(r.category) || {
      category: r.category,
      predictedUnits: 0,
      projectedRevenue: 0,
      topProduct: r.name,
      momentumScore: 0,
    };
    cur.predictedUnits += r.predictedUnits;
    cur.projectedRevenue += r.projectedRevenue;
    cur.momentumScore = Math.round((cur.momentumScore + r.mlScore) * 10) / 10;
    catMap.set(r.category, cur);
  });

  const categoryForecast = [...catMap.values()]
    .sort((a, b) => b.predictedUnits - a.predictedUnits || b.momentumScore - a.momentumScore)
    .slice(0, 5);

  const topList = ranked.slice(0, 8);
  return {
    engine: 'ts-fallback',
    algorithm: 'Time-Decay Weighted Ridge Regression & Softmax Demand Scoring (TS Fallback)',
    generatedAt: now.toISOString(),
    horizonDays,
    ordersAnalyzed: validOrdersCount,
    productsEvaluated: rows.length,
    topPick: topList[0] || null,
    predictions: topList,
    categoryForecast,
  };
}
