import styles from './SkeletonCard.module.css'

export function SkeletonCard() {
  return (
    <div className={styles.card}>
      <div className={`${styles.block} ${styles.frame}`} />
      <div className={`${styles.block} ${styles.title}`} />
      <div className={`${styles.block} ${styles.line}`} />
      <div className={`${styles.block} ${styles.lineShort}`} />
    </div>
  )
}
