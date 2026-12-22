import type { Candle, Check, ProfileBin, Setup, Side } from "@/lib/market/types";

const FRACTAL = 2;
const BIN_COUNT = 24;
const VP_MIN = 1;
const VOL_MIN = 1.15;

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function atr(candles: Candle[]): number {
  if (candles.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < candles.length; i++) {
    const prev = candles[i - 1];
    const cur = candles[i];
    if (!prev || !cur) continue;
    sum += Math.max(cur.h - cur.l, Math.abs(cur.h - prev.c), Math.abs(cur.l - prev.c));
  }
  return sum / (candles.length - 1);
}

export function buildProfile(candles: Candle[]): { bins: ProfileBin[]; mean: number } {
  const rangeHigh = Math.max(...candles.map((c) => c.h));
  const rangeLow = Math.min(...candles.map((c) => c.l));
  const span = Math.max(rangeHigh - rangeLow, Math.abs(rangeLow) * 1e-8, 1e-12);
  const volumes = Array.from({ length: BIN_COUNT }, () => 0);
  for (const candle of candles) {
    let start = Math.floor(((candle.l - rangeLow) / span) * BIN_COUNT);
    let end = Math.floor(((candle.h - rangeLow) / span) * BIN_COUNT);
    start = clamp(start, 0, BIN_COUNT - 1);
    end = clamp(end, 0, BIN_COUNT - 1);
    if (end < start) {
      const swap = start;
      start = end;
      end = swap;
    }
    const piece = candle.v / (end - start + 1);
    for (let bin = start; bin <= end; bin++) volumes[bin] = (volumes[bin] ?? 0) + piece;
  }
  const bins = volumes.map((volume, index) => ({
    low: rangeLow + (span * index) / BIN_COUNT,
    high: rangeLow + (span * (index + 1)) / BIN_COUNT,
    volume,
  }));
  return { bins, mean: mean(volumes) };
}

function vpRatioAt(bins: ProfileBin[], binMean: number, price: number): number {
  if (binMean <= 0 || !bins.length) return 0;
  const rangeLow = bins[0]?.low ?? price;
  const rangeHigh = bins[bins.length - 1]?.high ?? price;
  const span = Math.max(rangeHigh - rangeLow, 1e-12);
  const index = clamp(Math.floor(((price - rangeLow) / span) * bins.length), 0, bins.length - 1);
  let sum = 0;
  let count = 0;
  for (let cursor = index - 1; cursor <= index + 1; cursor++) {
    const bin = bins[cursor];
    if (!bin) continue;
    sum += bin.volume;
    count += 1;
  }
  return count ? sum / count / binMean : 0;
}

function swingIndexes(candles: Candle[]): { highs: number[]; lows: number[] } {
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = FRACTAL; i < candles.length - FRACTAL; i++) {
    const pivot = candles[i];
    if (!pivot) continue;
    let isHigh = true;
    let isLow = true;
    for (let k = i - FRACTAL; k <= i + FRACTAL; k++) {
      if (k === i) continue;
      const other = candles[k];
      if (!other) continue;
      if (other.h >= pivot.h) isHigh = false;
      if (other.l <= pivot.l) isLow = false;
    }
    if (isHigh) highs.push(i);
    if (isLow) lows.push(i);
  }
  return { highs, lows };
}

function isReversal(side: Side, candles: Candle[], index: number, level: number): boolean {
  const candle = candles[index];
  const prev = candles[index - 1];
  if (!candle || !prev) return false;
  const range = Math.max(candle.h - candle.l, Math.abs(level) * 1e-8);
  const body = Math.abs(candle.c - candle.o);
  const lower = Math.min(candle.o, candle.c) - candle.l;
  const upper = candle.h - Math.max(candle.o, candle.c);
  if (side === "buy") {
    const closeHeld = candle.c > level && candle.c >= candle.l + range * 0.55;
    const pin = lower >= range * 0.4 && upper <= range * 0.35 && closeHeld;
    const bull =
      candle.c > candle.o &&
      candle.c > level &&
      upper < range * 0.6 &&
      (lower >= body * 0.7 || candle.c > prev.h);
    return pin || bull;
  }
  const closeHeld = candle.c < level && candle.c <= candle.h - range * 0.55;
  const pin = upper >= range * 0.4 && lower <= range * 0.35 && closeHeld;
  const bear =
    candle.c < candle.o &&
    candle.c < level &&
    lower < range * 0.6 &&
    (upper >= body * 0.7 || candle.c < prev.l);
  return pin || bear;
}

