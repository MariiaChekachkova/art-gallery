import { useEffect, useRef, useState } from 'react'
import { ARTWORKS_LIMIT, type Artwork } from '../../api/artworks'
import { useArtworks } from '../../hooks/useArtworks'
import { ArtworkCard } from '../ArtworkCard/ArtworkCard'
import { ArtworkModal } from '../ArtworkModal/ArtworkModal'
import { ErrorMessage } from '../ErrorMessage/ErrorMessage'
import { SearchBar } from '../SearchBar/SearchBar'
import { SkeletonCard } from '../SkeletonCard/SkeletonCard'
import styles from './Gallery.module.css'

const SEARCH_DEBOUNCE_MS = 400

/** The query being shown. `id` grows with every new query, so each request gets its own id. */
interface Search {
  id: number
  query: string
}

export function Gallery() {
  const [input, setInput] = useState('')
  const [search, setSearch] = useState<Search>({ id: 0, query: '' })
  const [selected, setSelected] = useState<Artwork | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const { state, retry } = useArtworks(search.query, search.id)

  // Cancel a pending search when the component unmounts.
  useEffect(() => () => clearTimeout(timerRef.current), [])

  const startSearch = (query: string) => {
    setSearch((prev) => (prev.query === query ? prev : { id: prev.id + 1, query }))
  }

  const handleChange = (value: string) => {
    setInput(value)
    clearTimeout(timerRef.current)
    const query = value.trim()
    if (query === '') {
      // An empty field (× button, Esc or deleting the text) shows the catalog at once.
      startSearch('')
      return
    }
    timerRef.current = setTimeout(() => startSearch(query), SEARCH_DEBOUNCE_MS)
  }

  return (
    <>
      <SearchBar value={input} onChange={handleChange} onClear={() => handleChange('')} />
      <GalleryContent state={state} query={search.query} retry={retry} onSelect={setSelected} />
      <ArtworkModal artwork={selected} onClose={() => setSelected(null)} />
    </>
  )
}

interface GalleryContentProps {
  state: ReturnType<typeof useArtworks>['state']
  query: string
  retry: () => void
  onSelect: (artwork: Artwork) => void
}

function GalleryContent({ state, query, retry, onSelect }: GalleryContentProps) {
  if (state.status === 'error') {
    return <ErrorMessage onRetry={retry} />
  }

  if (state.status === 'loading') {
    return (
      <section aria-busy="true" aria-label="Paintings">
        <p className={styles.visuallyHidden} role="status">
          {query ? 'Searching…' : 'Loading collection…'}
        </p>
        <ul className={styles.grid} aria-hidden="true">
          {Array.from({ length: ARTWORKS_LIMIT }, (_, index) => (
            <li key={index}>
              <SkeletonCard />
            </li>
          ))}
        </ul>
      </section>
    )
  }

  if (state.artworks.length === 0) {
    if (query) {
      return <ErrorMessage message={`No paintings found for “${query}”`} role="status" />
    }
    return <ErrorMessage onRetry={retry} message="No paintings to show right now" role="status" />
  }

  return (
    <section aria-label="Paintings">
      <ul className={styles.grid}>
        {state.artworks.map((artwork) => (
          <li key={artwork.id}>
            <ArtworkCard artwork={artwork} onSelect={() => onSelect(artwork)} />
          </li>
        ))}
      </ul>
    </section>
  )
}
