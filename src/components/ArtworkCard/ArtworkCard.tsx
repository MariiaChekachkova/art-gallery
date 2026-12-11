import type { Artwork } from '../../api/artworks'
import styles from './ArtworkCard.module.css'

interface ArtworkCardProps {
  artwork: Artwork
}

export function ArtworkCard({ artwork }: ArtworkCardProps) {
  return (
    <article className={styles.card}>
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
        <h2 className={styles.title}>{artwork.title}</h2>
        <p className={styles.artist}>{artwork.artist}</p>
        {artwork.year && <p className={styles.year}>{artwork.year}</p>}
      </div>
    </article>
  )
}