function emptySetup(side: Side, last: number): Setup {
  return {
    side,
    pass: false,
    score: 0,
    checks: [],
    entry: last,
    stop: last,
    takeProfit: last,
    rr: null,
    riskPct: null,
    rewardPct: null,
    swingHigh: last,
    swingLow: last,
    swingIndex: -1,
    signalIndex: -1,
    vpRatio: 0,
    volumeRatio: 0,
  };
}

function evaluateSide(
  side: Side,
  candles: Candle[],
  highs: number[],
  lows: number[],
  bins: ProfileBin[],
  binMean: number,
  atrValue: number,
): Setup {
  const last = candles[candles.length - 1];
  if (!last) return emptySetup(side, 0);
  if (!highs.length || !lows.length) {
    const setup = emptySetup(side, last.c);
    setup.checks = [
      {
        id: "swing",
        label: "سوینگ معتبر",
        pass: false,
        detail: "در ۶۰ کندل آخر سوینگ های و سوینگ لوِ کامل پیدا نشد.",
      },
    ];
    return setup;
  }

  const highIndex = highs.reduce((best, index) => {
    const bestCandle = candles[best];
    const next = candles[index];
    if (!bestCandle || !next) return best;
    return next.h >= bestCandle.h ? index : best;
  }, highs[0] ?? 0);
  const lowIndex = lows.reduce((best, index) => {
    const bestCandle = candles[best];
    const next = candles[index];
    if (!bestCandle || !next) return best;
    return next.l <= bestCandle.l ? index : best;
  }, lows[0] ?? 0);
  const highCandle = candles[highIndex];
  const lowCandle = candles[lowIndex];
  if (!highCandle || !lowCandle) return emptySetup(side, last.c);

  const swingHigh = highCandle.h;
  const swingLow = lowCandle.l;
  const level = side === "buy" ? swingLow : swingHigh;
  const swingIndex = side === "buy" ? lowIndex : highIndex;
  const after = candles.slice(swingIndex + 1);
  const away = after.length
    ? side === "buy"
      ? Math.max(...after.map((c) => c.h)) - level
      : level - Math.min(...after.map((c) => c.l))
    : 0;
  const corrMin = Math.max(atrValue, Math.abs(level) * 0.005);
  const corrected = after.length >= 3 && away >= corrMin;
  const tol = Math.max(atrValue * 0.45, Math.abs(level) * 0.0018);
  const searchFrom = Math.max(swingIndex + 2, candles.length - 3);

  let signalIndex = -1;
  for (let i = candles.length - 1; i >= searchFrom; i--) {
    const candle = candles[i];
    if (!candle) continue;
    const touched =
      side === "buy"
        ? candle.l <= level + tol && candle.l >= level - tol * 1.6
        : candle.h >= level - tol && candle.h <= level + tol * 1.6;
    if (touched && isReversal(side, candles, i, level)) {
      signalIndex = i;
      break;
    }
  }

  let touched = false;
  for (let i = candles.length - 1; i >= searchFrom; i--) {
    const candle = candles[i];
    if (!candle) continue;
    const inZone = side === "buy" ? candle.l <= level + tol : candle.h >= level - tol;
    const notBroken = side === "buy" ? candle.c >= level - tol : candle.c <= level + tol;
    if (inZone && notBroken) {
      touched = true;
      break;
    }
  }

  let alive = true;
  if (signalIndex >= 0) {
    for (let i = signalIndex; i < candles.length; i++) {
      const candle = candles[i];
      if (!candle) continue;
      if (side === "buy" && candle.c < swingLow) alive = false;
      if (side === "sell" && candle.c > swingHigh) alive = false;
    }
  }

  const signal = signalIndex >= 0 ? candles[signalIndex] : last;
  const volWindow = candles.slice(Math.max(0, (signalIndex >= 0 ? signalIndex : candles.length - 1) - 20), signalIndex >= 0 ? signalIndex : candles.length - 1);
  const avgVol = mean(volWindow.map((c) => c.v));
  const volumeRatio = avgVol > 0 && signal ? signal.v / avgVol : 0;
  const vpRatio = vpRatioAt(bins, binMean, level);
  const entry = signalIndex >= 0 && signal ? signal.c : last.c;
  const stop = side === "buy" ? swingLow : swingHigh;
  const takeProfit = side === "buy" ? swingHigh : swingLow;
  const risk = side === "buy" ? entry - stop : stop - entry;
  const reward = side === "buy" ? takeProfit - entry : entry - takeProfit;
  const geometry = risk > 0 && reward > 0;
  const rr = geometry ? reward / risk : null;
  const swingMature = candles.length - 1 - swingIndex >= 4;

  const checks: Check[] = [
    {
      id: "swing",
      label: side === "buy" ? "پایین‌ترین سوینگ لو" : "بالاترین سوینگ های",
      pass: swingMature,
      detail: swingMature
        ? `سطح ${side === "buy" ? "کف" : "سقف"} سوینگ ${candles.length - 1 - swingIndex} کندل قبل ثبت شده.`
        : "سوینگ خیلی تازه است و هنوز جا برای اصلاح و پولبک ندارد.",
    },
    {
      id: "correction",
      label: "اصلاح قیمت",
      pass: corrected,
      detail: corrected
        ? `قیمت بعد از سوینگ ${((away / Math.abs(level)) * 100).toFixed(2)}٪ فاصله گرفت.`
        : `فاصله بعد از سوینگ ${((away / Math.abs(level || 1)) * 100).toFixed(2)}٪ است؛ برای اصلاح کافی نیست.`,
    },
    {
      id: "pullback",
      label: "پولبک به سوینگ",
      pass: touched || signalIndex >= 0,
      detail:
        touched || signalIndex >= 0
          ? "یکی از سه کندل آخر به ناحیه سوینگ برگشته است."
          : "قیمت هنوز به ناحیه سوینگ پولبک نزده.",
    },
    {
      id: "reversal",
      label: "کندل ریورسال",
      pass: signalIndex >= 0 && alive,
      detail:
        signalIndex < 0
          ? "کندل برگشتیِ تأییدشده در ناحیه سوینگ نیست."
          : alive
            ? "ریورسال ثبت شد و کندل‌های بعد حد ضرر را نشکسته‌اند."
            : "ریورسال بود، ولی بعد از آن قیمت حد ضرر را بسته است.",
    },
    {
      id: "profile",
      label: "ولوم پروفایل",
      pass: vpRatio >= VP_MIN,
      detail: `حجم ناحیه سوینگ ${vpRatio.toFixed(2)} برابر میانگین پروفایل ۶۰ کندل است.`,
    },
    {
      id: "volume",
      label: "حجم کندل سیگنال",
      pass: signalIndex >= 0 && volumeRatio >= VOL_MIN,
      detail:
        signalIndex < 0
          ? "بدون کندل ریورسال، حجم سیگنال سنجیده نمی‌شود."
          : `حجم کندل ریورسال ${volumeRatio.toFixed(2)} برابر میانگین ۲۰ کندل قبل است.`,
    },
    {
      id: "geometry",
      label: side === "buy" ? "حد ضرر کف، حد سود سقف" : "حد ضرر سقف، حد سود کف",
      pass: geometry,
      detail: geometry
        ? "ورود بین سوینگ لو و سوینگ های نشسته؛ هر دو حد در سمت درست معامله‌اند."
        : "با این ورود، حد سود یا حد ضرر در سمت اشتباه قیمت است.",
    },
  ];

  const score = checks.filter((check) => check.pass).length;
  return {
    side,
    pass: score === checks.length,
    score,
    checks,
    entry,
    stop,
    takeProfit,
    rr,
    riskPct: geometry ? (risk / entry) * 100 : null,
    rewardPct: geometry ? (reward / entry) * 100 : null,
    swingHigh,
    swingLow,
    swingIndex,
    signalIndex,
    vpRatio,
    volumeRatio,
  };
}

export function analyzeCandles(candles: Candle[]): {
  profile: ProfileBin[];
  buy: Setup;
  sell: Setup;
  changePct: number;
} {
  const last = candles[candles.length - 1];
  const first = candles[0];
  const changePct = first && last && first.o ? ((last.c - first.o) / first.o) * 100 : 0;
  if (candles.length < 40 || !last) {
    return {
      profile: [],
      buy: emptySetup("buy", last?.c ?? 0),
      sell: emptySetup("sell", last?.c ?? 0),
      changePct,
    };
  }
  const { bins, mean: binMean } = buildProfile(candles);
  const swings = swingIndexes(candles);
  const atrValue = atr(candles);
  return {
    profile: bins,
    buy: evaluateSide("buy", candles, swings.highs, swings.lows, bins, binMean, atrValue),
    sell: evaluateSide("sell", candles, swings.highs, swings.lows, bins, binMean, atrValue),
    changePct,
  };
}
