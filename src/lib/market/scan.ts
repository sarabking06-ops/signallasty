import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { analyzeCandles } from "@/lib/market/analyze";
import { MAJORS, isTradableBase } from "@/lib/market/majors";
import type { BarId, Candle, ScanRow, UniverseRow } from "@/lib/market/types";

const UNIVERSE_TTL = 5 * 60 * 1000;
const CANDLE_TTL = 45 * 1000;
const OKX = "https://www.okx.com/api/v5/market";

let universeCache: { at: number; rows: UniverseRow[] } | null = null;
const candleCache = new Map<string, { at: number; candles: Candle[] }>();

type OkxTicker = {
  instId?: string;
  last?: string;
  volCcy24h?: string;
};

type OkxCandle = [string, string, string, string, string, string, string, string, string];

async function loadUniverse(): Promise<UniverseRow[]> {
  if (universeCache && Date.now() - universeCache.at < UNIVERSE_TTL) return universeCache.rows;
  const response = await fetch(`${OKX}/tickers?instType=SPOT`, {
    signal: AbortSignal.timeout(12000),
    headers: { accept: "application/json" },
  });
  if (!response.ok) throw new Error("فهرست بازار در دسترس نیست");
  const payload = (await response.json()) as { data?: OkxTicker[] };
  const byBase = new Map<string, UniverseRow>();
  for (const ticker of payload.data ?? []) {
    const instId = ticker.instId ?? "";
    if (!instId.endsWith("-USDT")) continue;
    const base = instId.slice(0, -5);
    if (!isTradableBase(base)) continue;
    const last = Number(ticker.last);
    const baseVol = Number(ticker.volCcy24h);
    if (!Number.isFinite(last) || last <= 0) continue;
    byBase.set(base, {
      instId,
      base,
      last,
      quoteVol: Number.isFinite(baseVol) ? baseVol : 0,
    });
  }

  const picked: UniverseRow[] = [];
  const seen = new Set<string>();
  for (const base of MAJORS) {
    const row = byBase.get(base);
    if (!row || seen.has(base)) continue;
    picked.push(row);
    seen.add(base);
    if (picked.length === 100) break;
  }
  if (picked.length < 100) {
    const rest = [...byBase.values()]
      .filter((row) => !seen.has(row.base))
      .sort((a, b) => b.quoteVol - a.quoteVol);
    for (const row of rest) {
      picked.push(row);
      if (picked.length === 100) break;
    }
  }
  universeCache = { at: Date.now(), rows: picked };
  return picked;
}

function parseCandles(rows: OkxCandle[]): Candle[] {
  const candles: Candle[] = [];
  for (const row of rows) {
    if (row[8] !== "1") continue;
    const candle = {
      t: Number(row[0]),
      o: Number(row[1]),
      h: Number(row[2]),
      l: Number(row[3]),
      c: Number(row[4]),
      v: Number(row[5]),
    };
    if ([candle.t, candle.o, candle.h, candle.l, candle.c, candle.v].every(Number.isFinite)) {
      candles.push(candle);
    }
  }
  candles.reverse();
  return candles;
}

async function loadCandles(instId: string, bar: BarId): Promise<Candle[]> {
  const key = `${instId}:${bar}`;
  const cached = candleCache.get(key);
  if (cached && Date.now() - cached.at < CANDLE_TTL) return cached.candles;
  const url = `${OKX}/candles?instId=${encodeURIComponent(instId)}&bar=${encodeURIComponent(bar)}&limit=60`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { accept: "application/json" },
  });
  if (!response.ok) throw new Error("کندل دریافت نشد");
  const payload = (await response.json()) as { code?: string; data?: OkxCandle[]; msg?: string };
  if (payload.code && payload.code !== "0") throw new Error(payload.msg || "کندل نامعتبر");
  const candles = parseCandles(payload.data ?? []);
  candleCache.set(key, { at: Date.now(), candles });
  return candles;
}

function failedRow(instId: string, bar: BarId, message: string): ScanRow {
  return {
    instId,
    base: instId.replace(/-USDT$/, ""),
    bar,
    ok: false,
    error: message,
    last: 0,
    changePct: 0,
    candles: [],
    profile: [],
    buy: null,
    sell: null,
  };
}

async function scanOne(instId: string, bar: BarId): Promise<ScanRow> {
  const candles = await loadCandles(instId, bar);
  const base = instId.replace(/-USDT$/, "");
  if (candles.length < 40) {
    return failedRow(instId, bar, "کندل بسته‌شده کافی نیست");
  }
  const analyzed = analyzeCandles(candles);
  const last = candles[candles.length - 1]?.c ?? 0;
  return {
    instId,
    base,
    bar,
    ok: true,
    last,
    changePct: analyzed.changePct,
    candles,
    profile: analyzed.profile,
    buy: analyzed.buy,
    sell: analyzed.sell,
  };
}

export const getUniverse = createServerFn({ method: "GET" }).handler(async () => loadUniverse());

const scanInput = z.object({
  instIds: z.array(z.string().regex(/^[A-Z0-9]{1,20}-USDT$/)).min(1).max(8),
  bar: z.enum(["30m", "1H", "4H"]),
});

export const scanBatch = createServerFn({ method: "POST" })
  .validator(scanInput)
  .handler(async ({ data }) => {
    const rows = await Promise.all(
      data.instIds.map(async (instId) => {
        try {
          return await scanOne(instId, data.bar);
        } catch (error) {
          const message = error instanceof Error ? error.message : "خطای بازار";
          return failedRow(instId, data.bar, message);
        }
      }),
    );
    return rows;
  });
