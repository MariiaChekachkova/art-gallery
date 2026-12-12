import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import type { Artwork } from '../../api/artworks'
import styles from './ArtworkModal.module.css'

interface ArtworkModalProps {
  /** The artwork to show; null keeps the dialog closed. */
  artwork: Artwork | null
  onClose: () => void
}

const TITLE_ID = 'artwork-modal-title'

export function ArtworkModal({ artwork, onClose }: ArtworkModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  /** Where the current press started and ended: true for the backdrop. */
  const pressedOnBackdropRef = useRef(false)
  const releasedOnBackdropRef = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (artwork && !dialog.open) dialog.showModal()
    if (!artwork && dialog.open) dialog.close()
  }, [artwork])

  const close = () => dialogRef.current?.close()

  // The dialog has no padding, so only a press on the backdrop targets the dialog itself.
  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedOnBackdropRef.current = event.target === event.currentTarget
  }

  const handlePointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    releasedOnBackdropRef.current = event.target === event.currentTarget
  }

  // A press that starts inside and ends on the backdrop (e.g. a text selection), or the
  // other way round, also sends `click` to the dialog. Close only when both are on the backdrop.
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const onBackdrop = pressedOnBackdropRef.current && releasedOnBackdropRef.current
    pressedOnBackdropRef.current = false
    releasedOnBackdropRef.current = false
    if (onBackdrop && event.target === event.currentTarget) close()
  }

  return (
    // Esc closes the dialog natively; the `close` event then reports it to the parent.
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={TITLE_ID}
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onClick={handleClick}
    >
      {artwork && (
        <>
          {/* The close button has its own bar outside the scroll area, so it never covers content. */}
          <div className={styles.bar}>
            <button type="button" className={styles.close} onClick={close} aria-label="Close" title="Close">
              <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className={styles.body}>
            <div className={styles.media}>
              <div className={styles.frame}>
                <img className={styles.image} src={artwork.imageUrl} alt={artwork.alt} />
              </div>
            </div>
            <div className={styles.info}>
              <h2 id={TITLE_ID} className={styles.title}>
                {artwork.title}
              </h2>
              <p className={styles.artist}>{artwork.artist}</p>
              <ArtworkDetails artwork={artwork} />
              {artwork.description && <p className={styles.description}>{artwork.description}</p>}
            </div>
          </div>
        </>
      )}
    </dialog>
  )
}

function ArtworkDetails({ artwork }: { artwork: Artwork }) {
  const rows: { label: string; value: string[] }[] = []
  if (artwork.year) rows.push({ label: 'Date', value: [artwork.year] })
  if (artwork.technique) rows.push({ label: 'Technique', value: [artwork.technique] })
  if (artwork.dimensions?.length) rows.push({ label: 'Dimensions', value: artwork.dimensions })
  if (rows.length === 0) return null

  return (
    <dl className={styles.details}>
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <dt className={styles.label}>{row.label}</dt>
          <dd className={styles.value}>
            {/* A static list that never reorders; lines may repeat, so the index is the key. */}
            {row.value.map((line, index) => (
              <span key={index} className={styles.line}>
                {line}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
