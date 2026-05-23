export const logger = {
  create(code: string, url: string): void {
    console.log(`[CREATE] code=${code} url=${url}`);
  },

  access(code: string, ip: string, userAgent: string): void {
    console.log(`[ACCESS] code=${code} ip=${ip} ua=${userAgent}`);
  },

  rateLimit(ip: string, endpoint: string): void {
    console.log(`[RATELIMIT] ip=${ip} endpoint=${endpoint}`);
  },

  error(message: string): void {
    console.error(`[ERROR] ${message}`);
  },
};
