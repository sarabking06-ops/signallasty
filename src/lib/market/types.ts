export const BARS = ["30m", "1H", "4H"] as const;
export type BarId = (typeof BARS)[number];

export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export type Side = "buy" | "sell";

export type ProfileBin = {
  low: number;
  high: number;
  volume: number;
};

export type Check = {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
};

export type Setup = {
  side: Side;
  pass: boolean;
  score: number;
  checks: Check[];
  entry: number;
  stop: number;
  takeProfit: number;
  rr: number | null;
  riskPct: number | null;
  rewardPct: number | null;
  swingHigh: number;
  swingLow: number;
  swingIndex: number;
  signalIndex: number;
  vpRatio: number;
  volumeRatio: number;
};

export type UniverseRow = {
  instId: string;
  base: string;
  last: number;
  quoteVol: number;
};

export type ScanRow = {
  instId: string;
  base: string;
  bar: BarId;
  ok: boolean;
  error?: string;
  last: number;
  changePct: number;
  candles: Candle[];
  profile: ProfileBin[];
  buy: Setup | null;
  sell: Setup | null;
};

export const BAR_LABEL: Record<BarId, string> = {
  "30m": "۳۰ دقیقه",
  "1H": "۱ ساعت",
  "4H": "۴ ساعت",
};
