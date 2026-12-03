import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface SectionHeaderProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  align?: 'start' | 'center';
}

export function SectionHeader({ icon: Icon, title, description, badge, actions, align = 'start' }: SectionHeaderProps) {
  if (align === 'center') {
    return (
      <div className="flex flex-col items-center text-center gap-3">
        <div className="flex items-center justify-center gap-3 min-w-0">
          <span className="hidden sm:flex shrink-0 items-center justify-center w-9 h-9 rounded-xl bg-blue-100 text-blue-700">
            <Icon size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center justify-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight">{title}</h2>
              {badge}
            </div>
            {description && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{description}</p>}
          </div>
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0 border-l-4 border-blue-600 pl-3">
        <span className="hidden sm:flex shrink-0 items-center justify-center w-9 h-9 rounded-xl bg-blue-100 text-blue-700">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight">{title}</h2>
            {badge}
          </div>
          {description && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{description}</p>}
        </div>
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
