import { useId, useRef, type FormEvent, type KeyboardEvent } from 'react'
import styles from './SearchBar.module.css'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onClear: () => void
}

export function SearchBar({ value, onChange, onClear }: SearchBarProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const clear = () => {
    onClear()
    inputRef.current?.focus()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      clear()
    }
  }

  return (
    <form className={styles.form} role="search" onSubmit={handleSubmit}>
      <label htmlFor={inputId} className={styles.visuallyHidden}>
        Search paintings
      </label>
      <div className={styles.field}>
        <input
          id={inputId}
          ref={inputRef}
          className={styles.input}
          type="search"
          placeholder="Search by keyword…"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        {value !== '' && (
          <button type="button" className={styles.clear} aria-label="Clear search" onClick={clear}>
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
    </form>
  )
}
