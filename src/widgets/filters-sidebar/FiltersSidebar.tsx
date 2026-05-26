import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { filtersActions } from '@/features/filters'
import type { SourceKey } from '@/features/filters'
import styles from './FiltersSidebar.module.css'

const SOURCE_LABELS: Record<SourceKey, string> = {
  kaspi:      'Kaspi.kz',
  flip:       'Flip.kz',
  technodom:  'Technodom.com',
  sulpak:     'Sulpak.kz',
  mechta:     'Mechta.kz',
  aliexpress: 'AliExpress',
  temu:       'Temu',
  shein:      'Shein',
  amazon:     'Amazon',
  official:   'Официальные сайты',
}

const KZ_SOURCES:     SourceKey[] = ['kaspi', 'flip', 'technodom', 'sulpak', 'mechta']
const GLOBAL_SOURCES: SourceKey[] = ['aliexpress', 'temu', 'shein', 'amazon', 'official']

export function FiltersSidebar() {
  const dispatch = useAppDispatch()
  const f = useAppSelector((s) => s.filters)

  return (
    <aside className={styles.sidebar} aria-label="Фильтры">
      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Доставка</h4>
        <label className={styles.item}>
          <input type="checkbox" checked={f.freeShipping}
            onChange={() => dispatch(filtersActions.toggleFreeShipping())} />
          Бесплатная доставка
        </label>
        <label className={styles.item}>
          <input type="checkbox" checked={f.inStock}
            onChange={() => dispatch(filtersActions.toggleInStock())} />
          В наличии
        </label>
        <label className={styles.item}>
          <input type="checkbox" checked={f.kazakhstanSeller}
            onChange={() => dispatch(filtersActions.toggleKazakhstanSeller())} />
          Продавец из Казахстана
        </label>
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>🇰🇿 Казахстанские</h4>
        {KZ_SOURCES.map((key) => (
          <label className={styles.item} key={key}>
            <input type="checkbox" checked={f.sources[key]}
              onChange={() => dispatch(filtersActions.toggleSource(key))} />
            {SOURCE_LABELS[key]}
          </label>
        ))}
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>🌍 Международные</h4>
        {GLOBAL_SOURCES.map((key) => (
          <label className={styles.item} key={key}>
            <input type="checkbox" checked={f.sources[key]}
              onChange={() => dispatch(filtersActions.toggleSource(key))} />
            {SOURCE_LABELS[key]}
          </label>
        ))}
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Цена, ₸</h4>
        <div className={styles.rangeWrap}>
          <input type="range" min={0} max={500000} step={5000}
            value={f.maxPrice}
            onChange={(e) => dispatch(filtersActions.setMaxPrice(Number(e.target.value)))}
            className={styles.range} />
          <div className={styles.rangeLabels}>
            <span>₸0</span>
            <span>₸{f.maxPrice.toLocaleString('ru-KZ')}</span>
          </div>
        </div>
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Рейтинг</h4>
        {[4, 3].map((stars) => (
          <label className={styles.item} key={stars}>
            <input type="radio" name="minRating"
              checked={f.minRating === stars}
              onChange={() => dispatch(filtersActions.setMinRating(f.minRating === stars ? 0 : stars))} />
            {'★'.repeat(stars)} и выше
          </label>
        ))}
      </div>

      <div className={styles.divider} />
      <button className={styles.resetBtn} onClick={() => dispatch(filtersActions.resetFilters())}>
        Сбросить фильтры
      </button>
    </aside>
  )
}
