import { cn } from '@/lib/utils';
import type { InspectionStatus } from '../../shared/types';
import { STATUS_BADGE_CONFIG } from '../../shared/rules';

interface StatusBadgeProps {
  status: InspectionStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = STATUS_BADGE_CONFIG[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium',
        config.bgClass,
        config.textClass,
        size === 'sm' ? 'text-xs' : 'text-sm'
      )}
    >
      <span className={cn('status-dot', config.dotClass)} />
      {config.label}
    </span>
  );
}
