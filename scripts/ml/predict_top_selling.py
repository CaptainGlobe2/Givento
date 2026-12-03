#!/usr/bin/env python3
"""
Givento Studio ML Top-Selling Product Forecaster.

Reads catalog products, categories, and historical orders JSON from stdin,
runs Time-Decay Weighted Ridge Regression + Softmax Demand Scoring using the
Python standard library (zero external pip dependencies required), and prints
ranked next-period top-selling predictions as JSON to stdout.
"""

from __future__ import annotations

import json
import math
import sys
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple


HALF_LIFE_DAYS = 14.0
WEEKS_WINDOW = 8
RIDGE_ALPHA = 1.5


def parse_iso_datetime(raw: Any) -> Optional[datetime]:
    if not isinstance(raw, str) or not raw.strip():
        return None
    text = raw.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(text)
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def normalize_name(name: Any) -> str:
    if not isinstance(name, str):
        return ""
    return " ".join(name.lower().strip().split())


def safe_float(value: Any, default: float = 0.0) -> float:
    try:
        num = float(value)
        return num if math.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(round(float(value)))
    except (TypeError, ValueError):
        return default


def ridge_linear_forecast(weekly_series: List[float], weeks_ahead: float) -> Tuple[float, float, float]:
    """
    Fit y_t = w0 + w1 * t with L2 regularization on slope w1 across t=0..n-1.
    Returns (predicted_next_units, slope_per_week, r_squared).
    """
    n = len(weekly_series)
    if n == 0:
        return 0.0, 0.0, 0.0

    # Emphasize more recent weeks slightly during regression fit.
    weights = [0.65 + 0.35 * (i / max(1, n - 1)) for i in range(n)]
    sum_w = sum(weights)
    mean_t = sum(w * i for i, w in enumerate(weights)) / sum_w
    mean_y = sum(w * y for w, y in zip(weights, weekly_series)) / sum_w

    num = sum(w * (i - mean_t) * (y - mean_y) for i, (w, y) in enumerate(zip(weights, weekly_series)))
    den = sum(w * (i - mean_t) ** 2 for i, w in enumerate(weights)) + RIDGE_ALPHA

    slope = num / den if den > 0 else 0.0
    intercept = mean_y - slope * mean_t

    ss_tot = sum(w * (y - mean_y) ** 2 for w, y in zip(weights, weekly_series))
    ss_res = sum(w * (y - (intercept + slope * i)) ** 2 for i, (w, y) in enumerate(zip(weights, weekly_series)))
    r2 = max(0.0, min(1.0, 1.0 - (ss_res / ss_tot))) if ss_tot > 1e-6 else 0.35

    next_rate_per_week = max(0.0, intercept + slope * n)
    # Also blend last 2 weeks actual rate to prevent negative/runaway extrapolation.
    recent_rate = (
        (weekly_series[-1] * 0.65 + weekly_series[-2] * 0.35)
        if n >= 2
        else weekly_series[-1]
    )
    blended_weekly = max(0.0, 0.60 * next_rate_per_week + 0.40 * recent_rate)
    predicted_units = max(0.0, blended_weekly * weeks_ahead)
    return predicted_units, slope, r2


def scale_positive(values: List[float]) -> List[float]:
    if not values:
        return []
    hi = max(values)
    if hi <= 1e-9:
        return [0.0 for _ in values]
    return [max(0.0, v) / hi for v in values]


