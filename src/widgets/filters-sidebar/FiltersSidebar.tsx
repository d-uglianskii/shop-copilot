import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { filtersActions } from '@/features/filters'
import styles from './FiltersSidebar.module.css'

export function FiltersSidebar() {
  const dispatch = useAppDispatch()
  const filters = useAppSelector((s) => s.filters)

  return (
    <aside className={styles.sidebar} aria-label="Фильтры">
      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Доставка</h4>
        <label className={styles.item}>
          <input type="checkbox" checked={filters.delivery1Day} onChange={() => dispatch(filtersActions.toggleDelivery1Day())} />
          Доставка за 1 день
        </label>
        <label className={styles.item}>
          <input type="checkbox" checked={filters.freeShipping} onChange={() => dispatch(filtersActions.toggleFreeShipping())} />
          Бесплатная доставка
        </label>
        <label className={styles.item}>
          <input type="checkbox" checked={filters.inStock} onChange={() => dispatch(filtersActions.toggleInStock())} />
          В наличии
        </label>
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Источники</h4>
        {(Object.entries(filters.sources) as [keyof typeof filters.sources, boolean][]).map(([key, val]) => (
          <label className={styles.item} key={key}>
            <input type="checkbox" checked={val} onChange={() => dispatch(filtersActions.toggleSource(key))} />
            {{ wildberries: 'Wildberries', ozon: 'Ozon', amazon: 'Amazon', aliexpress: 'AliExpress', official: 'Официальные сайты' }[key]}
          </label>
        ))}
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Ценовой диапазон</h4>
        <div className={styles.rangeWrap}>
          <input
            type="range"
            min={0}
            max={100000}
            step={1000}
            value={filters.maxPrice}
            onChange={(e) => dispatch(filtersActions.setMaxPrice(Number(e.target.value)))}
            className={styles.range}
          />
          <div className={styles.rangeLabels}>
            <span>₽0</span>
            <span>₽{filters.maxPrice.toLocaleString('ru-RU')}</span>
          </div>
        </div>
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Другие фильтры</h4>
        <label className={styles.item}>
          <input type="checkbox" checked={filters.minRating >= 4} onChange={() => dispatch(filtersActions.setMinRating(filters.minRating >= 4 ? 0 : 4))} />
          4+ звезды
        </label>
        <label className={styles.item}>
          <input type="checkbox" checked={filters.ecoFriendly} onChange={() => dispatch(filtersActions.toggleEcoFriendly())} />
          Экологичный
        </label>
        <label className={styles.item}>
          <input type="checkbox" checked={filters.russianSeller} onChange={() => dispatch(filtersActions.toggleRussianSeller())} />
          Продавец из РФ
        </label>
      </div>

      <div className={styles.divider} />
      <button className={styles.resetBtn} onClick={() => dispatch(filtersActions.resetFilters())}>
        Сбросить фильтры
      </button>
    </aside>
  )
}
