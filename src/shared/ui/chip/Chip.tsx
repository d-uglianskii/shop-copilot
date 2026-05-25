import { cn } from '@/shared/lib/cn'
import styles from './Chip.module.css'

interface ChipProps {
  label: string
  onClick?: () => void
  className?: string
}

export function Chip({ label, onClick, className }: ChipProps) {
  return (
    <button className={cn(styles.chip, className)} onClick={onClick}>
      {label}
    </button>
  )
}
