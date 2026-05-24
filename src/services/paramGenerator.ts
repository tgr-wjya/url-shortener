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
];

const CORPORATE_VALUES = [
  "dark_web",
  "suspicious",
  "definitely_legit",
  "trust_me",
  "not_a_scam",
  "certified_safe",
];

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
];

const SKETCHY_VALUES = ["true", "confirmed", "YES", "NOW", "URGENT"];

function randomChoice<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function randomAlphanumeric(length: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function generateCorporateParam(): TrackingParam {
  const key = randomChoice(CORPORATE_KEYS);
  const useRandom = Math.random() > 0.5;
  const value = useRandom ? randomAlphanumeric(16) : randomChoice(CORPORATE_VALUES);

  return { key, value };
}

export function generateSketchyParam(): TrackingParam {
  const key = randomChoice(SKETCHY_KEYS);
  const value = randomChoice(SKETCHY_VALUES);

  return { key, value };
}

export function generateGibberishParam(): TrackingParam {
  const key = randomAlphanumeric(4);
  const value = randomAlphanumeric(8);

  return { key, value };
}

export function generateTrackingParams(count?: number): TrackingParam[] {
  const targetCount = count ?? Math.floor(Math.random() * 51) + 50; // 50-100
  const params: TrackingParam[] = [];

  const generators = [
    generateCorporateParam,
    generateSketchyParam,
    generateGibberishParam,
  ];

  for (let i = 0; i < targetCount; i++) {
    const generator = randomChoice(generators);
    params.push(generator());
  }

  // Fisher-Yates shuffle
  for (let i = params.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [params[i], params[j]] = [params[j], params[i]];
  }

  return params;
}
