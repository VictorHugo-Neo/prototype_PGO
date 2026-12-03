import { Search, X, LayoutGrid, List, ArrowUpDown } from 'lucide-react';

export type GuidanceFilterType = 'all' | 'in_progress' | 'completed' | 'pending_meetings';
export type GuidanceSortOption = 'name' | 'progress_desc' | 'progress_asc' | 'defense_date';

interface GuidanceFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: GuidanceFilterType;
  onFilterChange: (filter: GuidanceFilterType) => void;
  counts?: {
    all: number;
    in_progress: number;
    completed: number;
    pending_meetings: number;
  };
  sortBy?: GuidanceSortOption;
  onSortByChange?: (sort: GuidanceSortOption) => void;
  viewMode?: 'grid' | 'list';
  onViewModeChange?: (mode: 'grid' | 'list') => void;
}

export function GuidanceFilterBar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  counts,
  sortBy = 'name',
  onSortByChange,
  viewMode = 'grid',
  onViewModeChange,
}: GuidanceFilterBarProps) {
  const filters: Array<{
    id: GuidanceFilterType;
    label: string;
    count?: number;
    hideZero?: boolean;
    active: string;
    badgeActive: string;
  }> = [
    { id: 'all', label: 'Todos', count: counts?.all, active: 'bg-blue-50 text-blue-700', badgeActive: 'bg-blue-200/60 text-blue-800' },
    { id: 'in_progress', label: 'Em Andamento', count: counts?.in_progress, active: 'bg-blue-50 text-blue-700', badgeActive: 'bg-blue-200/60 text-blue-800' },
    { id: 'completed', label: 'Concluídos', count: counts?.completed, active: 'bg-emerald-50 text-emerald-700', badgeActive: 'bg-emerald-200/60 text-emerald-800' },
    { id: 'pending_meetings', label: 'Reuniões', count: counts?.pending_meetings, hideZero: true, active: 'bg-amber-50 text-amber-700', badgeActive: 'bg-amber-200/70 text-amber-800' },
  ];

  return (
    <div
      className="grid w-full min-w-0 gap-2.5 grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_auto] xl:grid-cols-[16rem_minmax(0,1fr)_auto_auto] items-center"
    >
      <div className="relative col-span-2 sm:col-span-1 order-1">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar aluno ou tema..."
          className="pl-9 pr-9 h-11 sm:h-10 bg-white border border-slate-200 rounded-xl text-base sm:text-xs outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 placeholder-gray-500 w-full shadow-xs transition-all [&::-webkit-search-cancel-button]:hidden"
          aria-label="Buscar aluno ou tema"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-2 rounded-lg transition-colors cursor-pointer"
            aria-label="Limpar busca"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Filtrar orientações por status"
        className="col-span-2 sm:col-span-3 xl:col-span-1 order-2 sm:order-4 xl:order-2 min-w-0 flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl shadow-xs text-sm sm:text-xs overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(to_right,black_82%,transparent)] sm:[mask-image:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {filters.map((f) => {
          const isActive = activeFilter === f.id;
          const showCount = counts && f.count !== undefined && !(f.hideZero && f.count === 0);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              aria-pressed={isActive}
              className={`shrink-0 h-9 sm:h-8 px-3 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive ? `${f.active} font-semibold shadow-xs` : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/70'
              }`}
            >
              <span>{f.label}</span>
              {showCount && (
                <span
                  className={`text-[10px] px-1.5 rounded-full font-semibold tabular-nums ${
                    isActive || f.hideZero ? f.badgeActive : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {f.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {onSortByChange && (
        <div className="order-3 sm:order-2 xl:order-3 min-w-0 flex items-center gap-1.5 bg-white border border-slate-200 px-3 h-11 sm:h-10 rounded-xl shadow-xs text-gray-600">
          <ArrowUpDown size={14} className="text-gray-400 shrink-0" aria-hidden="true" />
          <label htmlFor="guidance-sort-select" className="sr-only">
            Ordenar orientações por
          </label>
          <select
            id="guidance-sort-select"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as GuidanceSortOption)}
            className="w-full min-w-0 bg-transparent text-gray-700 text-base sm:text-xs font-medium outline-none cursor-pointer pr-1"
          >
            <option value="name">Nome (A-Z)</option>
            <option value="progress_desc">Maior Progresso</option>
            <option value="progress_asc">Menor Progresso</option>
            <option value="defense_date">Próxima Banca</option>
          </select>
        </div>
      )}

      {onViewModeChange && (
        <div
          role="group"
          aria-label="Modo de visualização"
          className="order-4 sm:order-3 xl:order-4 flex items-center bg-white border border-slate-200 p-1 rounded-xl shadow-xs"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            className={`p-2.5 sm:p-2 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              viewMode === 'grid' ? 'bg-gray-100 text-blue-600 shadow-xs' : 'text-gray-400 hover:text-gray-700'
            }`}
            title="Visualização em Grade (Cards)"
            aria-label="Visualização em Grade"
            aria-pressed={viewMode === 'grid'}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            className={`p-2.5 sm:p-2 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              viewMode === 'list' ? 'bg-gray-100 text-blue-600 shadow-xs' : 'text-gray-400 hover:text-gray-700'
            }`}
            title="Visualização em Lista Compacta"
            aria-label="Visualização em Lista Compacta"
            aria-pressed={viewMode === 'list'}
          >
            <List size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
