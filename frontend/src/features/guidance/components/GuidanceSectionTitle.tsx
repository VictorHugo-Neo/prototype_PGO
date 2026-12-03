import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface GuidanceSectionTitleProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function GuidanceSectionTitle({ icon: Icon, title, description, actions }: GuidanceSectionTitleProps) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0 text-slate-400 sm:mt-1" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-tight text-slate-900 sm:text-lg">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{description}</p>}
        </div>
      </div>
      {actions && <div className="min-w-0 md:shrink-0">{actions}</div>}
    </div>
  );
}
