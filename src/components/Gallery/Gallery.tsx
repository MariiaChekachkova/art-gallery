import { ARTWORKS_LIMIT } from '../../api/artworks'
import { useArtworks } from '../../hooks/useArtworks'
import { ArtworkCard } from '../ArtworkCard/ArtworkCard'
import { ErrorMessage } from '../ErrorMessage/ErrorMessage'
import { SkeletonCard } from '../SkeletonCard/SkeletonCard'
import styles from './Gallery.module.css'

export function Gallery() {
  const { state, retry } = useArtworks()

  if (state.status === 'error') {
    return <ErrorMessage onRetry={retry} />
  }

  if (state.status === 'loading') {
    return (
      <section aria-busy="true" aria-label="Paintings">
        <p className={styles.visuallyHidden} role="status">
          Loading collection…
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
    return <ErrorMessage onRetry={retry} message="No paintings to show right now" role="status" />
  }

  return (
    <section aria-label="Paintings">
      <ul className={styles.grid}>
        {state.artworks.map((artwork) => (
          <li key={artwork.id}>
            <ArtworkCard artwork={artwork} />
          </li>
        ))}
      </ul>
    </section>
  )
}
