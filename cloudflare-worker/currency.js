// Shows prices in the visitor's own currency. Prices are set in Philippine pesos (PHP);
// the visitor's country comes from Cloudflare (request.cf.country, nothing is stored) and
// today's exchange rate comes from a free public rate feed, cached for a few hours.
// If anything is missing the prices simply stay in pesos.

const EUR = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AD MC SM VA ME XK".split(" ");
const MAP = {
  PH: "PHP", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", KR: "KRW", CN: "CNY", HK: "HKD", TW: "TWD",
  SG: "SGD", MY: "MYR", TH: "THB", ID: "IDR", VN: "VND", IN: "INR", PK: "PKR", BD: "BDT", LK: "LKR", NP: "NPR",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", IL: "ILS", TR: "TRY", EG: "EGP", ZA: "ZAR",
  NG: "NGN", KE: "KES", GH: "GHS", MA: "MAD", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK",
  HU: "HUF", RO: "RON", BG: "BGN", UA: "UAH", RU: "RUB", BR: "BRL", MX: "MXN", AR: "ARS", CL: "CLP", CO: "COP",
  PE: "PEN", UY: "UYU", IS: "ISK", KZ: "KZT", GE: "GEL", JO: "JOD", LB: "LBP", TN: "TND", DZ: "DZD", ET: "ETB",
  TZ: "TZS", UG: "UGX", MM: "MMK", KH: "KHR", LA: "LAK", MN: "MNT", BN: "BND", MO: "MOP",
};
for (const c of EUR) MAP[c] = "EUR";

export const currencyForCountry = (country) => MAP[String(country || "").toUpperCase()] || "";

const TTL_MS = 6 * 60 * 60 * 1000;
let memo = null; // { at, rates }

async function loadRates() {
  if (memo && Date.now() - memo.at < TTL_MS) return memo.rates;
  const res = await fetch("https://open.er-api.com/v6/latest/PHP", { headers: { Accept: "application/json" }, cf: { cacheTtl: 21600, cacheEverything: true } });
  if (!res.ok) throw new Error("rates " + res.status);
  const d = await res.json();
  if (d.result !== "success" || !d.rates || typeof d.rates !== "object") throw new Error("rates payload");
  memo = { at: Date.now(), rates: d.rates };
  return memo.rates;
}

/** {country, currency, rate (1 PHP in that currency), asOf} or null when the prices should stay in pesos. */
export async function localPricing(request) {
  try {
    const country = String(request?.cf?.country || "").toUpperCase();
    const currency = currencyForCountry(country);
    if (!currency || currency === "PHP") return null;
    const rates = await loadRates();
    const rate = Number(rates[currency]);
    if (!Number.isFinite(rate) || rate <= 0) return null;
    return { country, currency, rate, asOf: new Date(memo.at).toISOString() };
  } catch {
    return null;
  }
}
