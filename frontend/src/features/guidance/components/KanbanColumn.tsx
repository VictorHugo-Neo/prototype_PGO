import React from 'react';
import { Plus, ChevronsLeftRight, ChevronsRightLeft } from 'lucide-react';
import { Droppable } from '@hello-pangea/dnd';
import type { Task, TaskStatus, KanbanColumn as KanbanColumnItem } from '../../../types';
import { KanbanCard } from './KanbanCard';
import { ColumnActionsMenu } from './ColumnActionsMenu';

export const LANE_WIDTH = 'w-[82vw] max-w-[20rem] shrink-0 sm:w-72 lg:w-[18.5rem]';
const LANE_HEIGHT = 'min-h-[18rem] max-h-[min(68vh,40rem)] sm:min-h-[24rem] sm:max-h-[min(72vh,46rem)]';

interface KanbanColumnProps {
  id: TaskStatus;
  column: KanbanColumnItem;
  tasks: Task[];
  color: string;
  icon: React.ReactNode;
  onClickTask: (task: Task) => void;
  onOpenCreateTask?: (status: TaskStatus) => void;
  isAdvisor?: boolean;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
  onEditColumn?: (col: KanbanColumnItem) => void;
  onDeleteColumn?: (col: KanbanColumnItem) => void;
  onMoveColumnLeft?: (col: KanbanColumnItem) => void;
  onMoveColumnRight?: (col: KanbanColumnItem) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  compact?: boolean;
}

const ICON_BTN =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-white hover:text-slate-900 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-7 sm:w-7';

export function KanbanColumn({
  id,
  column,
  tasks,
  color,
  icon,
  onClickTask,
  onOpenCreateTask,
  isAdvisor,
  canMoveLeft,
  canMoveRight,
  onEditColumn,
  onDeleteColumn,
  onMoveColumnLeft,
  onMoveColumnRight,
  collapsed = false,
  onToggleCollapse,
  compact = false,
}: KanbanColumnProps) {
  const { title } = column;
  const headingId = `kanban-column-${column.id ?? id}-title`;
  const countLabel = tasks.length === 1 ? '1 tarefa' : `${tasks.length} tarefas`;

  if (collapsed) {
    return (
      <Droppable droppableId={id}>
        {(provided, snapshot) => (
          <section
            ref={provided.innerRef}
            {...provided.droppableProps}
            aria-labelledby={headingId}
            className={`${LANE_HEIGHT} snap-start flex w-12 shrink-0 flex-col items-center rounded-xl border border-slate-200/80 py-2 transition-colors ${color} ${
              snapshot.isDraggingOver ? 'ring-2 ring-inset ring-blue-400' : ''
            }`}
          >
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={false}
              aria-label={`Expandir coluna "${title}"`}
              title={`Expandir "${title}"`}
              className="group flex h-full w-full flex-col items-center gap-2 rounded-lg px-1 py-1 text-slate-600 hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <ChevronsLeftRight size={15} className="shrink-0 group-hover:text-blue-600" aria-hidden="true" />
              <span className="shrink-0">{icon}</span>
              <span className="rounded-full border border-slate-200/80 bg-white px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
                {tasks.length}
              </span>
              <h3
                id={headingId}
                className="min-h-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold text-slate-800 [writing-mode:vertical-rl]"
              >
                {title}
              </h3>
            </button>
            <div className="hidden">{provided.placeholder}</div>
          </section>
        )}
      </Droppable>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className={`${LANE_WIDTH} ${LANE_HEIGHT} snap-start flex flex-col rounded-xl border border-slate-200/80 ${color}`}
    >
      <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-2">
        <div className="shrink-0">{icon}</div>
        <h3 id={headingId} className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900" title={title}>
          {title}
        </h3>
        <span className="rounded-full border border-slate-200/80 bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
          <span aria-hidden="true">{tasks.length}</span>
          <span className="sr-only">{countLabel}</span>
        </span>

        <div className="-mr-1.5 flex items-center">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={true}
              aria-label={`Recolher coluna "${title}"`}
              title="Recolher coluna"
              className={ICON_BTN}
            >
              <ChevronsRightLeft size={15} aria-hidden="true" />
            </button>
          )}
          {isAdvisor && (
            <ColumnActionsMenu
              column={column}
              canMoveLeft={canMoveLeft}
              canMoveRight={canMoveRight}
              onEdit={onEditColumn}
              onDelete={onDeleteColumn}
              onMoveLeft={onMoveColumnLeft}
              onMoveRight={onMoveColumnRight}
              triggerClassName={ICON_BTN}
            />
          )}
        </div>
      </div>

      <Droppable droppableId={id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`mx-2 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain rounded-lg p-1 [scrollbar-color:var(--color-slate-300)_transparent] [scrollbar-width:thin] transition-colors ${
              compact ? 'gap-1.5' : 'gap-2'
            } ${snapshot.isDraggingOver ? 'bg-blue-500/10 ring-1 ring-inset ring-blue-300' : ''}`}
          >
            {tasks.map((task, index) => (
              <KanbanCard key={task.id} task={task} index={index} onClick={onClickTask} compact={compact} columnSlug={column.slug} />
            ))}
            {provided.placeholder}

            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex h-24 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-3 text-center text-slate-500">
                <p className="text-xs">Nenhuma tarefa nesta etapa</p>
              </div>
            )}
          </div>
        )}
      </Droppable>

      {onOpenCreateTask ? (
        <button
          type="button"
          onClick={() => onOpenCreateTask(id)}
          aria-label={`Adicionar tarefa em ${title}`}
          className="mx-2 mt-1.5 mb-2 flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white/50 text-xs font-semibold text-slate-600 transition-all hover:border-blue-400 hover:bg-white hover:text-blue-600 active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Plus size={14} aria-hidden="true" /> Adicionar tarefa
        </button>
      ) : (
        <div className="h-2 shrink-0" />
      )}
    </section>
  );
}
