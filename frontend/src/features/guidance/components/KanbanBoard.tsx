import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  PlayCircle,
  CheckCircle,
  Plus,
  KanbanSquare,
  Loader2,
  X,
  Filter,
  GraduationCap,
  User,
  Columns3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { DragDropContext, type DropResult } from '@hello-pangea/dnd';
import type { Task, TaskStatus, KanbanColumn as KanbanColumnItem, KanbanColumnUpdatePayload } from '../../../types';
import { KanbanColumn, LANE_WIDTH } from './KanbanColumn';
import { EditColumnModal } from './EditColumnModal';
import { DeleteColumnModal } from './DeleteColumnModal';
import { GuidanceSectionTitle } from './GuidanceSectionTitle';
import { KANBAN_COLOR_OPTIONS } from '../constants/kanbanColors';
import { useHorizontalScroll } from '../hooks/useHorizontalScroll';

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

const CREATOR_FILTERS = [
  { value: 'all', label: 'Todas as origens' },
  { value: 'advisor', label: 'Orientador' },
  { value: 'coadvisor', label: 'Coorientador' },
  { value: 'student', label: 'Aluno' },
] as const;

type CreatorFilter = (typeof CREATOR_FILTERS)[number]['value'];

const FILTER_BTN =
  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 active:scale-95';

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
  const [newColumnTitle, setNewColumnTitle] = useState('');
  const [selectedColor, setSelectedColor] = useState('bg-purple-50');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingColumn, setEditingColumn] = useState<KanbanColumnItem | null>(null);
  const [deletingColumn, setDeletingColumn] = useState<KanbanColumnItem | null>(null);
  const [creatorFilter, setCreatorFilter] = useState<CreatorFilter>('all');

  const countCoadvisor = tasks.filter((t) => t.creator_role === 'coadvisor').length;
  const countAdvisor = tasks.filter((t) => t.creator_role === 'advisor' || (!t.creator_role && t.creator?.type === 'advisor')).length;
  const countStudent = tasks.filter((t) => t.creator_role === 'student' || (!t.creator_role && t.creator?.type === 'student')).length;

  const filteredTasks = tasks.filter((t) => {
    if (creatorFilter === 'coadvisor') return t.creator_role === 'coadvisor';
    if (creatorFilter === 'advisor') return t.creator_role === 'advisor' || (!t.creator_role && t.creator?.type === 'advisor');
    if (creatorFilter === 'student') return t.creator_role === 'student' || (!t.creator_role && t.creator?.type === 'student');
    return true;
  });

  const displayColumns = columns && columns.length > 0 ? columns : DEFAULT_COLUMNS;
  const {
    scrollerRef,
    trackRef,
    canScrollLeft,
    canScrollRight,
    hasOverflow,
    activeIndex,
    scrollByPage,
    scrollToIndex,
  } = useHorizontalScroll(displayColumns.length);

  const filterCounts: Record<CreatorFilter, number> = {
    all: tasks.length,
    advisor: countAdvisor,
    coadvisor: countCoadvisor,
    student: countStudent,
  };

  const stepTabsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const strip = stepTabsRef.current;
    const tab = strip?.children[activeIndex] as HTMLElement | undefined;
    if (!strip || !tab) return;
    const target = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, target), behavior: 'auto' });
  }, [activeIndex]);

  const handleCreateColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColumnTitle.trim() || !onAddColumn || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onAddColumn(newColumnTitle.trim(), selectedColor);
      setNewColumnTitle('');
      setSelectedColor('bg-purple-50');
      setIsAddingColumn(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMoveLeft = (col: KanbanColumnItem) => {
    if (onMoveColumn) {
      onMoveColumn(col.id, 'left');
    }
  };

  const handleMoveRight = (col: KanbanColumnItem) => {
    if (onMoveColumn) {
      onMoveColumn(col.id, 'right');
    }
  };

  const deletingColumnTasksCount = deletingColumn
    ? tasks.filter((t) => t.status === deletingColumn.slug).length
    : 0;

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <section aria-label="Quadro de tarefas" className="flex-1 flex flex-col min-w-0 pt-8 sm:pt-10">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6">
          <GuidanceSectionTitle
            icon={Columns3}
            title="Quadro de Tarefas"
            description="Arraste as tarefas entre as etapas para atualizar o andamento"
            actions={
              <>
              <label className="relative flex h-10 items-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 shadow-2xs focus-within:ring-2 focus-within:ring-blue-500 sm:hidden">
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
              <div className="hidden sm:block">
                <div
                  role="toolbar"
                  aria-label="Filtrar tarefas por autor"
                  data-tour="kanban-filter"
                  className="flex w-max items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 text-xs font-medium text-slate-600 shadow-2xs"
                >
                  <span className="flex items-center gap-1 px-2 text-slate-500">
                    <Filter size={13} aria-hidden="true" /> Origem:
                  </span>
                  <button
                    type="button"
                    onClick={() => setCreatorFilter('all')}
                    aria-pressed={creatorFilter === 'all'}
                    className={`${FILTER_BTN} focus-visible:ring-blue-500 ${
                      creatorFilter === 'all'
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'hover:bg-slate-100 hover:text-slate-900'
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
                    Orientador <span className="tabular-nums opacity-70">({countAdvisor})</span>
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
                    Coorientador <span className="tabular-nums opacity-70">({countCoadvisor})</span>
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
                    Aluno <span className="tabular-nums opacity-70">({countStudent})</span>
                  </button>
                </div>
              </div>
              </>
            }
          />
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {creatorFilter === 'all'
            ? `Mostrando todas as ${filteredTasks.length} tarefas`
            : `Filtro aplicado: mostrando ${filteredTasks.length} de ${tasks.length} tarefas`}
        </p>

        {hasOverflow && (
          <nav
            ref={stepTabsRef}
            aria-label="Ir para etapa"
            className="mt-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden"
          >
            {displayColumns.map((col, index) => {
              const isActive = index === activeIndex;
              const count = filteredTasks.filter((t) => t.status === col.slug).length;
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
                  <span className={`tabular-nums ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>{count}</span>
                </button>
              );
            })}
          </nav>
        )}

        <div className={`max-w-7xl w-full mx-auto mt-4 items-center justify-between gap-3 px-4 sm:flex sm:px-6 ${hasOverflow ? 'hidden' : 'flex'}`}>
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
                tasks={filteredTasks.filter((t) => t.status === col.slug)}
                color={col.color || 'bg-gray-100'}
                icon={getColumnIcon(col.slug)}
                onClickTask={onTaskClick}
                onOpenCreateTask={onOpenCreateTask}
                isAdvisor={isAdvisor}
                canMoveLeft={index > 0}
                canMoveRight={index < displayColumns.length - 1}
                onEditColumn={onUpdateColumn ? () => setEditingColumn(col) : undefined}
                onDeleteColumn={onDeleteColumn ? () => setDeletingColumn(col) : undefined}
                onMoveColumnLeft={onMoveColumn ? handleMoveLeft : undefined}
                onMoveColumnRight={onMoveColumn ? handleMoveRight : undefined}
              />
            ))}

          {isAdvisor && onAddColumn && (
            <div className={`${LANE_WIDTH} snap-start`} data-tour="kanban-add-column">
              {!isAddingColumn ? (
                <button
                  type="button"
                  onClick={() => setIsAddingColumn(true)}
                  className="w-full h-28 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl flex flex-col items-center justify-center gap-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 hover:shadow-xs active:scale-[0.99] transition-all font-medium text-sm group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <div className="w-9 h-9 rounded-full bg-white border border-gray-200 group-hover:border-blue-300 group-hover:scale-105 flex items-center justify-center text-gray-500 group-hover:text-blue-600 transition-all shadow-xs">
                    <Plus size={18} />
                  </div>
                  <span>Adicionar Coluna</span>
                </button>
              ) : (
                <form
                  onSubmit={handleCreateColumn}
                  className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3 animate-in fade-in duration-150"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-gray-800">Nova Coluna</h4>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingColumn(false);
                        setNewColumnTitle('');
                      }}
                      className="p-1 text-gray-400 hover:text-gray-700 rounded-md hover:bg-gray-100 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                      aria-label="Cancelar adição de coluna"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div>
                    <label htmlFor="new-column-title" className="block text-xs font-medium text-gray-600 mb-1">
                      Título da Etapa *
                    </label>
                    <input
                      id="new-column-title"
                      type="text"
                      required
                      autoFocus
                      maxLength={60}
                      value={newColumnTitle}
                      onChange={(e) => setNewColumnTitle(e.target.value)}
                      placeholder="Ex: Revisão, Testes, Impedimentos..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 hover:border-gray-300 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                      Cor da Coluna
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {KANBAN_COLOR_OPTIONS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setSelectedColor(c.value)}
                          title={c.label}
                          aria-label={`Cor ${c.label}`}
                          className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full ${c.value} border-2 cursor-pointer hover:scale-110 active:scale-95 ${
                            selectedColor === c.value
                              ? 'ring-2 ring-blue-500 ring-offset-1 border-blue-500 scale-110'
                              : `${c.border} hover:border-gray-400`
                          } transition-all`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingColumn(false);
                        setNewColumnTitle('');
                      }}
                      className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-800 rounded-lg transition-all cursor-pointer active:scale-95"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={!newColumnTitle.trim() || isSubmitting}
                      className="px-4 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-all flex items-center gap-1.5 shadow-sm hover:shadow active:scale-95 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isSubmitting && <Loader2 size={13} className="animate-spin" />}
                      {isSubmitting ? 'Salvando...' : 'Adicionar'}
                    </button>
                  </div>
                </form>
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
