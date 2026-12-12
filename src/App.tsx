import { Gallery } from './components/Gallery/Gallery'
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle'
import { useTheme } from './hooks/useTheme'
import styles from './App.module.css'

function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.toolbar}>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
        <h1 className={styles.title}>Art Gallery</h1>
        <p className={styles.subtitle}>Paintings from the Cleveland Museum of Art</p>
      </header>
      <main>
        <Gallery />
      </main>
    </div>
  )
}

export default App
