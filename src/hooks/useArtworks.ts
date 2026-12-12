import { useCallback, useEffect, useState } from "react";
import { fetchArtworks, type Artwork } from "../api/artworks";

export type ArtworksState =
  | { status: "loading" }
  | { status: "success"; artworks: Artwork[] }
  | { status: "error" };
type SettledState = Exclude<ArtworksState, { status: "loading" }>;

/** A result together with the request it belongs to. */
interface StoredResult {
  key: string;
  state: SettledState;
}

/**
 * @param query    keyword; empty loads the catalog
 * @param searchId must change with every new query, so that each request has its own key
 */
export function useArtworks(query = "", searchId = 0) {
  const [result, setResult] = useState<StoredResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${searchId}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    const requestKey = `${searchId}:${attempt}`;

    fetchArtworks(controller.signal, query)
      .then((artworks) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, state: { status: "success", artworks } });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setResult({ key: requestKey, state: { status: "error" } });
      });

    return () => controller.abort();
  }, [query, searchId, attempt]);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  // A result for another search or attempt is stale: the current request is still loading.
  const state: ArtworksState =
    result?.key === key ? result.state : { status: "loading" };

  return { state, retry };
}
