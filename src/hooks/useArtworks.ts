import { useCallback, useEffect, useState } from 'react'
import { fetchArtworks, type Artwork } from '../api/artworks'

export type ArtworksState =
  | { status: 'loading' }
  | { status: 'success'; artworks: Artwork[] }
  | { status: 'error' }

export function useArtworks() {
  const [state, setState] = useState<ArtworksState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchArtworks(controller.signal)
      .then((artworks) => setState({ status: 'success', artworks }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState({ status: 'error' })
      })

    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { state, retry }
}
