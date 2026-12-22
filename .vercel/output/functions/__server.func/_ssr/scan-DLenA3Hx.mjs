import { a as object, n as array, o as string, t as _enum } from "../_libs/zod.mjs";
import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/scan-DLenA3Hx.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var FRACTAL = 2;
var BIN_COUNT = 24;
var VP_MIN = 1;
var VOL_MIN = 1.15;
function clamp(n, lo, hi) {
	return Math.min(hi, Math.max(lo, n));
}
function mean(values) {
	if (!values.length) return 0;
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}
function atr(candles) {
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
function buildProfile(candles) {
	const rangeHigh = Math.max(...candles.map((c) => c.h));
	const rangeLow = Math.min(...candles.map((c) => c.l));
	const span = Math.max(rangeHigh - rangeLow, Math.abs(rangeLow) * 1e-8, 1e-12);
	const volumes = Array.from({ length: BIN_COUNT }, () => 0);
	for (const candle of candles) {
		let start = Math.floor((candle.l - rangeLow) / span * BIN_COUNT);
		let end = Math.floor((candle.h - rangeLow) / span * BIN_COUNT);
		start = clamp(start, 0, 23);
		end = clamp(end, 0, 23);
		if (end < start) {
			const swap = start;
			start = end;
			end = swap;
		}
		const piece = candle.v / (end - start + 1);
		for (let bin = start; bin <= end; bin++) volumes[bin] = (volumes[bin] ?? 0) + piece;
	}
	return {
		bins: volumes.map((volume, index) => ({
			low: rangeLow + span * index / BIN_COUNT,
			high: rangeLow + span * (index + 1) / BIN_COUNT,
			volume
		})),
		mean: mean(volumes)
	};
}
function vpRatioAt(bins, binMean, price) {
	if (binMean <= 0 || !bins.length) return 0;
	const rangeLow = bins[0]?.low ?? price;
	const rangeHigh = bins[bins.length - 1]?.high ?? price;
	const span = Math.max(rangeHigh - rangeLow, 1e-12);
	const index = clamp(Math.floor((price - rangeLow) / span * bins.length), 0, bins.length - 1);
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
function swingIndexes(candles) {
	const highs = [];
	const lows = [];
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
	return {
		highs,
		lows
	};
}
function isReversal(side, candles, index, level) {
	const candle = candles[index];
	const prev = candles[index - 1];
	if (!candle || !prev) return false;
	const range = Math.max(candle.h - candle.l, Math.abs(level) * 1e-8);
	const body = Math.abs(candle.c - candle.o);
	const lower = Math.min(candle.o, candle.c) - candle.l;
	const upper = candle.h - Math.max(candle.o, candle.c);
	if (side === "buy") {
		const closeHeld = candle.c > level && candle.c >= candle.l + range * .55;
		const pin = lower >= range * .4 && upper <= range * .35 && closeHeld;
		const bull = candle.c > candle.o && candle.c > level && upper < range * .6 && (lower >= body * .7 || candle.c > prev.h);
		return pin || bull;
	}
	const closeHeld = candle.c < level && candle.c <= candle.h - range * .55;
	const pin = upper >= range * .4 && lower <= range * .35 && closeHeld;
	const bear = candle.c < candle.o && candle.c < level && lower < range * .6 && (upper >= body * .7 || candle.c < prev.l);
	return pin || bear;
}
function emptySetup(side, last) {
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
		volumeRatio: 0
	};
}
function evaluateSide(side, candles, highs, lows, bins, binMean, atrValue) {
	const last = candles[candles.length - 1];
	if (!last) return emptySetup(side, 0);
	if (!highs.length || !lows.length) {
		const setup = emptySetup(side, last.c);
		setup.checks = [{
			id: "swing",
			label: "سوینگ معتبر",
			pass: false,
			detail: "در ۶۰ کندل آخر سوینگ های و سوینگ لوِ کامل پیدا نشد."
		}];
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
	const away = after.length ? side === "buy" ? Math.max(...after.map((c) => c.h)) - level : level - Math.min(...after.map((c) => c.l)) : 0;
	const corrMin = Math.max(atrValue, Math.abs(level) * .005);
	const corrected = after.length >= 3 && away >= corrMin;
	const tol = Math.max(atrValue * .45, Math.abs(level) * .0018);
	const searchFrom = Math.max(swingIndex + 2, candles.length - 3);
	let signalIndex = -1;
	for (let i = candles.length - 1; i >= searchFrom; i--) {
		const candle = candles[i];
		if (!candle) continue;
		if ((side === "buy" ? candle.l <= level + tol && candle.l >= level - tol * 1.6 : candle.h >= level - tol && candle.h <= level + tol * 1.6) && isReversal(side, candles, i, level)) {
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
	if (signalIndex >= 0) for (let i = signalIndex; i < candles.length; i++) {
		const candle = candles[i];
		if (!candle) continue;
		if (side === "buy" && candle.c < swingLow) alive = false;
		if (side === "sell" && candle.c > swingHigh) alive = false;
	}
	const signal = signalIndex >= 0 ? candles[signalIndex] : last;
	const avgVol = mean(candles.slice(Math.max(0, (signalIndex >= 0 ? signalIndex : candles.length - 1) - 20), signalIndex >= 0 ? signalIndex : candles.length - 1).map((c) => c.v));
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
	const checks = [
		{
			id: "swing",
			label: side === "buy" ? "پایین‌ترین سوینگ لو" : "بالاترین سوینگ های",
			pass: swingMature,
			detail: swingMature ? `سطح ${side === "buy" ? "کف" : "سقف"} سوینگ ${candles.length - 1 - swingIndex} کندل قبل ثبت شده.` : "سوینگ خیلی تازه است و هنوز جا برای اصلاح و پولبک ندارد."
		},
		{
			id: "correction",
			label: "اصلاح قیمت",
			pass: corrected,
			detail: corrected ? `قیمت بعد از سوینگ ${(away / Math.abs(level) * 100).toFixed(2)}٪ فاصله گرفت.` : `فاصله بعد از سوینگ ${(away / Math.abs(level || 1) * 100).toFixed(2)}٪ است؛ برای اصلاح کافی نیست.`
		},
		{
			id: "pullback",
			label: "پولبک به سوینگ",
			pass: touched || signalIndex >= 0,
			detail: touched || signalIndex >= 0 ? "یکی از سه کندل آخر به ناحیه سوینگ برگشته است." : "قیمت هنوز به ناحیه سوینگ پولبک نزده."
		},
		{
			id: "reversal",
			label: "کندل ریورسال",
			pass: signalIndex >= 0 && alive,
			detail: signalIndex < 0 ? "کندل برگشتیِ تأییدشده در ناحیه سوینگ نیست." : alive ? "ریورسال ثبت شد و کندل‌های بعد حد ضرر را نشکسته‌اند." : "ریورسال بود، ولی بعد از آن قیمت حد ضرر را بسته است."
		},
		{
			id: "profile",
			label: "ولوم پروفایل",
			pass: vpRatio >= VP_MIN,
			detail: `حجم ناحیه سوینگ ${vpRatio.toFixed(2)} برابر میانگین پروفایل ۶۰ کندل است.`
		},
		{
			id: "volume",
			label: "حجم کندل سیگنال",
			pass: signalIndex >= 0 && volumeRatio >= VOL_MIN,
			detail: signalIndex < 0 ? "بدون کندل ریورسال، حجم سیگنال سنجیده نمی‌شود." : `حجم کندل ریورسال ${volumeRatio.toFixed(2)} برابر میانگین ۲۰ کندل قبل است.`
		},
		{
			id: "geometry",
			label: side === "buy" ? "حد ضرر کف، حد سود سقف" : "حد ضرر سقف، حد سود کف",
			pass: geometry,
			detail: geometry ? "ورود بین سوینگ لو و سوینگ های نشسته؛ هر دو حد در سمت درست معامله‌اند." : "با این ورود، حد سود یا حد ضرر در سمت اشتباه قیمت است."
		}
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
		riskPct: geometry ? risk / entry * 100 : null,
		rewardPct: geometry ? reward / entry * 100 : null,
		swingHigh,
		swingLow,
		swingIndex,
		signalIndex,
		vpRatio,
		volumeRatio
	};
}
function analyzeCandles(candles) {
	const last = candles[candles.length - 1];
	const first = candles[0];
	const changePct = first && last && first.o ? (last.c - first.o) / first.o * 100 : 0;
	if (candles.length < 40 || !last) return {
		profile: [],
		buy: emptySetup("buy", last?.c ?? 0),
		sell: emptySetup("sell", last?.c ?? 0),
		changePct
	};
	const { bins, mean: binMean } = buildProfile(candles);
	const swings = swingIndexes(candles);
	const atrValue = atr(candles);
	return {
		profile: bins,
		buy: evaluateSide("buy", candles, swings.highs, swings.lows, bins, binMean, atrValue),
		sell: evaluateSide("sell", candles, swings.highs, swings.lows, bins, binMean, atrValue),
		changePct
	};
}
/** Reputation-ordered bases. The scanner keeps those listed on OKX as USDT spot, then fills to 100. */
var MAJORS = [
	"BTC",
	"ETH",
	"BNB",
	"SOL",
	"XRP",
	"DOGE",
	"ADA",
	"TRX",
	"AVAX",
	"TON",
	"SHIB",
	"LINK",
	"DOT",
	"BCH",
	"LTC",
	"UNI",
	"NEAR",
	"APT",
	"ICP",
	"ETC",
	"ATOM",
	"FIL",
	"RENDER",
	"HBAR",
	"XLM",
	"VET",
	"AAVE",
	"ARB",
	"OP",
	"INJ",
	"SUI",
	"TAO",
	"TIA",
	"SEI",
	"STX",
	"IMX",
	"GRT",
	"MKR",
	"RUNE",
	"THETA",
	"ALGO",
	"EGLD",
	"XTZ",
	"EOS",
	"SAND",
	"MANA",
	"AXS",
	"APE",
	"SNX",
	"CRV",
	"LDO",
	"PENDLE",
	"FET",
	"WLD",
	"JUP",
	"PYTH",
	"ONDO",
	"ENA",
	"WIF",
	"BONK",
	"PEPE",
	"FLOKI",
	"ORDI",
	"STRK",
	"ZK",
	"AR",
	"MINA",
	"KAS",
	"GALA",
	"CHZ",
	"ENS",
	"COMP",
	"YFI",
	"SUSHI",
	"1INCH",
	"DYDX",
	"BLUR",
	"CFX",
	"ROSE",
	"IOTA",
	"QNT",
	"CAKE",
	"LRC",
	"ZRX",
	"BAT",
	"ENJ",
	"ZEC",
	"DASH",
	"KSM",
	"WOO",
	"POL",
	"NEO",
	"GMT",
	"JTO",
	"W",
	"NOT",
	"PEOPLE",
	"TURBO",
	"BOME",
	"ETHFI",
	"EIGEN",
	"HYPE",
	"PENGU",
	"VIRTUAL",
	"ZRO",
	"RAY",
	"GMX",
	"LPT",
	"API3",
	"SSV",
	"ANKR",
	"CELO",
	"QTUM",
	"ICX",
	"ZEN",
	"MASK",
	"ACH",
	"MEME",
	"AERO",
	"MORPHO",
	"JASMY",
	"FLUX",
	"KAVA",
	"ONE",
	"SKL",
	"STORJ",
	"GLM",
	"CVX",
	"RSR",
	"YGG",
	"SUPER",
	"ILV",
	"PIXEL",
	"PORTAL",
	"ALT",
	"SAGA",
	"METIS",
	"ASTR",
	"GLMR",
	"MOVR",
	"CKB",
	"SC",
	"DGB",
	"RVN",
	"XEC",
	"XDC",
	"BERA",
	"KAIA",
	"S",
	"MOVE",
	"BIO",
	"ME",
	"USUAL",
	"GRASS",
	"ACT",
	"PNUT",
	"NEIRO",
	"POPCAT",
	"MEW",
	"TRUMP",
	"MELANIA",
	"SPX",
	"FARTCOIN",
	"AI16Z",
	"GOAT",
	"ZETA",
	"MANTA",
	"DYM",
	"PIXEL",
	"BB",
	"IO",
	"LISTA",
	"DOGS",
	"HMSTR",
	"CATI",
	"SATS",
	"RATS",
	"CORE",
	"ORDI",
	"WLD",
	"TNSR",
	"DRIFT",
	"JUP",
	"PYTH",
	"ONDO"
];
var STABLES = /* @__PURE__ */ new Set([
	"USDT",
	"USDC",
	"DAI",
	"FDUSD",
	"TUSD",
	"USDE",
	"USDD",
	"PYUSD",
	"USDP",
	"USD1",
	"RLUSD",
	"USTC",
	"USDG",
	"USDS",
	"AEUR",
	"EURS",
	"FRAX",
	"GUSD",
	"EUR",
	"USD",
	"USDR",
	"EURC",
	"EURT"
]);
var WRAPPED = /* @__PURE__ */ new Set([
	"STETH",
	"BETH",
	"WBTC",
	"WETH",
	"WEETH",
	"JITOSOL",
	"OKSOL",
	"CBETH",
	"RETH",
	"METH",
	"WSTETH",
	"MSOL",
	"JUPSOL",
	"BNSOL",
	"LBTC",
	"WBETH",
	"CMETH"
]);
var COMMODITY = /* @__PURE__ */ new Set(["PAXG", "XAUT"]);
var CRYPTO_X = /* @__PURE__ */ new Set([
	"XRP",
	"XLM",
	"XMR",
	"XTZ",
	"XEC",
	"XDC",
	"XCN",
	"XEM",
	"XYO",
	"XCH",
	"XNO"
]);
function isTradableBase(base) {
	if (!base || STABLES.has(base) || WRAPPED.has(base) || COMMODITY.has(base)) return false;
	if (/(UP|DOWN|[0-9][LS])$/.test(base)) return false;
	if (base.startsWith("X") && base.length >= 4 && !CRYPTO_X.has(base)) return false;
	return true;
}
var UNIVERSE_TTL = 3e5;
var CANDLE_TTL = 45e3;
var OKX = "https://www.okx.com/api/v5/market";
var universeCache = null;
var candleCache = /* @__PURE__ */ new Map();
async function loadUniverse() {
	if (universeCache && Date.now() - universeCache.at < UNIVERSE_TTL) return universeCache.rows;
	const response = await fetch(`${OKX}/tickers?instType=SPOT`, {
		signal: AbortSignal.timeout(12e3),
		headers: { accept: "application/json" }
	});
	if (!response.ok) throw new Error("فهرست بازار در دسترس نیست");
	const payload = await response.json();
	const byBase = /* @__PURE__ */ new Map();
	for (const ticker of payload.data ?? []) {
		const instId = ticker.instId ?? "";
		if (!instId.endsWith("-USDT")) continue;
		const base = instId.slice(0, -5);
		if (!isTradableBase(base)) continue;
		const baseVol = Number(ticker.volCcy24h);
		if (!Number.isFinite(last) || last <= 0) continue;
		byBase.set(base, {
			instId,
			base,
			last,
			quoteVol: Number.isFinite(baseVol) ? baseVol : 0
		});
	}
	const picked = [];
	const seen = /* @__PURE__ */ new Set();
	for (const base of MAJORS) {
		const row = byBase.get(base);
		if (!row || seen.has(base)) continue;
		picked.push(row);
		seen.add(base);
		if (picked.length === 100) break;
	}
	if (picked.length < 100) {
		const rest = [...byBase.values()].filter((row) => !seen.has(row.base)).sort((a, b) => b.quoteVol - a.quoteVol);
		for (const row of rest) {
			picked.push(row);
			if (picked.length === 100) break;
		}
	}
	universeCache = {
		at: Date.now(),
		rows: picked
	};
	return picked;
}
function parseCandles(rows) {
	const candles = [];
	for (const row of rows) {
		if (row[8] !== "1") continue;
		const candle = {
			t: Number(row[0]),
			o: Number(row[1]),
			h: Number(row[2]),
			l: Number(row[3]),
			c: Number(row[4]),
			v: Number(row[5])
		};
		if ([
			candle.t,
			candle.o,
			candle.h,
			candle.l,
			candle.c,
			candle.v
		].every(Number.isFinite)) candles.push(candle);
	}
	candles.reverse();
	return candles;
}
async function loadCandles(instId, bar) {
	const key = `${instId}:${bar}`;
	const cached = candleCache.get(key);
	if (cached && Date.now() - cached.at < CANDLE_TTL) return cached.candles;
	const url = `${OKX}/candles?instId=${encodeURIComponent(instId)}&bar=${encodeURIComponent(bar)}&limit=60`;
	const response = await fetch(url, {
		signal: AbortSignal.timeout(12e3),
		headers: { accept: "application/json" }
	});
	if (!response.ok) throw new Error("کندل دریافت نشد");
	const payload = await response.json();
	if (payload.code && payload.code !== "0") throw new Error(payload.msg || "کندل نامعتبر");
	const candles = parseCandles(payload.data ?? []);
	candleCache.set(key, {
		at: Date.now(),
		candles
	});
	return candles;
}
function failedRow(instId, bar, message) {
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
		sell: null
	};
}
async function scanOne(instId, bar) {
	const candles = await loadCandles(instId, bar);
	const base = instId.replace(/-USDT$/, "");
	if (candles.length < 40) return failedRow(instId, bar, "کندل بسته‌شده کافی نیست");
	const analyzed = analyzeCandles(candles);
	return {
		instId,
		base,
		bar,
		ok: true,
		last: candles[candles.length - 1]?.c ?? 0,
		changePct: analyzed.changePct,
		candles,
		profile: analyzed.profile,
		buy: analyzed.buy,
		sell: analyzed.sell
	};
}
var getUniverse_createServerFn_handler = createServerRpc({
	id: "94039fcad27aec9eee06e3e638107c7d3fdb143ba43fdb03aa3024fa54f872a3",
	name: "getUniverse",
	filename: "src/lib/market/scan.ts"
}, (opts) => getUniverse.__executeServer(opts));
var getUniverse = createServerFn({ method: "GET" }).handler(getUniverse_createServerFn_handler, async () => loadUniverse());
var scanInput = object({
	instIds: array(string().regex(/^[A-Z0-9]{1,20}-USDT$/)).min(1).max(8),
	bar: _enum([
		"30m",
		"1H",
		"4H"
	])
});
var scanBatch_createServerFn_handler = createServerRpc({
	id: "4d443622fcf60b87056d53583df96696e9796f1998ac933048027b94caf55d95",
	name: "scanBatch",
	filename: "src/lib/market/scan.ts"
}, (opts) => scanBatch.__executeServer(opts));
var scanBatch = createServerFn({ method: "POST" }).validator(scanInput).handler(scanBatch_createServerFn_handler, async ({ data }) => {
	return await Promise.all(data.instIds.map(async (instId) => {
		try {
			return await scanOne(instId, data.bar);
		} catch (error) {
			const message = error instanceof Error ? error.message : "خطای بازار";
			return failedRow(instId, data.bar, message);
		}
	}));
});
export { getUniverse_createServerFn_handler, scanBatch_createServerFn_handler };
