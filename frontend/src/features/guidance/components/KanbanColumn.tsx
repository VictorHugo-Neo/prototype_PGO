import React from 'react';
import { Plus, Trash2, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import { Droppable } from '@hello-pangea/dnd';
import type { Task, TaskStatus, KanbanColumn as KanbanColumnItem } from '../../../types';
import { KanbanCard } from './KanbanCard';

export const LANE_WIDTH = 'w-[82vw] max-w-[20rem] shrink-0 sm:w-72 lg:w-[18.5rem]';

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
}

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
}: KanbanColumnProps) {
  const { title } = column;

  const iconBtn =
    'flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-white hover:text-slate-900 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-7 sm:w-7';

  const headingId = `kanban-column-${column.id ?? id}-title`;

  return (
    <section aria-labelledby={headingId} className={`${LANE_WIDTH} snap-start flex flex-col min-h-[18rem] sm:min-h-[26rem] rounded-xl border border-slate-200/80 ${color}`}>
      <div className="flex items-start gap-2 px-3 pt-3 pb-2">
        <div className="mt-0.5 shrink-0">{icon}</div>
        <h3 id={headingId} className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug text-slate-900 line-clamp-2" title={title}>
          {title}
        </h3>
        <span className="mt-px rounded-full border border-slate-200/80 bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
          <span aria-hidden="true">{tasks.length}</span>
          <span className="sr-only">{tasks.length === 1 ? '1 tarefa' : `${tasks.length} tarefas`}</span>
        </span>

        {onOpenCreateTask && (
          <button
            type="button"
            onClick={() => onOpenCreateTask(id)}
            className={`-mt-1 -mr-1 ${iconBtn} hover:text-blue-600`}
            title={`Adicionar tarefa em ${title}`}
            aria-label={`Adicionar tarefa em ${title}`}
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      {isAdvisor && (
        <div className="mx-3 mb-2 flex items-center justify-between rounded-lg border border-slate-200/70 bg-white/60 p-0.5">
          <div className="flex items-center">
            {onMoveColumnLeft && (
              <button
                type="button"
                onClick={() => onMoveColumnLeft(column)}
                disabled={!canMoveLeft}
                className={iconBtn}
                title={canMoveLeft ? 'Mover coluna para a esquerda' : 'Primeira coluna'}
                aria-label={`Mover coluna ${title} para a esquerda`}
              >
                <ChevronLeft size={15} />
              </button>
            )}

            {onMoveColumnRight && (
              <button
                type="button"
                onClick={() => onMoveColumnRight(column)}
                disabled={!canMoveRight}
                className={iconBtn}
                title={canMoveRight ? 'Mover coluna para a direita' : 'Última coluna'}
                aria-label={`Mover coluna ${title} para a direita`}
              >
                <ChevronRight size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center">
            {onEditColumn && (
              <button
                type="button"
                onClick={() => onEditColumn(column)}
                className={`${iconBtn} hover:text-blue-600`}
                title={`Editar coluna "${title}"`}
                aria-label={`Editar coluna "${title}"`}
              >
                <Pencil size={13} />
              </button>
            )}

            {onDeleteColumn && (
              <button
                type="button"
                onClick={() => onDeleteColumn(column)}
                className={`${iconBtn} hover:text-red-600 focus-visible:ring-red-500`}
                title={`Excluir coluna "${title}"`}
                aria-label={`Excluir coluna "${title}"`}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      <Droppable droppableId={id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`mx-2 flex flex-1 flex-col gap-2 rounded-lg p-1 transition-colors ${
              snapshot.isDraggingOver ? 'bg-blue-500/10 ring-1 ring-inset ring-blue-300' : ''
            }`}
          >
            {tasks.map((task, index) => (
              <KanbanCard
                key={task.id}
                task={task}
                index={index}
                onClick={onClickTask}
              />
            ))}
            {provided.placeholder}

            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex h-24 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-3 text-center text-slate-500">
                <p className="text-xs">Nenhuma tarefa nesta etapa</p>
                {onOpenCreateTask && (
                  <button
                    type="button"
                    onClick={() => onOpenCreateTask(id)}
                    className="mt-1.5 rounded px-2 py-1 text-xs font-semibold text-blue-600 transition-all hover:text-blue-800 hover:underline underline-offset-2 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    + Criar Tarefa
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </Droppable>

      {onOpenCreateTask && tasks.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenCreateTask(id)}
          className="mx-3 mt-1 mb-3 flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-slate-500 transition-all hover:bg-white/90 hover:text-blue-600 hover:shadow-2xs active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Plus size={14} /> Adicionar tarefa
        </button>
      )}
      {!(onOpenCreateTask && tasks.length > 0) && <div className="h-2" />}
    </section>
  );
}
