import { cn } from '../../lib/utils';

interface ProgressProps {
  value: number;
  className?: string;
  barClassName?: string;
}

export function Progress({ value, className, barClassName }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800', className)}
    >
      <div
        className={cn('h-full rounded-full bg-[#84cc16] dark:bg-[#B8FF00] transition-transform duration-300 origin-left', barClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
