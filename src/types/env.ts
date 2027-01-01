export interface AppBindings extends Cloudflare.Env {
  API_KEY?: string;
  SENTRY_DSN?: string;
  SENTRY_ENVIRONMENT?: string;
}

export interface AppEnv {
  Bindings: AppBindings;
}
