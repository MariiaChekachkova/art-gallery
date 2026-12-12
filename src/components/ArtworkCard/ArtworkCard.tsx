import type { Artwork } from '../../api/artworks'
import styles from './ArtworkCard.module.css'

interface ArtworkCardProps {
  artwork: Artwork
  /** When given, a click anywhere on the card calls it. */
  onSelect?: () => void
}

export function ArtworkCard({ artwork, onSelect }: ArtworkCardProps) {
  return (
    <article className={onSelect ? `${styles.card} ${styles.selectable}` : styles.card}>
      <div className={styles.frame}>
        <img
          className={styles.image}
          src={artwork.imageUrl}
          alt={artwork.alt}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className={styles.caption}>
        <h2 className={styles.title}>
          {onSelect ? (
            // The button's ::after covers the whole card, so the card is one click target.
            <button type="button" className={styles.select} onClick={onSelect}>
              <span className={styles.clamp}>{artwork.title}</span>
            </button>
          ) : (
            artwork.title
          )}
        </h2>
        <p className={styles.artist}>{artwork.artist}</p>
        {artwork.year && <p className={styles.year}>{artwork.year}</p>}
      </div>
    </article>
  )
}
