import type { Candle, ProfileBin, Setup } from "@/lib/market/types";
import { formatPrice } from "@/lib/market/format";

type Props = {
  base: string;
  candles: Candle[];
  profile: ProfileBin[];
  setup: Setup;
};

export function SetupChart({ base, candles, profile, setup }: Props) {
  if (candles.length < 2) return null;

  const width = 720;
  const height = 380;
  const padTop = 16;
  const plotH = 248;
  const profileW = 72;
  const priceW = 76;
  const gap = 10;
  const plotX = profileW + gap;
  const plotW = width - plotX - priceW;
  const rawLow = Math.min(...candles.map((c) => c.l), setup.stop, setup.takeProfit, setup.entry);
  const rawHigh = Math.max(...candles.map((c) => c.h), setup.stop, setup.takeProfit, setup.entry);
  const pad = Math.max((rawHigh - rawLow) * 0.08, Math.abs(rawLow) * 0.002);
  const low = rawLow - pad;
  const high = rawHigh + pad;
  const span = Math.max(high - low, 1e-12);
  const yOf = (price: number) => padTop + ((high - price) / span) * plotH;
  const slot = plotW / candles.length;
  const maxVol = Math.max(...candles.map((c) => c.v), 1e-12);
  const maxBin = Math.max(...profile.map((bin) => bin.volume), 1e-12);
  const volTop = padTop + plotH + 22;
  const volH = 52;
  const ticks = [high - pad * 0.2, (high + low) / 2, low + pad * 0.2];

  const level = setup.side === "buy" ? setup.swingLow : setup.swingHigh;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label={`نمودار ${base} با حد ضرر و حد سود سوینگ`}
    >
      <rect x="0" y="0" width={width} height={height} fill="var(--color-bg)" rx="12" />
      {profile.map((bin, index) => {
        const y = yOf(bin.high);
        const h = Math.max(2, yOf(bin.low) - y - 1);
        const w = Math.max(2, (bin.volume / maxBin) * profileW);
        const hot = level >= bin.low && level < bin.high;
        return (
          <rect
            key={index}
            x={plotX - gap - w}
            y={y}
            width={w}
            height={h}
            fill={hot ? "var(--color-brass)" : "var(--color-line)"}
            opacity={hot ? 0.95 : 0.9}
          />
        );
      })}
      {ticks.map((price) => {
        const y = yOf(price);
        return (
          <g key={price}>
            <line
              x1={plotX}
              x2={plotX + plotW}
              y1={y}
              y2={y}
              stroke="var(--color-line)"
              strokeDasharray="3 6"
            />
            <text
              x={width - 8}
              y={y + 4}
              fill="var(--color-muted)"
              fontSize="11"
              textAnchor="end"
              fontFamily="IBM Plex Mono, ui-monospace, monospace"
            >
              {formatPrice(price)}
            </text>
          </g>
        );
      })}
      <PriceLine y={yOf(setup.stop)} x1={plotX} x2={plotX + plotW} color="var(--color-sell)" label="SL" />
      <PriceLine
        y={yOf(setup.takeProfit)}
        x1={plotX}
        x2={plotX + plotW}
        color="var(--color-buy)"
        label="TP"
      />
      {setup.signalIndex >= 0 ? (
        <PriceLine
          y={yOf(setup.entry)}
          x1={plotX}
          x2={plotX + plotW}
          color="var(--color-brass)"
          label="ورود"
          dash="5 4"
        />
      ) : null}
      {candles.map((candle, index) => {
        const x = plotX + index * slot + slot / 2;
        const up = candle.c >= candle.o;
        const color = up ? "var(--color-buy)" : "var(--color-sell)";
        const bodyTop = yOf(Math.max(candle.o, candle.c));
        const bodyBot = yOf(Math.min(candle.o, candle.c));
        const bodyH = Math.max(1.4, bodyBot - bodyTop);
        const marked = index === setup.signalIndex;
        return (
          <g key={candle.t}>
            {marked ? (
              <rect
                x={x - slot * 0.42}
                y={padTop}
                width={slot * 0.84}
                height={plotH}
                fill="var(--color-brass)"
                opacity="0.12"
              />
            ) : null}
            <line x1={x} x2={x} y1={yOf(candle.h)} y2={yOf(candle.l)} stroke={color} strokeWidth="1.2" />
            <rect x={x - Math.max(1.6, slot * 0.28)} y={bodyTop} width={Math.max(3.2, slot * 0.56)} height={bodyH} fill={color} />
            <rect
              x={x - Math.max(1.6, slot * 0.28)}
              y={volTop + volH - (candle.v / maxVol) * volH}
              width={Math.max(3.2, slot * 0.56)}
              height={Math.max(1, (candle.v / maxVol) * volH)}
              fill={color}
              opacity="0.75"
            />
          </g>
        );
      })}
      <text x={plotX} y={height - 8} fill="var(--color-muted)" fontSize="11" fontFamily="Vazirmatn, sans-serif">
        ولوم پروفایل چپ · حجم کندل پایین · کندل هایلایت‌شده سیگنال است
      </text>
    </svg>
  );
}

function PriceLine({
  y,
  x1,
  x2,
  color,
  label,
  dash,
}: {
  y: number;
  x1: number;
  x2: number;
  color: string;
  label: string;
  dash?: string;
}) {
  return (
    <g>
      <line x1={x1} x2={x2} y1={y} y2={y} stroke={color} strokeWidth="1.3" strokeDasharray={dash} />
      <text
        x={x1 + 6}
        y={y - 4}
        fill={color}
        fontSize="11"
        fontFamily="IBM Plex Mono, ui-monospace, monospace"
      >
        {label}
      </text>
    </g>
  );
}
