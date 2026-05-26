import { Navbar } from '@/widgets/navbar'
import { TrendingRecommendations } from '@/widgets/trending'
import styles from './TrendingPage.module.css'

export function TrendingPage() {
  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>Популярные рекомендации</h1>
          <p className={styles.sub}>Проверенный опыт реальных покупателей</p>
        </div>
        <TrendingRecommendations embedded />
      </div>
    </div>
  )
}
