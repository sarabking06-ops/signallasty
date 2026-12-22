import { r as __toESM } from "../_runtime.mjs";
import { Gt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as Search, r as RefreshCw } from "../_libs/lucide-react.mjs";
import { a as object, n as array, o as string, t as _enum } from "../_libs/zod.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-CJK3TGx2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function formatPrice(n) {
	if (!Number.isFinite(n)) return "—";
	const abs = Math.abs(n);
	if (abs >= 1e3) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
	if (abs >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
	if (abs >= .01) return n.toLocaleString("en-US", { maximumFractionDigits: 5 });
	if (abs >= 1e-4) return n.toLocaleString("en-US", { maximumFractionDigits: 7 });
	return n.toPrecision(4);
}
function formatPct(n, digits = 2) {
	if (n == null || !Number.isFinite(n)) return "—";
	return `${n > 0 ? "+" : ""}${n.toFixed(digits)}%`;
}
function formatRatio(n) {
	if (n == null || !Number.isFinite(n)) return "—";
	return n.toFixed(2);
}
function formatWhen(ts) {
	if (!Number.isFinite(ts)) return "—";
	return new Intl.DateTimeFormat("fa-IR", {
		timeZone: "Asia/Tehran",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(ts));
}
function SetupChart({ base, candles, profile, setup }) {
	if (candles.length < 2) return null;
	const width = 720;
	const height = 380;
	const padTop = 16;
	const plotH = 248;
	const profileW = 72;
	const plotX = 82;
	const plotW = 562;
	const rawLow = Math.min(...candles.map((c) => c.l), setup.stop, setup.takeProfit, setup.entry);
	const rawHigh = Math.max(...candles.map((c) => c.h), setup.stop, setup.takeProfit, setup.entry);
	const pad = Math.max((rawHigh - rawLow) * .08, Math.abs(rawLow) * .002);
	const low = rawLow - pad;
	const high = rawHigh + pad;
	const span = Math.max(high - low, 1e-12);
	const yOf = (price) => padTop + (high - price) / span * plotH;
	const slot = plotW / candles.length;
	const maxVol = Math.max(...candles.map((c) => c.v), 1e-12);
	const maxBin = Math.max(...profile.map((bin) => bin.volume), 1e-12);
	const volH = 52;
	const ticks = [
		high - pad * .2,
		(high + low) / 2,
		low + pad * .2
	];
	const level = setup.side === "buy" ? setup.swingLow : setup.swingHigh;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: `0 0 ${width} ${height}`,
		className: "h-auto w-full",
		role: "img",
		"aria-label": `نمودار ${base} با حد ضرر و حد سود سوینگ`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "0",
				y: "0",
				width,
				height,
				fill: "var(--color-bg)",
				rx: "12"
			}),
			profile.map((bin, index) => {
				const y = yOf(bin.high);
				const h = Math.max(2, yOf(bin.low) - y - 1);
				const w = Math.max(2, bin.volume / maxBin * profileW);
				const hot = level >= bin.low && level < bin.high;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: 72 - w,
					y,
					width: w,
					height: h,
					fill: hot ? "var(--color-brass)" : "var(--color-line)",
					opacity: hot ? .95 : .9
				}, index);
			}),
			ticks.map((price) => {
				const y = yOf(price);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: plotX,
					x2: 644,
					y1: y,
					y2: y,
					stroke: "var(--color-line)",
					strokeDasharray: "3 6"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x: 712,
					y: y + 4,
					fill: "var(--color-muted)",
					fontSize: "11",
					textAnchor: "end",
					fontFamily: "IBM Plex Mono, ui-monospace, monospace",
					children: formatPrice(price)
				})] }, price);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceLine, {
				y: yOf(setup.stop),
				x1: plotX,
				x2: 644,
				color: "var(--color-sell)",
				label: "SL"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceLine, {
				y: yOf(setup.takeProfit),
				x1: plotX,
				x2: 644,
				color: "var(--color-buy)",
				label: "TP"
			}),
			setup.signalIndex >= 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceLine, {
				y: yOf(setup.entry),
				x1: plotX,
				x2: 644,
				color: "var(--color-brass)",
				label: "ورود",
				dash: "5 4"
			}) : null,
			candles.map((candle, index) => {
				const x = plotX + index * slot + slot / 2;
				const color = candle.c >= candle.o ? "var(--color-buy)" : "var(--color-sell)";
				const bodyTop = yOf(Math.max(candle.o, candle.c));
				const bodyBot = yOf(Math.min(candle.o, candle.c));
				const bodyH = Math.max(1.4, bodyBot - bodyTop);
				const marked = index === setup.signalIndex;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [
					marked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: x - slot * .42,
						y: padTop,
						width: slot * .84,
						height: plotH,
						fill: "var(--color-brass)",
						opacity: "0.12"
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
						x1: x,
						x2: x,
						y1: yOf(candle.h),
						y2: yOf(candle.l),
						stroke: color,
						strokeWidth: "1.2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: x - Math.max(1.6, slot * .28),
						y: bodyTop,
						width: Math.max(3.2, slot * .56),
						height: bodyH,
						fill: color
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x: x - Math.max(1.6, slot * .28),
						y: 338 - candle.v / maxVol * volH,
						width: Math.max(3.2, slot * .56),
						height: Math.max(1, candle.v / maxVol * volH),
						fill: color,
						opacity: "0.75"
					})
				] }, candle.t);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: plotX,
				y: 372,
				fill: "var(--color-muted)",
				fontSize: "11",
				fontFamily: "Vazirmatn, sans-serif",
				children: "ولوم پروفایل چپ · حجم کندل پایین · کندل هایلایت‌شده سیگنال است"
			})
		]
	});
}
function PriceLine({ y, x1, x2, color, label, dash }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
		x1,
		x2,
		y1: y,
		y2: y,
		stroke: color,
		strokeWidth: "1.3",
		strokeDasharray: dash
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
		x: x1 + 6,
		y: y - 4,
		fill: color,
		fontSize: "11",
		fontFamily: "IBM Plex Mono, ui-monospace, monospace",
		children: label
	})] });
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var getUniverse = createServerFn({ method: "GET" }).handler(createSsrRpc("94039fcad27aec9eee06e3e638107c7d3fdb143ba43fdb03aa3024fa54f872a3"));
var scanInput = object({
	instIds: array(string().regex(/^[A-Z0-9]{1,20}-USDT$/)).min(1).max(8),
	bar: _enum([
		"30m",
		"1H",
		"4H"
	])
});
var scanBatch = createServerFn({ method: "POST" }).validator(scanInput).handler(createSsrRpc("4d443622fcf60b87056d53583df96696e9796f1998ac933048027b94caf55d95"));
var BAR_LABEL = {
	"30m": "۳۰ دقیقه",
	"1H": "۱ ساعت",
	"4H": "۴ ساعت"
};
var SCOPES = [
	{
		id: "all",
		label: "هر سه"
	},
	{
		id: "30m",
		label: "۳۰ دقیقه"
	},
	{
		id: "1H",
		label: "۱ ساعت"
	},
	{
		id: "4H",
		label: "۴ ساعت"
	}
];
var SIDES = [
	{
		id: "all",
		label: "همه"
	},
	{
		id: "buy",
		label: "خرید"
	},
	{
		id: "sell",
		label: "فروش"
	}
];
function barsFor(scope) {
	if (scope === "all") return [
		"1H",
		"30m",
		"4H"
	];
	return [scope];
}
function chunks(items, size) {
	const groups = [];
	for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size));
	return groups;
}
function itemKey(item) {
	return `${item.row.instId}:${item.row.bar}:${item.setup.side}`;
}
function Desk() {
	const [scope, setScope] = (0, import_react.useState)("all");
	const [side, setSide] = (0, import_react.useState)("all");
	const [query, setQuery] = (0, import_react.useState)("");
	const [phase, setPhase] = (0, import_react.useState)("scan");
	const [error, setError] = (0, import_react.useState)("");
	const [rows, setRows] = (0, import_react.useState)([]);
	const [progress, setProgress] = (0, import_react.useState)({
		done: 0,
		total: 0,
		label: "۱ ساعت"
	});
	const [universeCount, setUniverseCount] = (0, import_react.useState)(0);
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [showNear, setShowNear] = (0, import_react.useState)(true);
	const generation = (0, import_react.useRef)(0);
	const pinned = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		const token = ++generation.current;
		pinned.current = false;
		setSelected(null);
		runScan(scope, token);
		return () => {
			generation.current += 1;
		};
	}, [scope]);
	async function runScan(nextScope, token) {
		setPhase("scan");
		setError("");
		setRows([]);
		try {
			const universe = await getUniverse();
			if (token !== generation.current) return;
			setUniverseCount(universe.length);
			const bars = barsFor(nextScope);
			const total = universe.length * bars.length;
			let done = 0;
			const acc = [];
			setProgress({
				done,
				total,
				label: BAR_LABEL[bars[0] ?? "1H"]
			});
			for (const bar of bars) for (const group of chunks(universe, 6)) {
				if (token !== generation.current) return;
				const batch = await scanBatch({ data: {
					instIds: group.map((row) => row.instId),
					bar
				} });
				acc.push(...batch);
				done += group.length;
				setRows(acc.slice());
				setProgress({
					done,
					total,
					label: BAR_LABEL[bar]
				});
			}
			if (token === generation.current) setPhase("ready");
		} catch (err) {
			if (token !== generation.current) return;
			setPhase("error");
			setError(err instanceof Error ? err.message : "اسکن بازار ناموفق بود");
		}
	}
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toUpperCase();
		const signals = [];
		const near = [];
		for (const row of rows) {
			if (!row.ok || !row.buy || !row.sell) continue;
			if (q && !row.base.includes(q) && !row.instId.includes(q)) continue;
			for (const setup of [row.buy, row.sell]) {
				if (side !== "all" && setup.side !== side) continue;
				if (setup.pass) signals.push({
					row,
					setup
				});
				else if (setup.score >= 5) near.push({
					row,
					setup
				});
			}
		}
		signals.sort((a, b) => (b.setup.rr ?? 0) - (a.setup.rr ?? 0));
		near.sort((a, b) => b.setup.score - a.setup.score || b.setup.vpRatio - a.setup.vpRatio);
		return {
			signals,
			near
		};
	}, [
		rows,
		query,
		side
	]);
	(0, import_react.useEffect)(() => {
		if (pinned.current) return;
		const first = filtered.signals[0] ?? filtered.near[0];
		if (first) setSelected(itemKey(first));
	}, [filtered]);
	const active = filtered.signals.find((item) => itemKey(item) === selected) ?? filtered.near.find((item) => itemKey(item) === selected) ?? null;
	const buyCount = filtered.signals.filter((item) => item.setup.side === "buy").length;
	const sellCount = filtered.signals.filter((item) => item.setup.side === "sell").length;
	const failed = rows.filter((row) => !row.ok).length;
	const pct = progress.total ? Math.round(progress.done / progress.total * 100) : 0;
	const nearShown = showNear ? filtered.near.slice(0, 16) : [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pt-5 pb-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-wrap items-end justify-between gap-4 border-b border-brass pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium tracking-widest text-brass",
							children: "SWING DESK"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1 text-3xl font-semibold text-fg",
							children: "سوینگ‌دسک"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 max-w-2xl text-sm text-muted",
							children: [
								"روی ",
								universeCount || "۱۰۰",
								" ارز اسپات، ۶۰ کندل آخر را می‌خواند. خرید فقط روی پایین‌ترین سوینگ لو و فروش فقط روی بالاترین سوینگ های، وقتی پولبک ریورسال، اصلاح و ولوم پروفایل با هم جمع شوند."
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "inline-flex h-11 items-center gap-2 rounded-lg bg-brass px-4 text-sm font-semibold text-brass-ink disabled:opacity-60",
					onClick: () => {
						const token = ++generation.current;
						pinned.current = false;
						setSelected(null);
						runScan(scope, token);
					},
					disabled: phase === "scan",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
						className: phase === "scan" ? "size-4 animate-spin" : "size-4",
						"aria-hidden": "true"
					}), "اسکن دوباره"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-4 grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rule, {
					tone: "buy",
					title: "سیگنال خرید",
					body: "پولبک ریورسال روی پایین‌ترین سوینگ لو، بعد از اصلاح، با ولوم پروفایل بالاتر از میانگین و حجم کندل بالا. حد ضرر همان سوینگ لو است و حد سود بالاترین سوینگ های."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rule, {
					tone: "sell",
					title: "سیگنال فروش",
					body: "پولبک ریورسال روی بالاترین سوینگ های، بعد از اصلاح، با ولوم پروفایل و حجم بالا. حد ضرر همان سوینگ های است و حد سود پایین‌ترین سوینگ لو."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-col gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							SCOPES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": scope === item.id,
								className: chip(scope === item.id),
								onClick: () => setScope(item.id),
								children: item.label
							}, item.id)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mx-1 hidden h-6 w-px bg-line sm:block",
								"aria-hidden": "true"
							}),
							SIDES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": side === item.id,
								className: chip(side === item.id),
								onClick: () => setSide(item.id),
								children: item.label
							}, item.id)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "relative ms-auto min-w-0 flex-1 sm:max-w-56",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
									className: "pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: query,
									onChange: (event) => setQuery(event.target.value),
									placeholder: "نماد، مثل BTC",
									className: "h-11 w-full rounded-lg border border-line bg-bg ps-10 pe-3 text-sm text-fg outline-none placeholder:text-muted focus:border-brass",
									"aria-label": "جستجوی نماد"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-1 overflow-hidden rounded-full bg-raised",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full bg-brass transition-[width] duration-200",
							style: { width: `${phase === "ready" ? 100 : pct}%` }
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted",
						"aria-live": "polite",
						children: [
							phase === "error" ? error : phase === "scan" ? `در حال خواندن ${progress.label} · ${progress.done} از ${progress.total || "…"}` : `${progress.done} بررسی تمام شد`,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mx-2 text-line",
								children: "/"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-buy",
								children: [buyCount, " خرید"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mx-2 text-line",
								children: "/"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-sell",
								children: [sellCount, " فروش"]
							}),
							failed ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ms-2",
								children: [
									"/ ",
									failed,
									" نماد بدون داده"
								]
							}) : null
						]
					})
				]
			}),
			phase === "error" && rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-8 rounded-lg border border-line bg-surface px-4 py-6 text-sm text-sell",
				children: error
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid items-start gap-4 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex min-w-0 flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-fg",
							children: "سیگنال‌های کامل"
						}),
						filtered.signals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-lg border border-dashed border-line px-4 py-6 text-sm text-muted",
							children: phase === "scan" ? "هنوز سیگنال کاملی پیدا نشده. اسکن ادامه دارد." : "در این پنجره هیچ نمادی هر هفت شرط را با هم ندارد. ستاپ‌های ناقص پایین‌ترند و سیگنال حساب نمی‌شوند."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "flex flex-col gap-2",
							children: filtered.signals.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalButton, {
								item,
								active: itemKey(item) === selected,
								kind: "signal",
								onSelect: () => {
									pinned.current = true;
									setSelected(itemKey(item));
								}
							}) }, itemKey(item)))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-fg",
								children: "نزدیک به ستاپ"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-10 px-2 text-sm text-brass",
								onClick: () => setShowNear((value) => !value),
								children: showNear ? "بستن" : `نمایش ${filtered.near.length}`
							})]
						}),
						showNear ? filtered.near.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "مورد نزدیکی با این فیلتر نیست."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "flex flex-col gap-2",
							children: nearShown.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalButton, {
								item,
								active: itemKey(item) === selected,
								kind: "near",
								onSelect: () => {
									pinned.current = true;
									setSelected(itemKey(item));
								}
							}) }, itemKey(item)))
						}) : null
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "min-w-0 lg:sticky lg:top-4 lg:max-h-screen lg:overflow-auto",
					children: active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Detail, { item: active }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-lg border border-line bg-surface px-4 py-8 text-sm text-muted",
						children: "با رسیدن اولین نتیجه، نمودار و چک‌لیست اینجا باز می‌شود."
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "mt-8 text-xs leading-6 text-muted",
				children: "تایم‌فریم‌ها ۳۰ دقیقه، ۱ ساعت و ۴ ساعت است. داده از بازار اسپات OKX می‌آید و روی Vercel بدون کلید API کار می‌کند. این صفحه سیگنال آموزشی است و توصیه خرید یا فروش نیست."
			})
		]
	});
}
function chip(on) {
	return on ? "h-11 rounded-lg bg-brass px-3 text-sm font-semibold text-brass-ink" : "h-11 rounded-lg border border-line bg-surface px-3 text-sm text-fg";
}
function Rule({ tone, title, body }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
		className: tone === "buy" ? "text-sm font-semibold text-buy" : "text-sm font-semibold text-sell",
		children: title
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-1 text-sm text-muted",
		children: body
	})] });
}
function SignalButton({ item, active, kind, onSelect }) {
	const { setup, row } = item;
	const buy = setup.side === "buy";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick: onSelect,
		className: active ? "flex w-full flex-col gap-2 rounded-lg border border-brass bg-raised px-3 py-3 text-right" : "flex w-full flex-col gap-2 rounded-lg border border-line bg-surface px-3 py-3 text-right",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex flex-wrap items-center gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: buy ? "rounded-md bg-buy px-2 py-1 text-xs font-semibold text-bg" : "rounded-md bg-sell px-2 py-1 text-xs font-semibold text-bg",
					children: buy ? "خرید" : "فروش"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-base font-semibold text-fg",
					children: row.base
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted",
					children: "USDT"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "rounded-md border border-line px-2 py-1 text-xs text-muted",
					children: BAR_LABEL[row.bar]
				}),
				kind === "near" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "rounded-md bg-raised px-2 py-1 text-xs text-brass",
					children: [setup.score, "/7 ناقص"]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-brass",
					children: "کامل"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ms-auto font-mono text-sm text-fg",
					dir: "ltr",
					children: formatPrice(row.last)
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "grid grid-cols-2 gap-2 text-xs text-muted sm:grid-cols-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
					label: "ورود",
					value: formatPrice(setup.entry)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
					label: "حد ضرر",
					value: formatPrice(setup.stop)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
					label: "حد سود",
					value: formatPrice(setup.takeProfit)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
					label: "R:R",
					value: formatRatio(setup.rr)
				})
			]
		})]
	});
}
function Metric({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "flex flex-col gap-0.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-mono text-sm text-fg",
			dir: "ltr",
			children: value
		})]
	});
}
function Detail({ item }) {
	const { row, setup } = item;
	const when = setup.signalIndex >= 0 ? row.candles[setup.signalIndex]?.t : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-4 rounded-lg border border-line bg-surface p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-baseline justify-between gap-2 px-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "text-xl font-semibold text-fg",
					children: [row.base, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "ms-2 text-sm font-normal text-muted",
						children: ["/ USDT · ", BAR_LABEL[row.bar]]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted",
					children: [setup.pass ? "هر هفت شرط برقرار است." : "ستاپ ناقص است و سیگنال نهایی نیست.", when ? ` کندل سیگنال: ${formatWhen(when)}` : ""]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: row.changePct >= 0 ? "font-mono text-sm text-buy" : "font-mono text-sm text-sell",
					dir: "ltr",
					children: formatPct(row.changePct)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				dir: "ltr",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SetupChart, {
					base: row.base,
					candles: row.candles,
					profile: row.profile,
					setup
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "grid grid-cols-2 gap-3 px-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "ورود",
						value: formatPrice(setup.entry)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "قیمت فعلی",
						value: formatPrice(row.last)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "حد ضرر",
						value: formatPrice(setup.stop),
						hint: setup.side === "buy" ? "پایین‌ترین سوینگ لو" : "بالاترین سوینگ های"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "حد سود",
						value: formatPrice(setup.takeProfit),
						hint: setup.side === "buy" ? "بالاترین سوینگ های" : "پایین‌ترین سوینگ لو"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "فاصله ضرر",
						value: formatPct(setup.riskPct == null ? null : -setup.riskPct)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "فاصله سود",
						value: formatPct(setup.rewardPct)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "ریسک به ریوارد",
						value: formatRatio(setup.rr)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Level, {
						label: "ولوم پروفایل",
						value: `${setup.vpRatio.toFixed(2)}×`
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-2",
				children: setup.checks.map((check) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-lg border border-line bg-bg px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "flex items-center justify-between gap-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-fg",
							children: check.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: check.pass ? "text-buy" : "text-sell",
							children: check.pass ? "بله" : "خیر"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-muted",
						children: check.detail
					})]
				}, check.id))
			})
		]
	});
}
function Level({ label, value, hint }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
				className: "text-xs text-muted",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
				className: "truncate font-mono text-sm text-fg",
				dir: "ltr",
				children: value
			}),
			hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted",
				children: hint
			}) : null
		]
	});
}
var SplitComponent = Desk;
export { SplitComponent as component };
