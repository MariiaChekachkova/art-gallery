/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Cleveland Museum of Art Open Access API. Defaults to the public API. */
  readonly VITE_CMA_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
