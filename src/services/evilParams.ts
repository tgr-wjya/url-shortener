import { generateCode } from "./codeGen";

export interface TrackingParam {
  key: string;
  value: string;
}

const CORPORATE_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "gclid",
  "msclkid",
  "mc_eid",
] as const;

const CORPORATE_VALUES = [
  "dark_web",
  "suspicious",
  "definitely_legit",
  "trust_me",
  "not_a_scam",
  "certified_safe",
] as const;

const SKETCHY_KEYS = [
  "free_money",
  "no_virus",
  "click_here",
  "limited_time",
  "act_now",
  "download_now",
  "claim_prize",
  "urgent_action",
  "verify_account",
] as const;

const SKETCHY_VALUES = ["true", "confirmed", "YES", "NOW", "URGENT"] as const;

function randomInt(maxExclusive: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  let val = 0;
  do {
    crypto.getRandomValues(buf);
    val = buf[0] ?? 0;
  } while (val >= limit);
  return val % maxExclusive;
}

function randomChoice<T>(items: readonly T[]): T {
  const item = items[randomInt(items.length)];
  if (item === undefined) {
    throw new Error("Empty choice array");
  }
  return item;
}

export function generateTrackingParams(count?: number): TrackingParam[] {
  const targetCount = count ?? 45 + randomInt(36); // 45-80 params
  const params: TrackingParam[] = [];

  for (let i = 0; i < targetCount; i++) {
    const kind = randomInt(3);
    if (kind === 0) {
      params.push({
        key: randomChoice(CORPORATE_KEYS),
        value: randomInt(2) === 0 ? generateCode(14) : randomChoice(CORPORATE_VALUES),
      });
    } else if (kind === 1) {
      params.push({
        key: randomChoice(SKETCHY_KEYS),
        value: randomChoice(SKETCHY_VALUES),
      });
    } else {
      params.push({
        key: generateCode(4).toLowerCase(),
        value: generateCode(8),
      });
    }
  }

  for (let i = params.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = params[i];
    const swap = params[j];
    if (tmp && swap) {
      params[i] = swap;
      params[j] = tmp;
    }
  }

  return params;
}

export function buildEvilUrl(origin: string, code: string, paramCount?: number): string {
  const params = generateTrackingParams(paramCount);
  const qs = params
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join("&");
  return `${origin.replace(/\/$/, "")}/evil/${encodeURIComponent(code)}?${qs}`;
}
