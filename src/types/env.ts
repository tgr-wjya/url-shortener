export interface AppBindings extends Cloudflare.Env {
  API_KEY?: string;
}

export interface AppEnv {
  Bindings: AppBindings;
}
