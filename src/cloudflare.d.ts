/** Bindings and secrets of the Worker, as the form endpoints read them. */
declare module "cloudflare:workers" {
  export const env: import("./server/forms").FormEnv;
}
