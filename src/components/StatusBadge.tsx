import { cn } from '@/lib/utils';
import type { InspectionStatus } from '../../shared/types';

interface StatusBadgeProps {
  status: InspectionStatus;
  size?: 'sm' | 'md';
}

const statusConfig: Record<InspectionStatus, { label: string; dotClass: string; textClass: string; bgClass: string }> = {
  pending: {
    label: '待检',
    dotClass: 'status-dot-pending',
    textClass: 'text-race-orange',
    bgClass: 'bg-race-orange/10 border-race-orange/30',
  },
  passed: {
    label: '已通过',
    dotClass: 'status-dot-passed',
    textClass: 'text-race-green',
    bgClass: 'bg-race-green/10 border-race-green/30',
  },
  rectify: {
    label: '需整改',
    dotClass: 'status-dot-rectify',
    textClass: 'text-race-red',
    bgClass: 'bg-race-red/10 border-race-red/30',
  },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = statusConfig[status];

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
