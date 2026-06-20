import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: number;
  trendLabel?: string;
  className?: string;
  delay?: number;
}

export function StatCard({ title, value, icon: Icon, trend, trendLabel, className, delay = 0 }: StatCardProps) {
  return (
    <div
      className={cn('metal-card metal-card-hover', className)}
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="label-text mb-2">{title}</p>
          <p className="value-text text-2xl font-semibold animate-number-scroll">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-race-green/10 text-race-green">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {typeof trend !== 'undefined' && (
        <div className="mt-3 flex items-center gap-1.5">
          <span
            className={cn(
              'text-sm font-medium',
              trend >= 0 ? 'text-race-green' : 'text-race-red'
            )}
          >
            {trend >= 0 ? '+' : ''}
            {trend}%
          </span>
          {trendLabel && (
            <span className="text-xs text-slate-500">{trendLabel}</span>
          )}
        </div>
      )}
      <div className="mt-3 h-0.5 scale-line" />
    </div>
  );
}
