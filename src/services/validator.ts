export interface ValidationResult {
  valid: boolean;
  error?: string;
  normalizedUrl?: string;
  warnings: string[];
  parsed?: {
    protocol: string;
    hostname: string;
    pathname: string;
    search: string;
    hasPunycode: boolean;
  };
}

const SUSPICIOUS_TLDS = [".tk", ".ml", ".ga", ".cf", ".gq"] as const;

export const RESERVED_SLUGS = new Set([
  "api",
  "evil",
  "docs",
  "health",
  "openapi.json",
  "favicon.svg",
  "robots.txt",
]);

export function validateSlug(slug: string): { valid: boolean; error?: string } {
  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(slug)) {
    return {
      valid: false,
      error: "Slug must be 3-32 characters (letters, digits, hyphens, underscores).",
    };
  }
  if (RESERVED_SLUGS.has(slug.toLowerCase())) {
    return { valid: false, error: `Slug '${slug}' is reserved.` };
  }
  return { valid: true };
}

function isPrivateOrReservedIPv4(hostname: string): boolean {
  const parts = hostname.split(".");
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p))) {
    return false;
  }
  const nums = parts.map((p) => Number.parseInt(p, 10));
  if (nums.some((n) => n < 0 || n > 255)) {
    return true;
  }
  const a = nums[0] ?? -1;
  const b = nums[1] ?? -1;

  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true; // Link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIPv6(hostname: string): boolean {
  if (!hostname.startsWith("[") || !hostname.endsWith("]")) {
    return false;
  }
  const addr = hostname.slice(1, -1).toLowerCase();
  if (addr === "::" || addr === "::1" || addr === "0:0:0:0:0:0:0:1" || addr === "0:0:0:0:0:0:0:0") {
    return true;
  }
  if (addr.startsWith("::ffff:")) return true; // IPv4-mapped IPv6
  if (addr.startsWith("fc") || addr.startsWith("fd")) return true; // Unique local fc00::/7
  if (/^fe[89ab]/.test(addr)) return true; // Link-local fe80::/10
  if (addr.startsWith("ff")) return true; // Multicast
  return false;
}

export function validateUrl(rawInput: string, publicHost = "s.tegarwk.dev"): ValidationResult {
  const input = rawInput.trim();
  if (!input) {
    return { valid: false, error: "URL is required.", warnings: [] };
  }
  if (input.length > 2048) {
    return { valid: false, error: "URL exceeds 2048 characters.", warnings: [] };
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return { valid: false, error: "Invalid URL format.", warnings: [] };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, error: "Only http:// and https:// URLs are allowed.", warnings: [] };
  }

  if (parsed.username !== "" || parsed.password !== "") {
    return { valid: false, error: "Embedded URL credentials are not allowed.", warnings: [] };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname) {
    return { valid: false, error: "URL must include a hostname.", warnings: [] };
  }

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return { valid: false, error: "Local or internal hostnames are not allowed.", warnings: [] };
  }

  if (isPrivateOrReservedIPv4(hostname) || isPrivateOrReservedIPv6(hostname)) {
    return {
      valid: false,
      error: "Private or reserved IP addresses are not allowed.",
      warnings: [],
    };
  }

  // Block bare single-label hostnames (e.g. http://metadata/) unless bracketed IPv6
  if (!hostname.startsWith("[") && !hostname.includes(".")) {
    return { valid: false, error: "Hostname must be a valid public domain.", warnings: [] };
  }

  const normalizedPublicHost = publicHost.toLowerCase();
  if (hostname === normalizedPublicHost || hostname.endsWith(`.${normalizedPublicHost}`)) {
    return {
      valid: false,
      error: "Self-referencing redirect loops are not allowed.",
      warnings: [],
    };
  }

  for (const tld of SUSPICIOUS_TLDS) {
    if (hostname.endsWith(tld)) {
      return { valid: false, error: `Blocked high-abuse TLD (${tld}).`, warnings: [] };
    }
  }

  const warnings: string[] = [];
  if (parsed.protocol === "http:") {
    warnings.push("Destination uses unencrypted HTTP.");
  }

  const hasPunycode = hostname.split(".").some((label) => label.startsWith("xn--"));
  if (hasPunycode) {
    warnings.push("Destination uses punycode (IDN) — inspect carefully for lookalike domains.");
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    warnings,
    parsed: {
      protocol: parsed.protocol,
      hostname,
      pathname: parsed.pathname,
      search: parsed.search,
      hasPunycode,
    },
  };
}
