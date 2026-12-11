import styles from './ErrorMessage.module.css'

interface ErrorMessageProps {
  onRetry: () => void
  message?: string
  role?: 'alert' | 'status'
}

export function ErrorMessage({
  onRetry,
  message = 'We couldn’t load the collection. Please try again.',
  role = 'alert',
}: ErrorMessageProps) {
  return (
    <div className={styles.box} role={role}>
      <p className={styles.text}>{message}</p>
      <button type="button" className={styles.button} onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}
