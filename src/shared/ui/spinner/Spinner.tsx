import styles from './Spinner.module.css'
import { cn } from '@/shared/lib/cn'

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Spinner({ size = 'md', className }: SpinnerProps) {
  return <div className={cn(styles.spinner, styles[size], className)} />
}
