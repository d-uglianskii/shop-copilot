import { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/shared/lib/cn'
import styles from './IconButton.module.css'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ active, className, children, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(styles.iconBtn, active && styles.active, className)}
      {...props}
    >
      {children}
    </button>
  )
)

IconButton.displayName = 'IconButton'
