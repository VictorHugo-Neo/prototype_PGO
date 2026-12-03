import type { ReactNode } from 'react';

interface SectionCardProps {
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  variant?: 'card' | 'plain';
  id?: string;
  ariaLabel?: string;
  className?: string;
  bodyClassName?: string;
  children?: ReactNode;
  [dataAttr: `data-${string}`]: string | undefined;
}

export function SectionCard({
  title,
  description,
  badge,
  actions,
  variant = 'card',
  id,
  ariaLabel,
  className = '',
  bodyClassName,
  children,
  ...rest
}: SectionCardProps) {
  const isCard = variant === 'card';
  const headingId = id ? `${id}-titulo` : undefined;

  return (
    <section
      id={id}
      aria-label={headingId ? undefined : ariaLabel ?? title}
      aria-labelledby={headingId}
      className={`scroll-mt-20 lg:scroll-mt-6 ${
        isCard ? 'rounded-xl border border-slate-200 bg-white' : 'border-t border-slate-200 pt-6'
      } ${className}`}
      {...rest}
    >
      <div
        className={`flex flex-col gap-3 md:flex-row md:items-center md:justify-between ${
          isCard ? 'border-b border-slate-200 px-4 py-3 sm:px-5' : 'mb-4'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 id={headingId} className={`font-semibold text-slate-900 ${isCard ? 'text-base' : 'text-lg'}`}>
              {title}
            </h2>
            {badge}
          </div>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
        {actions && <div className="min-w-0 md:shrink-0">{actions}</div>}
      </div>
      <div className={bodyClassName ?? (isCard ? 'p-4 sm:p-5' : '')}>{children}</div>
    </section>
  );
}
