import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  PlayCircle,
  CheckCircle,
  Plus,
  KanbanSquare,
  Filter,
  GraduationCap,
  User,
  Columns3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LayoutList,
  Rows3,
  Rows2,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import { DragDropContext, type DropResult } from '@hello-pangea/dnd';
import type { Task, TaskStatus, KanbanColumn as KanbanColumnItem, KanbanColumnUpdatePayload } from '../../../types';
import { KanbanColumn, LANE_WIDTH } from './KanbanColumn';
import { KanbanListView } from './KanbanListView';
import { AddColumnForm } from './AddColumnForm';
import { EditColumnModal } from './EditColumnModal';
import { DeleteColumnModal } from './DeleteColumnModal';
import { GuidanceSectionTitle } from './GuidanceSectionTitle';
import { useHorizontalScroll } from '../hooks/useHorizontalScroll';
import { useKanbanPreferences, type KanbanView } from '../hooks/useKanbanPreferences';
import { getTaskOrigin } from '../utils/taskMeta';

interface KanbanBoardProps {
  tasks: Task[];
  columns?: KanbanColumnItem[];
  isAdvisor?: boolean;
  onDragEnd: (result: DropResult) => void;
  onTaskClick: (task: Task) => void;
  onOpenCreateTask?: (status: TaskStatus) => void;
  onAddColumn?: (title: string, color?: string) => Promise<unknown>;
  onDeleteColumn?: (columnId: number, targetColumnId?: number) => Promise<unknown>;
  onUpdateColumn?: (columnId: number, data: KanbanColumnUpdatePayload) => Promise<unknown>;
  onMoveColumn?: (columnId: number, direction: 'left' | 'right') => Promise<unknown>;
}

const DEFAULT_COLUMNS: KanbanColumnItem[] = [
  { id: 1, guidance_id: 0, title: 'A Fazer', slug: 'pending', color: 'bg-gray-100', order: 0 },
  { id: 2, guidance_id: 0, title: 'Em Andamento', slug: 'in_progress', color: 'bg-blue-50', order: 1 },
  { id: 3, guidance_id: 0, title: 'Concluído', slug: 'completed', color: 'bg-green-50', order: 2 },
];

const BOARD_SCROLLER_ID = 'kanban-board-scroller';

const TOOLBAR_ARROW =
  'flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:text-slate-900 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-8 sm:w-8';

const EDGE_ARROW =
  'absolute top-28 z-20 hidden h-10 w-10 sm:flex items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-[0_4px_12px_-2px_rgb(15_23_42/0.18)] transition-all hover:bg-white hover:text-blue-700 active:scale-95 cursor-pointer';

const TOOL_BTN =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:text-slate-900 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-8';

const CREATOR_FILTERS = [
  { value: 'all', label: 'Todas as origens' },
  { value: 'advisor', label: 'Orientador' },
  { value: 'coadvisor', label: 'Coorientador' },
  { value: 'student', label: 'Aluno' },
] as const;

type CreatorFilter = (typeof CREATOR_FILTERS)[number]['value'];

const VIEW_OPTIONS: { value: KanbanView; label: string; icon: typeof Columns3 }[] = [
  { value: 'board', label: 'Quadro', icon: Columns3 },
  { value: 'list', label: 'Lista', icon: LayoutList },
];

const FILTER_BTN =
  'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 active:scale-95';

function getColumnIcon(slug: string) {
  switch (slug) {
    case 'pending':
      return <Clock size={18} className="text-gray-500" />;
    case 'in_progress':
      return <PlayCircle size={18} className="text-blue-600" />;
    case 'completed':
      return <CheckCircle size={18} className="text-green-600" />;
    default:
      return <KanbanSquare size={18} className="text-indigo-600" />;
  }
}

