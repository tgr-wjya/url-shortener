interface ValidationResult {
  valid: boolean;
  error?: string;
}

const SUSPICIOUS_TLDS = [".tk", ".ml", ".ga", ".cf", ".gq"];

export function validateUrl(url: string): ValidationResult {
  // Check length
  if (url.length > 2048) {
    return { valid: false, error: "URL exceeds 2048 characters" };
  }

  // Check protocol
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return { valid: false, error: "URL must start with http:// or https://" };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  // Check localhost
  if (hostname === "localhost") {
    return { valid: false, error: "localhost URLs are not allowed" };
  }

  // Check private IPs (including localhost IPs)
  if (
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname.startsWith("10.") ||
    hostname.startsWith("192.168.") ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname)
  ) {
    return { valid: false, error: "private IP addresses are not allowed" };
  }

  // Check suspicious TLDs
  for (const tld of SUSPICIOUS_TLDS) {
    if (hostname.endsWith(tld)) {
      return { valid: false, error: "suspicious TLD not allowed" };
    }
  }

  return { valid: true };
}
