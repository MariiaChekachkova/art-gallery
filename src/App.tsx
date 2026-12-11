import { Gallery } from './components/Gallery/Gallery'
import styles from './App.module.css'

function App() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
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