def predict_top_selling(payload: Dict[str, Any]) -> Dict[str, Any]:
    products: List[Dict[str, Any]] = payload.get("products") or []
    orders: List[Dict[str, Any]] = payload.get("orders") or []
    categories: List[Dict[str, Any]] = payload.get("categories") or []
    horizon_days = max(1, min(90, safe_int(payload.get("horizonDays"), 14)))
    weeks_ahead = horizon_days / 7.0

    now = parse_iso_datetime(payload.get("referenceTime")) or datetime.now(timezone.utc)

    cat_name_by_key: Dict[str, str] = {}
    for c in categories:
        cid = str(c.get("id") or "")
        slug = str(c.get("slug") or "")
        cname = str(c.get("name") or cid or "Crafts")
        if cid:
            cat_name_by_key[cid] = cname
        if slug:
            cat_name_by_key[slug] = cname

    product_by_id: Dict[str, Dict[str, Any]] = {}
    product_by_name: Dict[str, Dict[str, Any]] = {}
    for p in products:
        pid = str(p.get("id") or "")
        if not pid:
            continue
        product_by_id[pid] = p
        norm = normalize_name(p.get("name"))
        if norm:
            product_by_name[norm] = p

    # Per-product accumulated order telemetry
    weekly_units_map: Dict[str, List[float]] = {
        pid: [0.0] * WEEKS_WINDOW for pid in product_by_id
    }
    ewma_velocity_map: Dict[str, float] = defaultdict(float)
    total_units_map: Dict[str, float] = defaultdict(float)
    total_revenue_map: Dict[str, float] = defaultdict(float)
    recent_14d_map: Dict[str, float] = defaultdict(float)
    prev_14d_map: Dict[str, float] = defaultdict(float)
    distinct_orders_30d: Dict[str, set] = defaultdict(set)
    distinct_orders_all: Dict[str, set] = defaultdict(set)

    valid_orders_count = 0
    for order in orders:
        status = str(order.get("status") or "").strip().lower()
        pay_status = str(order.get("paymentStatus") or "").strip().lower()
        if status == "cancelled" or pay_status == "failed":
            continue

        order_dt = parse_iso_datetime(order.get("createdAt")) or now
        days_ago = max(0.0, (now - order_dt).total_seconds() / 86400.0)
        valid_orders_count += 1
        order_id = str(order.get("id") or f"ord-{valid_orders_count}")

        decay_weight = math.exp(-math.log(2.0) * days_ago / HALF_LIFE_DAYS)
        week_idx_from_now = int(days_ago // 7.0)
        weekly_bucket = (WEEKS_WINDOW - 1) - week_idx_from_now if week_idx_from_now < WEEKS_WINDOW else -1

        for item in order.get("items") or []:
            qty = max(0.0, safe_float(item.get("quantity") or item.get("qty") or 1, 1.0))
            if qty <= 0:
                continue

            item_pid = str(item.get("productId") or "").strip()
            item_name = normalize_name(item.get("productName") or item.get("name") or item.get("title"))
            matched = product_by_id.get(item_pid) or product_by_name.get(item_name)
            if not matched:
                continue

            pid = str(matched["id"])
            unit_price = safe_float(item.get("price"), safe_float(matched.get("price") or matched.get("priceFrom"), 0.0))
            line_rev = safe_float(item.get("lineTotal"), unit_price * qty)

            total_units_map[pid] += qty
            total_revenue_map[pid] += max(0.0, line_rev)
            ewma_velocity_map[pid] += qty * decay_weight
            distinct_orders_all[pid].add(order_id)

            if weekly_bucket >= 0:
                weekly_units_map[pid][weekly_bucket] += qty
            if days_ago <= 14.0:
                recent_14d_map[pid] += qty
            elif days_ago <= 28.0:
                prev_14d_map[pid] += qty
            if days_ago <= 30.0:
                distinct_orders_30d[pid].add(order_id)

    feature_rows: List[Dict[str, Any]] = []
    for pid, p in product_by_id.items():
        weekly_series = weekly_units_map[pid]
        ridge_units, slope, r2 = ridge_linear_forecast(weekly_series, weeks_ahead)

        ewma_vel = ewma_velocity_map[pid]
        recent_14 = recent_14d_map[pid]
        prev_14 = prev_14d_map[pid]
        orders_30d = len(distinct_orders_30d[pid])
        orders_all = len(distinct_orders_all[pid])
        tot_units = total_units_map[pid]
        tot_rev = total_revenue_map[pid]

        # Smoothed momentum ratio to capture acceleration cleanly without zero-div
        momentum_ratio = (recent_14 + 0.5) / (prev_14 + 0.5)
        growth_pct = ((recent_14 - prev_14) / max(1.0, prev_14)) * 100.0 if prev_14 > 0 else (100.0 if recent_14 > 0 else 0.0)

        # Gentle merchandising & social proof prior for sparse/new products
        prior = 0.0
        badge_text = str(p.get("badge") or "").strip().lower()
        if "bestseller" in badge_text or "popular" in badge_text or "best" in badge_text:
            prior += 0.35
        if p.get("featured"):
            prior += 0.28
        if p.get("isNew"):
            prior += 0.15
        rating = safe_float(p.get("rating"), 0.0)
        reviews = safe_int(p.get("reviewCount"), 0)
        if rating > 0:
            prior += min(0.25, (rating / 5.0) * 0.25)
        if reviews > 0:
            prior += min(0.25, math.log1p(reviews) / 10.0)

        in_stock = p.get("inStock") is not False
        stock_raw = p.get("stockQuantity")
        if not in_stock:
            stock = 0
        elif stock_raw is not None:
            stock = safe_int(stock_raw, -1)
        else:
            stock = -1
        # Zero stock penalizes active sellability; healthy stock retains full score
        stock_factor = 0.35 if stock == 0 else (0.85 if 0 < stock <= 3 else 1.0)

        unit_price = safe_float(p.get("price") or p.get("priceFrom"), 0.0)
        avg_order_unit_rev = (tot_rev / tot_units) if tot_units > 0 else unit_price
        predicted_units_val = max(ridge_units, ewma_vel * weeks_ahead * 0.55)
        if valid_orders_count == 0 or (predicted_units_val == 0 and prior > 0):
            # Cold-start baseline estimate derived from catalog signal
            predicted_units_val = max(predicted_units_val, round(prior * 2.5 * weeks_ahead, 1))

        daily_rate = max(0.01, predicted_units_val / horizon_days)
        days_of_stock_left = (stock / daily_rate) if stock >= 0 else None
        restock_alert = stock >= 0 and (stock <= 5 or (days_of_stock_left is not None and days_of_stock_left < horizon_days))

        cat_key = str(p.get("categoryId") or p.get("realmId") or "")
        cat_label = (
            cat_name_by_key.get(cat_key)
            or str(p.get("categoryName") or p.get("realmName") or p.get("artCategory") or cat_key or "Gift Crafts")
        )

        feature_rows.append(
            {
                "productId": pid,
                "name": str(p.get("name") or "Product"),
                "slug": str(p.get("slug") or pid),
                "category": cat_label,
                "image": (p.get("images") or [None])[0],
                "price": unit_price,
                "stock": stock if stock >= 0 else None,
                "restockAlert": restock_alert,
                "ridgeUnits": predicted_units_val,
                "ewmaVelocity": ewma_vel,
                "orders30d": orders_30d,
                "ordersAll": orders_all,
                "totalUnitsSold": safe_int(tot_units),
                "totalRevenue": round(tot_rev, 2),
                "recent14dUnits": safe_int(recent_14),
                "prev14dUnits": safe_int(prev_14),
                "growthPct": round(growth_pct, 1),
                "momentumRaw": max(0.0, momentum_ratio + max(0.0, slope)),
                "catalogPrior": prior,
                "r2Fit": r2,
                "stockFactor": stock_factor,
                "projectedRevenue": round(predicted_units_val * avg_order_unit_rev, 0),
                "weeklySeries": weekly_series,
            }
        )

    if not feature_rows:
        return {
            "engine": "python",
            "pythonVersion": sys.version.split()[0],
            "algorithm": "Time-Decay Weighted Ridge Regression & Softmax Demand Scoring",
            "generatedAt": now.isoformat(),
            "horizonDays": horizon_days,
            "ordersAnalyzed": valid_orders_count,
            "productsEvaluated": 0,
            "topPick": None,
            "predictions": [],
            "categoryForecast": [],
        }

    # Zero-anchored normalization across catalog so runners-up retain proportional signal
    norm_ridge = scale_positive([r["ridgeUnits"] for r in feature_rows])
    norm_ewma = scale_positive([r["ewmaVelocity"] for r in feature_rows])
    norm_freq = scale_positive([float(r["orders30d"] * 2 + r["ordersAll"]) for r in feature_rows])
    norm_mom = scale_positive([r["momentumRaw"] for r in feature_rows])
    norm_prior = scale_positive([r["catalogPrior"] for r in feature_rows])
    norm_rev = scale_positive([r["totalRevenue"] for r in feature_rows])

    # Dynamic weight balance: rely strongly on real sales telemetry when orders exist,
    # and smoothly lean on catalog prior during cold-start.
    prior_weight = 0.45 if valid_orders_count < 3 else (0.18 if valid_orders_count < 10 else 0.08)
    sales_scale = 1.0 - prior_weight

    logits: List[float] = []
    for idx, row in enumerate(feature_rows):
        sales_signal = (
            0.34 * norm_ridge[idx]
            + 0.28 * norm_ewma[idx]
            + 0.18 * norm_freq[idx]
            + 0.12 * norm_mom[idx]
            + 0.08 * norm_rev[idx]
        )
        raw_score = (sales_scale * sales_signal + prior_weight * norm_prior[idx]) * row["stockFactor"]
        row["mlScore"] = round(raw_score * 100.0, 1)
        # Temperature-scaled logit for crisp Softmax winner probabilities
        logits.append(raw_score * 5.2)

    max_logit = max(logits)
    exp_logits = [math.exp(lg - max_logit) for lg in logits]
    exp_sum = sum(exp_logits) or 1.0

    for idx, row in enumerate(feature_rows):
        row["winProbability"] = round((exp_logits[idx] / exp_sum) * 100.0, 1)

        # Confidence reflects sample evidence + regression stability
        data_support = min(1.0, (row["ordersAll"] / 6.0) * 0.65 + (valid_orders_count / 20.0) * 0.35)
        conf = 48.0 + 46.0 * (0.70 * data_support + 0.30 * row["r2Fit"])
        row["confidence"] = round(min(96.0, conf), 1)

        if row["growthPct"] >= 25.0 and row["recent14dUnits"] > 0:
            row["trend"] = "Rising Fast"
        elif row["mlScore"] >= 60.0 and row["ordersAll"] > 0:
            row["trend"] = "Top Contender"
        elif row["recent14dUnits"] > 0 or row["ordersAll"] > 0:
            row["trend"] = "Steady Demand"
        else:
            row["trend"] = "Catalog Signal"

        reasons: List[str] = []
        if row["recent14dUnits"] > 0:
            unit_word = "unit" if row["recent14dUnits"] == 1 else "units"
            reasons.append(f"{row['recent14dUnits']} {unit_word} ordered in last 14 days")
        if row["growthPct"] >= 15.0 and row["recent14dUnits"] > 0:
            reasons.append(f"+{int(round(row['growthPct']))}% demand momentum")
        if row["orders30d"] >= 2:
            reasons.append(f"{row['orders30d']} separate orders in last 30 days")
        if row["catalogPrior"] >= 0.35 and row["recent14dUnits"] == 0:
            reasons.append("Featured/bestseller storefront priority")
        if row["restockAlert"]:
            reasons.append("Low stock warning for upcoming demand")
        elif row["stock"] is not None and row["stock"] > 5:
            reasons.append("Healthy inventory ready to fulfill")
        if not reasons:
            reasons.append("Baseline catalog forecast")
        row["reasons"] = reasons[:3]
        row["predictedUnits"] = max(1 if row["mlScore"] > 10 else 0, round(row["ridgeUnits"]))

    ranked = sorted(
        feature_rows,
        key=lambda r: (r["mlScore"], r["ewmaVelocity"], r["totalUnitsSold"]),
        reverse=True,
    )

    cat_totals: Dict[str, Dict[str, Any]] = {}
    for r in ranked:
        cname = r["category"]
        entry = cat_totals.setdefault(
            cname,
            {"category": cname, "scoreSum": 0.0, "predictedUnits": 0, "projectedRevenue": 0.0, "topProduct": r["name"]},
        )
        entry["scoreSum"] += r["mlScore"]
        entry["predictedUnits"] += r["predictedUnits"]
        entry["projectedRevenue"] += r["projectedRevenue"]

    category_forecast = sorted(
        (
            {
                "category": v["category"],
                "predictedUnits": v["predictedUnits"],
                "projectedRevenue": round(v["projectedRevenue"], 0),
                "topProduct": v["topProduct"],
                "momentumScore": round(v["scoreSum"], 1),
            }
            for v in cat_totals.values()
        ),
        key=lambda x: (x["predictedUnits"], x["momentumScore"]),
        reverse=True,
    )[:5]

    top_list = ranked[:8]
    return {
        "engine": "python",
        "pythonVersion": sys.version.split()[0],
        "algorithm": "Time-Decay Weighted Ridge Regression & Softmax Demand Scoring",
        "generatedAt": now.isoformat(),
        "horizonDays": horizon_days,
        "ordersAnalyzed": valid_orders_count,
        "productsEvaluated": len(feature_rows),
        "topPick": top_list[0] if top_list else None,
        "predictions": top_list,
        "categoryForecast": category_forecast,
    }


def main() -> None:
    raw = sys.stdin.read()
    payload = json.loads(raw) if raw.strip() else {}
    result = predict_top_selling(payload)
    json.dump(result, sys.stdout)


if __name__ == "__main__":
    main()
