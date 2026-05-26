import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { filtersActions } from '@/features/filters'
import type { SourceKey } from '@/features/filters'
import styles from './FiltersSidebar.module.css'

const SOURCE_LABELS: Record<SourceKey, string> = {
  flip: 'Flip.kz', technodom: 'Technodom', sulpak: 'Sulpak.kz',
  mechta: 'Mechta.kz', arbuz: 'Arbuz.kz', small: 'Small.kz',
  dns: 'DNS Казахстан', olx_kz: 'OLX.kz', satu_kz: 'Satu.kz',
  leroymerlin_kz: 'Leroy Merlin KZ',
  aliexpress: 'AliExpress', temu: 'Temu', shein: 'Shein', amazon: 'Amazon',
}

const KZ_SOURCES:     SourceKey[] = ['flip','technodom','sulpak','mechta','arbuz','small','dns','olx_kz','satu_kz','leroymerlin_kz']
const GLOBAL_SOURCES: SourceKey[] = ['aliexpress','temu','shein','amazon']

const DELIVERY_OPTIONS = [
  { label: '⚡ Сегодня / 1 день', value: 1 },
  { label: '📍 До 3 дней',        value: 3 },
  { label: '📦 До 7 дней',        value: 7 },
  { label: '🚚 До 14 дней',       value: 14 },
]

export function FiltersSidebar() {
  const dispatch = useAppDispatch()
  const f = useAppSelector((s) => s.filters)

  const toggleAll = (keys: SourceKey[], on: boolean) =>
    keys.forEach(k => { if (f.sources[k] !== on) dispatch(filtersActions.toggleSource(k)) })

  return (
    <aside className={styles.sidebar}>
      <div className={styles.group}>
        <h4 className={styles.groupTitle}>Срок доставки в Астану</h4>
        {DELIVERY_OPTIONS.map(opt => (
          <label className={styles.item} key={opt.value}>
            <input type="radio" name="deliveryDays"
              checked={f.maxDeliveryDays === opt.value}
              onChange={() => dispatch(filtersActions.setMaxDeliveryDays(
                f.maxDeliveryDays === opt.value ? null : opt.value
              ))} />
            {opt.label}
          </label>
        ))}
        {f.maxDeliveryDays !== null && (
          <button className={styles.clearDelivery}
            onClick={() => dispatch(filtersActions.setMaxDeliveryDays(null))}>
            Сбросить срок
          </button>
        )}
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <label className={styles.item}>
          <input type="checkbox" checked={f.inStock}
            onChange={() => dispatch(filtersActions.toggleInStock())} />
          В наличии
        </label>
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <h4 className={styles.groupTitle}>🇰🇿 Казахстанские</h4>
          <button className={styles.toggleAll}
            onClick={() => toggleAll(KZ_SOURCES, !KZ_SOURCES.every(k => f.sources[k]))}>
            {KZ_SOURCES.every(k => f.sources[k]) ? 'Снять' : 'Все'}
          </button>
        </div>
        {KZ_SOURCES.map(key => (
          <label className={styles.item} key={key}>
            <input type="checkbox" checked={f.sources[key]}
              onChange={() => dispatch(filtersActions.toggleSource(key))} />
            {SOURCE_LABELS[key]}
          </label>
        ))}
      </div>

      <div className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <h4 className={styles.groupTitle}>🌍 Международные</h4>
          <button className={styles.toggleAll}
            onClick={() => toggleAll(GLOBAL_SOURCES, !GLOBAL_SOURCES.every(k => f.sources[k]))}>
            {GLOBAL_SOURCES.every(k => f.sources[k]) ? 'Снять' : 'Все'}
          </button>
        </div>
        {GLOBAL_SOURCES.map(key => (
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
          <input type="range" min={0} max={500000} step={5000} value={f.maxPrice}
            onChange={e => dispatch(filtersActions.setMaxPrice(Number(e.target.value)))}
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
        {[4, 3].map(stars => (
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
        Сбросить все фильтры
      </button>
    </aside>
  )
}