export function KanbanBoard({
  tasks,
  columns,
  isAdvisor,
  onDragEnd,
  onTaskClick,
  onOpenCreateTask,
  onAddColumn,
  onDeleteColumn,
  onUpdateColumn,
  onMoveColumn,
}: KanbanBoardProps) {
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [editingColumn, setEditingColumn] = useState<KanbanColumnItem | null>(null);
  const [deletingColumn, setDeletingColumn] = useState<KanbanColumnItem | null>(null);
  const [creatorFilter, setCreatorFilter] = useState<CreatorFilter>('all');
  const addColumnRef = useRef<HTMLDivElement>(null);

  const displayColumns = columns && columns.length > 0 ? columns : DEFAULT_COLUMNS;
  const prefs = useKanbanPreferences(String(displayColumns[0]?.guidance_id ?? 'default'));
  const { view, compact } = prefs;
  const isBoard = view === 'board';

  const filterCounts: Record<CreatorFilter, number> = { all: tasks.length, advisor: 0, coadvisor: 0, student: 0 };
  tasks.forEach((t) => {
    const origin = getTaskOrigin(t);
    if (origin) filterCounts[origin] += 1;
  });

  const filteredTasks = creatorFilter === 'all' ? tasks : tasks.filter((t) => getTaskOrigin(t) === creatorFilter);
  const tasksByColumn = (slug: string) => filteredTasks.filter((t) => t.status === slug);

  const {
    scrollerRef,
    trackRef,
    canScrollLeft,
    canScrollRight,
    hasOverflow: boardOverflow,
    activeIndex,
    scrollByPage,
    scrollToIndex,
  } = useHorizontalScroll(isBoard ? displayColumns.length : 0);
  const hasOverflow = isBoard && boardOverflow;

  const stepTabsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const strip = stepTabsRef.current;
    const tab = strip?.children[activeIndex] as HTMLElement | undefined;
    if (!strip || !tab) return;
    const target = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
  }, [activeIndex]);

  useEffect(() => {
    if (isAddingColumn) addColumnRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'end' });
  }, [isAddingColumn, view]);

  const allSlugs = displayColumns.map((c) => c.slug);
  const allCollapsed = allSlugs.every((s) => prefs.isCollapsed(s));
  const canCreateColumn = Boolean(isAdvisor && onAddColumn);
  const firstStatus = displayColumns[0]?.slug as TaskStatus;

  const handleMoveLeft = onMoveColumn ? (col: KanbanColumnItem) => onMoveColumn(col.id, 'left') : undefined;
  const handleMoveRight = onMoveColumn ? (col: KanbanColumnItem) => onMoveColumn(col.id, 'right') : undefined;
  const handleEdit = onUpdateColumn ? (col: KanbanColumnItem) => setEditingColumn(col) : undefined;
  const handleDelete = onDeleteColumn ? (col: KanbanColumnItem) => setDeletingColumn(col) : undefined;

  const deletingColumnTasksCount = deletingColumn ? tasks.filter((t) => t.status === deletingColumn.slug).length : 0;

  const addColumnForm = onAddColumn && (
    <AddColumnForm onSubmit={(title, color) => onAddColumn(title, color)} onCancel={() => setIsAddingColumn(false)} />
  );

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <section aria-label="Quadro de tarefas" className="flex-1 flex flex-col min-w-0 pt-8 sm:pt-10">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6">
          <GuidanceSectionTitle
            icon={Columns3}
            title="Quadro de Tarefas"
            description={isBoard ? 'Arraste as tarefas entre as etapas para atualizar o andamento' : 'Tarefas agrupadas por etapa · arraste para mudar de etapa'}
            actions={
              (canCreateColumn || onOpenCreateTask) && (
                <div className="flex items-center gap-2">
                  {canCreateColumn && (
                    <button
                      type="button"
                      onClick={() => setIsAddingColumn(true)}
                      data-tour="kanban-add-column"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:text-slate-900 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-9"
                    >
                      <Plus size={16} aria-hidden="true" /> Nova coluna
                    </button>
                  )}
                  {onOpenCreateTask && (
                    <button
                      type="button"
                      onClick={() => onOpenCreateTask(firstStatus)}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:h-9 sm:flex-none"
                    >
                      <Plus size={16} aria-hidden="true" /> Nova tarefa
                    </button>
                  )}
                </div>
              )
            }
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Modo de visualização" className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs">
              {VIEW_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => prefs.setView(value)}
                  aria-pressed={view === value}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-7 ${
                    view === value ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>

            <label className="relative flex h-9 min-w-0 flex-1 items-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 shadow-2xs focus-within:ring-2 focus-within:ring-blue-500 sm:hidden">
              <Filter size={14} className="pointer-events-none absolute left-3 text-slate-500" aria-hidden="true" />
              <span className="sr-only">Filtrar tarefas por autor</span>
              <select
                value={creatorFilter}
                onChange={(e) => setCreatorFilter(e.target.value as CreatorFilter)}
                className="h-full w-full appearance-none rounded-lg bg-transparent pr-9 pl-9 text-xs font-medium text-slate-800 outline-none"
              >
                {CREATOR_FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label} ({filterCounts[f.value]})
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 text-slate-400" aria-hidden="true" />
            </label>

            <div
              role="toolbar"
              aria-label="Filtrar tarefas por autor"
              data-tour="kanban-filter"
              className="hidden w-max items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium text-slate-600 shadow-2xs sm:flex"
            >
              <span className="flex items-center gap-1 px-2 text-slate-500">
                <Filter size={13} aria-hidden="true" /> Origem:
              </span>
              <button
                type="button"
                onClick={() => setCreatorFilter('all')}
                aria-pressed={creatorFilter === 'all'}
                className={`${FILTER_BTN} focus-visible:ring-blue-500 ${
                  creatorFilter === 'all' ? 'bg-slate-100 text-slate-900 font-semibold' : 'hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Todas <span className="tabular-nums opacity-70">({tasks.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatorFilter('advisor')}
                aria-pressed={creatorFilter === 'advisor'}
                className={`${FILTER_BTN} focus-visible:ring-purple-500 ${
                  creatorFilter === 'advisor'
                    ? 'bg-purple-50 text-purple-700 font-semibold ring-1 ring-purple-200'
                    : 'hover:bg-purple-50/70 hover:text-purple-700'
                }`}
              >
                <GraduationCap size={13} className="text-purple-600" aria-hidden="true" />
                Orientador <span className="tabular-nums opacity-70">({filterCounts.advisor})</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatorFilter('coadvisor')}
                aria-pressed={creatorFilter === 'coadvisor'}
                className={`${FILTER_BTN} focus-visible:ring-indigo-500 ${
                  creatorFilter === 'coadvisor'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200'
                    : 'hover:bg-indigo-50/70 hover:text-indigo-700'
                }`}
              >
                <GraduationCap size={13} className="text-indigo-600" aria-hidden="true" />
                Coorientador <span className="tabular-nums opacity-70">({filterCounts.coadvisor})</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatorFilter('student')}
                aria-pressed={creatorFilter === 'student'}
                className={`${FILTER_BTN} focus-visible:ring-emerald-500 ${
                  creatorFilter === 'student'
                    ? 'bg-emerald-50 text-emerald-700 font-semibold ring-1 ring-emerald-200'
                    : 'hover:bg-emerald-50/70 hover:text-emerald-700'
                }`}
              >
                <User size={13} className="text-emerald-600" aria-hidden="true" />
                Aluno <span className="tabular-nums opacity-70">({filterCounts.student})</span>
              </button>
            </div>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => prefs.setCompact(!compact)}
                aria-pressed={compact}
                title={compact ? 'Mostrar detalhes das tarefas' : 'Ocultar descrições e mostrar só o essencial'}
                className={`${TOOL_BTN} ${compact ? 'border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-300 hover:text-blue-800' : ''}`}
              >
                {compact ? <Rows3 size={14} aria-hidden="true" /> : <Rows2 size={14} aria-hidden="true" />}
                <span className="hidden md:inline">Compacto</span>
                <span className="sr-only md:hidden">Modo compacto</span>
              </button>
              <button
                type="button"
                onClick={() => prefs.setCollapsedAll(allCollapsed ? [] : allSlugs)}
                title={allCollapsed ? 'Expandir todas as etapas' : 'Recolher todas as etapas'}
                className={TOOL_BTN}
              >
                {allCollapsed ? <ChevronsUpDown size={14} aria-hidden="true" /> : <ChevronsDownUp size={14} aria-hidden="true" />}
                <span className="hidden md:inline">{allCollapsed ? 'Expandir tudo' : 'Recolher tudo'}</span>
                <span className="sr-only md:hidden">{allCollapsed ? 'Expandir todas as etapas' : 'Recolher todas as etapas'}</span>
              </button>
            </div>
          </div>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {creatorFilter === 'all'
            ? `Mostrando todas as ${filteredTasks.length} tarefas`
            : `Filtro aplicado: mostrando ${filteredTasks.length} de ${tasks.length} tarefas`}
        </p>

        {!isBoard && (
          <div className="max-w-7xl w-full mx-auto mt-4 px-4 pb-8 sm:px-6">
            <KanbanListView
              columns={displayColumns}
              tasksByColumn={tasksByColumn}
              getIcon={getColumnIcon}
              isCollapsed={prefs.isCollapsed}
              onToggleCollapse={prefs.toggleCollapsed}
              onTaskClick={onTaskClick}
              onOpenCreateTask={onOpenCreateTask}
              isAdvisor={isAdvisor}
              compact={compact}
              onEditColumn={handleEdit}
              onDeleteColumn={handleDelete}
              onMoveColumnLeft={handleMoveLeft}
              onMoveColumnRight={handleMoveRight}
            />
            {canCreateColumn && isAddingColumn && (
              <div ref={addColumnRef} className="mt-3 max-w-md">
                {addColumnForm}
              </div>
            )}
          </div>
        )}

        {isBoard && (
          <>
            {hasOverflow && (
              <nav
                ref={stepTabsRef}
                aria-label="Ir para etapa"
                className="mt-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden"
              >
                {displayColumns.map((col, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={col.id || col.slug}
                      type="button"
                      aria-current={isActive ? 'step' : undefined}
                      aria-controls={BOARD_SCROLLER_ID}
                      onClick={() => scrollToIndex(index)}
                      className={`inline-flex h-10 max-w-[12rem] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        isActive
                          ? 'border-blue-200 bg-blue-50 font-semibold text-blue-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span className="truncate">{col.title}</span>
                      <span className={`tabular-nums ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                        {tasksByColumn(col.slug).length}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}

            <div className={`max-w-7xl w-full mx-auto mt-3 items-center justify-between gap-3 px-4 sm:flex sm:px-6 ${hasOverflow ? 'hidden' : 'flex'}`}>
              <p className="text-xs text-slate-500">
                {hasOverflow ? (
                  <>
                    Etapa <span className="font-semibold tabular-nums text-slate-700">{activeIndex + 1}</span> de{' '}
                    <span className="tabular-nums">{displayColumns.length}</span>
                    <span className="hidden sm:inline"> · deslize ou use as setas para ver as outras etapas</span>
                  </>
                ) : (
                  <span className="tabular-nums">
                    {displayColumns.length} {displayColumns.length === 1 ? 'etapa' : 'etapas'}
                  </span>
                )}
              </p>
              {hasOverflow && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => scrollByPage('left')}
                    disabled={!canScrollLeft}
                    aria-controls={BOARD_SCROLLER_ID}
                    aria-label="Ver etapas anteriores"
                    className={TOOLBAR_ARROW}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollByPage('right')}
                    disabled={!canScrollRight}
                    aria-controls={BOARD_SCROLLER_ID}
                    aria-label="Ver próximas etapas"
                    className={TOOLBAR_ARROW}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="relative mt-2">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-slate-50 to-transparent transition-opacity duration-200 sm:w-16 ${
                  canScrollLeft ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-slate-50 to-transparent transition-opacity duration-200 sm:w-16 ${
                  canScrollRight ? 'opacity-100' : 'opacity-0'
                }`}
              />
              {canScrollLeft && (
                <button
                  type="button"
                  onClick={() => scrollByPage('left')}
                  aria-controls={BOARD_SCROLLER_ID}
                  aria-label="Ver etapas anteriores"
                  tabIndex={-1}
                  className={`${EDGE_ARROW} left-3`}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
              )}
              {canScrollRight && (
                <button
                  type="button"
                  onClick={() => scrollByPage('right')}
                  aria-controls={BOARD_SCROLLER_ID}
                  aria-label="Ver próximas etapas"
                  tabIndex={-1}
                  className={`${EDGE_ARROW} right-3 motion-safe:animate-[nudge-x_1.6s_ease-in-out_2]`}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              )}

              <div
                id={BOARD_SCROLLER_ID}
                ref={scrollerRef}
                role="region"
                aria-label="Etapas do quadro de tarefas. Use as setas do teclado para rolar para os lados."
                tabIndex={0}
                className="relative overflow-x-auto overscroll-x-contain [scrollbar-color:var(--color-slate-300)_transparent] [scrollbar-width:thin] snap-x snap-proximity scroll-px-4 pb-4 sm:snap-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              >
                <div
                  ref={trackRef}
                  className="flex w-max min-w-full items-stretch gap-3 px-4 sm:gap-4 sm:px-6 lg:px-[max(1.5rem,calc((100%-80rem)/2+1.5rem))]"
                  data-tour="kanban-board"
                >
                  {displayColumns.map((col, index) => (
                    <KanbanColumn
                      key={col.id || col.slug}
                      id={col.slug}
                      column={col}
                      tasks={tasksByColumn(col.slug)}
                      color={col.color || 'bg-gray-100'}
                      icon={getColumnIcon(col.slug)}
                      onClickTask={onTaskClick}
                      onOpenCreateTask={onOpenCreateTask}
                      isAdvisor={isAdvisor}
                      canMoveLeft={index > 0}
                      canMoveRight={index < displayColumns.length - 1}
                      onEditColumn={handleEdit}
                      onDeleteColumn={handleDelete}
                      onMoveColumnLeft={handleMoveLeft}
                      onMoveColumnRight={handleMoveRight}
                      collapsed={prefs.isCollapsed(col.slug)}
                      onToggleCollapse={() => prefs.toggleCollapsed(col.slug)}
                      compact={compact}
                    />
                  ))}

                  {canCreateColumn && (
                    <div ref={addColumnRef} className={`${LANE_WIDTH} snap-start`}>
                      {isAddingColumn ? (
                        addColumnForm
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsAddingColumn(true)}
                          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-sm font-medium text-slate-500 transition-all hover:border-blue-500 hover:bg-blue-50/50 hover:text-blue-600 active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <Plus size={16} aria-hidden="true" /> Adicionar coluna
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {hasOverflow && (
              <nav aria-label="Ir para etapa" className="hidden flex-wrap items-center justify-center gap-0.5 px-4 pb-8 sm:flex">
                {displayColumns.map((col, index) => (
                  <button
                    key={col.id || col.slug}
                    type="button"
                    onClick={() => scrollToIndex(index)}
                    aria-label={`Ir para a etapa ${col.title}`}
                    aria-current={index === activeIndex ? 'step' : undefined}
                    title={col.title}
                    className="group flex h-6 min-w-6 items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-200 ${
                        index === activeIndex ? 'w-5 bg-blue-600' : 'w-2 bg-slate-300 group-hover:bg-slate-400'
                      }`}
                    />
                  </button>
                ))}
              </nav>
            )}
            <div className={`pb-6 ${hasOverflow ? 'sm:hidden' : 'sm:pb-8'}`} />
          </>
        )}
      </section>

      {onUpdateColumn && (
        <EditColumnModal
          isOpen={Boolean(editingColumn)}
          column={editingColumn}
          onClose={() => setEditingColumn(null)}
          onUpdate={onUpdateColumn}
        />
      )}

      {onDeleteColumn && (
        <DeleteColumnModal
          isOpen={Boolean(deletingColumn)}
          column={deletingColumn}
          tasksCount={deletingColumnTasksCount}
          availableColumns={displayColumns}
          onClose={() => setDeletingColumn(null)}
          onDelete={onDeleteColumn}
        />
      )}
    </DragDropContext>
  );
}
