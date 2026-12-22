import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { SetupChart } from "@/components/setup-chart";
import { formatPct, formatPrice, formatRatio, formatWhen } from "@/lib/market/format";
import { getUniverse, scanBatch } from "@/lib/market/scan";
import { BAR_LABEL, type BarId, type ScanRow, type Setup, type UniverseRow } from "@/lib/market/types";

type Scope = "all" | BarId;
type Phase = "scan" | "ready" | "error";

type Item = {
  row: ScanRow;
  setup: Setup;
};

const SCOPES: { id: Scope; label: string }[] = [
  { id: "all", label: "هر سه" },
  { id: "30m", label: "۳۰ دقیقه" },
  { id: "1H", label: "۱ ساعت" },
  { id: "4H", label: "۴ ساعت" },
];

const SIDES: { id: "all" | "buy" | "sell"; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "buy", label: "خرید" },
  { id: "sell", label: "فروش" },
];

function barsFor(scope: Scope): BarId[] {
  if (scope === "all") return ["1H", "30m", "4H"];
  return [scope];
}

function chunks<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size));
  return groups;
}

function itemKey(item: Item): string {
  return `${item.row.instId}:${item.row.bar}:${item.setup.side}`;
}

export function Desk() {
  const [scope, setScope] = useState<Scope>("all");
  const [side, setSide] = useState<"all" | "buy" | "sell">("all");
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<Phase>("scan");
  const [error, setError] = useState("");
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [progress, setProgress] = useState({ done: 0, total: 0, label: "۱ ساعت" });
  const [universeCount, setUniverseCount] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showNear, setShowNear] = useState(true);
  const generation = useRef(0);
  const pinned = useRef(false);

  useEffect(() => {
    const token = ++generation.current;
    pinned.current = false;
    setSelected(null);
    void runScan(scope, token);
    return () => {
      generation.current += 1;
    };
    // scope is the only trigger; runScan closes over the latest setter identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  async function runScan(nextScope: Scope, token: number) {
    setPhase("scan");
    setError("");
    setRows([]);
    try {
      const universe: UniverseRow[] = await getUniverse();
      if (token !== generation.current) return;
      setUniverseCount(universe.length);
      const bars = barsFor(nextScope);
      const total = universe.length * bars.length;
      let done = 0;
      const acc: ScanRow[] = [];
      setProgress({ done, total, label: BAR_LABEL[bars[0] ?? "1H"] });
      for (const bar of bars) {
        for (const group of chunks(universe, 6)) {
          if (token !== generation.current) return;
          const batch = await scanBatch({
            data: { instIds: group.map((row) => row.instId), bar },
          });
          acc.push(...batch);
          done += group.length;
          setRows(acc.slice());
          setProgress({ done, total, label: BAR_LABEL[bar] });
        }
      }
      if (token === generation.current) setPhase("ready");
    } catch (err) {
      if (token !== generation.current) return;
      setPhase("error");
      setError(err instanceof Error ? err.message : "اسکن بازار ناموفق بود");
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    const signals: Item[] = [];
    const near: Item[] = [];
    for (const row of rows) {
      if (!row.ok || !row.buy || !row.sell) continue;
      if (q && !row.base.includes(q) && !row.instId.includes(q)) continue;
      for (const setup of [row.buy, row.sell]) {
        if (side !== "all" && setup.side !== side) continue;
        if (setup.pass) signals.push({ row, setup });
        else if (setup.score >= 5) near.push({ row, setup });
      }
    }
    signals.sort((a, b) => (b.setup.rr ?? 0) - (a.setup.rr ?? 0));
    near.sort((a, b) => b.setup.score - a.setup.score || b.setup.vpRatio - a.setup.vpRatio);
    return { signals, near };
  }, [rows, query, side]);

  useEffect(() => {
    if (pinned.current) return;
    const first = filtered.signals[0] ?? filtered.near[0];
    if (first) setSelected(itemKey(first));
  }, [filtered]);

  const active =
    filtered.signals.find((item) => itemKey(item) === selected) ??
    filtered.near.find((item) => itemKey(item) === selected) ??
    null;

  const buyCount = filtered.signals.filter((item) => item.setup.side === "buy").length;
  const sellCount = filtered.signals.filter((item) => item.setup.side === "sell").length;
  const failed = rows.filter((row) => !row.ok).length;
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const nearShown = showNear ? filtered.near.slice(0, 16) : [];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pt-5 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-brass pb-4">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-widest text-brass">SWING DESK</p>
          <h1 className="mt-1 text-3xl font-semibold text-fg">سوینگ‌دسک</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            روی {universeCount || "۱۰۰"} ارز اسپات، ۶۰ کندل آخر را می‌خواند. خرید فقط روی پایین‌ترین سوینگ لو و
            فروش فقط روی بالاترین سوینگ های، وقتی پولبک ریورسال، اصلاح و ولوم پروفایل با هم جمع شوند.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-brass px-4 text-sm font-semibold text-brass-ink disabled:opacity-60"
          onClick={() => {
            const token = ++generation.current;
            pinned.current = false;
            setSelected(null);
            void runScan(scope, token);
          }}
          disabled={phase === "scan"}
        >
          <RefreshCw className={phase === "scan" ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          اسکن دوباره
        </button>
      </header>

      <section className="mt-4 grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2">
        <Rule
          tone="buy"
          title="سیگنال خرید"
          body="پولبک ریورسال روی پایین‌ترین سوینگ لو، بعد از اصلاح، با ولوم پروفایل بالاتر از میانگین و حجم کندل بالا. حد ضرر همان سوینگ لو است و حد سود بالاترین سوینگ های."
        />
        <Rule
          tone="sell"
          title="سیگنال فروش"
          body="پولبک ریورسال روی بالاترین سوینگ های، بعد از اصلاح، با ولوم پروفایل و حجم بالا. حد ضرر همان سوینگ های است و حد سود پایین‌ترین سوینگ لو."
        />
      </section>

      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SCOPES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={scope === item.id}
              className={chip(scope === item.id)}
              onClick={() => setScope(item.id)}
            >
              {item.label}
            </button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
          {SIDES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={side === item.id}
              className={chip(side === item.id)}
              onClick={() => setSide(item.id)}
            >
              {item.label}
            </button>
          ))}
          <label className="relative ms-auto min-w-0 flex-1 sm:max-w-56">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="نماد، مثل BTC"
              className="h-11 w-full rounded-lg border border-line bg-bg ps-10 pe-3 text-sm text-fg outline-none placeholder:text-muted focus:border-brass"
              aria-label="جستجوی نماد"
            />
          </label>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-raised" aria-hidden="true">
          <div className="h-full bg-brass transition-[width] duration-200" style={{ width: `${phase === "ready" ? 100 : pct}%` }} />
        </div>
        <p className="text-sm text-muted" aria-live="polite">
          {phase === "error"
            ? error
            : phase === "scan"
              ? `در حال خواندن ${progress.label} · ${progress.done} از ${progress.total || "…"}`
              : `${progress.done} بررسی تمام شد`}
          <span className="mx-2 text-line">/</span>
          <span className="text-buy">{buyCount} خرید</span>
          <span className="mx-2 text-line">/</span>
          <span className="text-sell">{sellCount} فروش</span>
          {failed ? <span className="ms-2">/ {failed} نماد بدون داده</span> : null}
        </p>
      </div>

      {phase === "error" && rows.length === 0 ? (
        <p className="mt-8 rounded-lg border border-line bg-surface px-4 py-6 text-sm text-sell">{error}</p>
      ) : (
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          <section className="flex min-w-0 flex-col gap-3">
            <h2 className="text-sm font-semibold text-fg">سیگنال‌های کامل</h2>
            {filtered.signals.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line px-4 py-6 text-sm text-muted">
                {phase === "scan"
                  ? "هنوز سیگنال کاملی پیدا نشده. اسکن ادامه دارد."
                  : "در این پنجره هیچ نمادی هر هفت شرط را با هم ندارد. ستاپ‌های ناقص پایین‌ترند و سیگنال حساب نمی‌شوند."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {filtered.signals.map((item) => (
                  <li key={itemKey(item)}>
                    <SignalButton
                      item={item}
                      active={itemKey(item) === selected}
                      kind="signal"
                      onSelect={() => {
                        pinned.current = true;
                        setSelected(itemKey(item));
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-fg">نزدیک به ستاپ</h2>
              <button type="button" className="h-10 px-2 text-sm text-brass" onClick={() => setShowNear((value) => !value)}>
                {showNear ? "بستن" : `نمایش ${filtered.near.length}`}
              </button>
            </div>
            {showNear ? (
              filtered.near.length === 0 ? (
                <p className="text-sm text-muted">مورد نزدیکی با این فیلتر نیست.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {nearShown.map((item) => (
                    <li key={itemKey(item)}>
                      <SignalButton
                        item={item}
                        active={itemKey(item) === selected}
                        kind="near"
                        onSelect={() => {
                          pinned.current = true;
                          setSelected(itemKey(item));
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </section>

          <aside className="min-w-0 lg:sticky lg:top-4 lg:max-h-screen lg:overflow-auto">
            {active ? <Detail item={active} /> : <p className="rounded-lg border border-line bg-surface px-4 py-8 text-sm text-muted">با رسیدن اولین نتیجه، نمودار و چک‌لیست اینجا باز می‌شود.</p>}
          </aside>
        </div>
      )}

      <footer className="mt-8 text-xs leading-6 text-muted">
        تایم‌فریم‌ها ۳۰ دقیقه، ۱ ساعت و ۴ ساعت است. داده از بازار اسپات OKX می‌آید و روی Vercel بدون کلید API کار
        می‌کند. این صفحه سیگنال آموزشی است و توصیه خرید یا فروش نیست.
      </footer>
    </main>
  );
}

function chip(on: boolean): string {
  return on
    ? "h-11 rounded-lg bg-brass px-3 text-sm font-semibold text-brass-ink"
    : "h-11 rounded-lg border border-line bg-surface px-3 text-sm text-fg";
}

function Rule({ tone, title, body }: { tone: "buy" | "sell"; title: string; body: string }) {
  return (
    <div>
      <h2 className={tone === "buy" ? "text-sm font-semibold text-buy" : "text-sm font-semibold text-sell"}>{title}</h2>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </div>
  );
}

function SignalButton({
  item,
  active,
  kind,
  onSelect,
}: {
  item: Item;
  active: boolean;
  kind: "signal" | "near";
  onSelect: () => void;
}) {
  const { setup, row } = item;
  const buy = setup.side === "buy";
  return (
    <button
      type="button"
      onClick={onSelect}
      className={
        active
          ? "flex w-full flex-col gap-2 rounded-lg border border-brass bg-raised px-3 py-3 text-right"
          : "flex w-full flex-col gap-2 rounded-lg border border-line bg-surface px-3 py-3 text-right"
      }
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className={buy ? "rounded-md bg-buy px-2 py-1 text-xs font-semibold text-bg" : "rounded-md bg-sell px-2 py-1 text-xs font-semibold text-bg"}>
          {buy ? "خرید" : "فروش"}
        </span>
        <span className="text-base font-semibold text-fg">{row.base}</span>
        <span className="text-xs text-muted">USDT</span>
        <span className="rounded-md border border-line px-2 py-1 text-xs text-muted">{BAR_LABEL[row.bar]}</span>
        {kind === "near" ? (
          <span className="rounded-md bg-raised px-2 py-1 text-xs text-brass">{setup.score}/7 ناقص</span>
        ) : (
          <span className="text-xs text-brass">کامل</span>
        )}
        <span className="ms-auto font-mono text-sm text-fg" dir="ltr">
          {formatPrice(row.last)}
        </span>
      </span>
      <span className="grid grid-cols-2 gap-2 text-xs text-muted sm:grid-cols-4">
        <Metric label="ورود" value={formatPrice(setup.entry)} />
        <Metric label="حد ضرر" value={formatPrice(setup.stop)} />
        <Metric label="حد سود" value={formatPrice(setup.takeProfit)} />
        <Metric label="R:R" value={formatRatio(setup.rr)} />
      </span>
    </button>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span>{label}</span>
      <span className="font-mono text-sm text-fg" dir="ltr">
        {value}
      </span>
    </span>
  );
}

function Detail({ item }: { item: Item }) {
  const { row, setup } = item;
  const when = setup.signalIndex >= 0 ? row.candles[setup.signalIndex]?.t : undefined;
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <div>
          <h2 className="text-xl font-semibold text-fg">
            {row.base}
            <span className="ms-2 text-sm font-normal text-muted">/ USDT · {BAR_LABEL[row.bar]}</span>
          </h2>
          <p className="text-sm text-muted">
            {setup.pass ? "هر هفت شرط برقرار است." : "ستاپ ناقص است و سیگنال نهایی نیست."}
            {when ? ` کندل سیگنال: ${formatWhen(when)}` : ""}
          </p>
        </div>
        <p className={row.changePct >= 0 ? "font-mono text-sm text-buy" : "font-mono text-sm text-sell"} dir="ltr">
          {formatPct(row.changePct)}
        </p>
      </div>
      <div dir="ltr">
        <SetupChart base={row.base} candles={row.candles} profile={row.profile} setup={setup} />
      </div>
      <dl className="grid grid-cols-2 gap-3 px-1">
        <Level label="ورود" value={formatPrice(setup.entry)} />
        <Level label="قیمت فعلی" value={formatPrice(row.last)} />
        <Level label="حد ضرر" value={formatPrice(setup.stop)} hint={setup.side === "buy" ? "پایین‌ترین سوینگ لو" : "بالاترین سوینگ های"} />
        <Level label="حد سود" value={formatPrice(setup.takeProfit)} hint={setup.side === "buy" ? "بالاترین سوینگ های" : "پایین‌ترین سوینگ لو"} />
        <Level label="فاصله ضرر" value={formatPct(setup.riskPct == null ? null : -setup.riskPct)} />
        <Level label="فاصله سود" value={formatPct(setup.rewardPct)} />
        <Level label="ریسک به ریوارد" value={formatRatio(setup.rr)} />
        <Level label="ولوم پروفایل" value={`${setup.vpRatio.toFixed(2)}×`} />
      </dl>
      <ul className="flex flex-col gap-2">
        {setup.checks.map((check) => (
          <li key={check.id} className="rounded-lg border border-line bg-bg px-3 py-2">
            <p className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-fg">{check.label}</span>
              <span className={check.pass ? "text-buy" : "text-sell"}>{check.pass ? "بله" : "خیر"}</span>
            </p>
            <p className="mt-1 text-xs text-muted">{check.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Level({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate font-mono text-sm text-fg" dir="ltr">
        {value}
      </dd>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
