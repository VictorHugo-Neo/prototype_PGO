import { useEffect, useState } from 'react';

export interface DashboardSection {
  id: string;
  label: string;
  count?: number;
}

interface DashboardSectionNavProps {
  sections: DashboardSection[];
}

/**
 * Navegação rápida entre as seções do dashboard em telas pequenas.
 * Fica fixa no topo e destaca a seção visível no momento.
 */
export function DashboardSectionNav({ sections }: DashboardSectionNavProps) {
  const [activeId, setActiveId] = useState(sections[0]?.id);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      // Considera "ativa" a seção que ocupa a faixa logo abaixo da barra fixa.
      { rootMargin: '-72px 0px -55% 0px', threshold: 0 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const goTo = (id: string) => {
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <nav
      aria-label="Seções do dashboard"
      className="lg:hidden sticky top-0 z-20 -mx-4 sm:-mx-6 md:-mx-8 px-4 sm:px-6 md:px-8 py-2 bg-slate-100 shadow-[0_6px_12px_-10px_rgba(15,23,42,0.35)]"
    >
      <div className="grid gap-1 bg-white border border-slate-200 p-1 rounded-xl shadow-xs" style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
        {sections.map((s) => {
          const isActive = activeId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goTo(s.id)}
              aria-current={isActive ? 'true' : undefined}
              className={`h-10 px-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <span className="truncate">{s.label}</span>
              {s.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 rounded-full tabular-nums ${
                    isActive ? 'bg-blue-200/60 text-blue-800' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {s.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
