import * as React from 'react'
import { cn } from '@/lib/utils'

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'destructive'
}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'default', ...props }, ref) => (
    <div
      ref={ref}
      role="alert"
      className={cn(
        'relative w-full rounded-lg border p-4 text-sm',
        {
          'border-slate-200 bg-white text-slate-900': variant === 'default',
          'border-red-200 bg-red-50 text-red-800': variant === 'destructive',
        },
        className,
      )}
      {...props}
    />
  ),
)
Alert.displayName = 'Alert'

export { Alert }
