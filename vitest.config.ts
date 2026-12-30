import path from "node:path";
import { defineWorkersConfig, readD1Migrations } from "@cloudflare/vitest-pool-workers/config";

export default defineWorkersConfig(async () => {
  const migrationsPath = path.join(import.meta.dirname, "migrations");
  const migrations = await readD1Migrations(migrationsPath);

  return {
    test: {
      poolOptions: {
        workers: {
          wrangler: { configPath: "./wrangler.jsonc" },
          miniflare: {
            bindings: {
              API_KEY: "test-secret-api-key-for-vitest",
              PUBLIC_HOST: "s.tegarwk.dev",
              TEST_MIGRATIONS: migrations,
            },
          },
        },
      },
    },
  };
});
