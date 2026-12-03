import { Calendar } from 'lucide-react';
import { Draggable } from '@hello-pangea/dnd';
import type { Task } from '../../../types';
import { TaskOriginBadge } from './TaskOriginBadge';
import { formatTaskDate, isTaskOverdue } from '../utils/taskMeta';

interface KanbanCardProps {
  task: Task;
  index: number;
  onClick: (task: Task) => void;
  compact?: boolean;
  columnSlug?: string;
}

export function KanbanCard({ task, index, onClick, compact = false, columnSlug = task.status }: KanbanCardProps) {
  const overdue = isTaskOverdue(task, columnSlug);

  const dueDate = task.time_estimate && (
    <span
      className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium tabular-nums ${
        overdue ? 'text-red-600' : 'text-slate-500 group-hover:text-blue-700'
      }`}
      title={overdue ? 'Prazo vencido' : 'Prazo'}
    >
      <Calendar size={11} aria-hidden="true" />
      {compact ? formatTaskDate(task.time_estimate) : new Date(task.time_estimate).toLocaleDateString('pt-BR')}
    </span>
  );

  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(task)}
          style={{ ...provided.draggableProps.style }}
          className={`group relative rounded-lg border bg-white shadow-2xs transition-[border-color,box-shadow,transform] duration-150 hover:border-slate-300 hover:shadow-sm active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            compact ? 'px-2.5 py-2' : 'p-3'
          } ${overdue ? 'border-red-200' : 'border-slate-200'} ${
            snapshot.isDragging ? 'rotate-1 shadow-lg ring-2 ring-blue-500/70 z-50' : ''
          }`}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              onClick(task);
            }
          }}
        >
          {compact ? (
            <div className="flex items-center gap-2">
              <TaskOriginBadge task={task} variant="dot" />
              <h4 className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-900 transition-colors group-hover:text-blue-700" title={task.title}>
                {task.title}
              </h4>
              {dueDate}
            </div>
          ) : (
            <>
              <h4 className="break-words text-sm font-medium leading-snug text-slate-900 line-clamp-3 transition-colors group-hover:text-blue-700">{task.title}</h4>
              {task.description && (
                <p className="mt-1 text-xs leading-relaxed text-slate-500 line-clamp-2">{task.description}</p>
              )}

              {(task.creator || task.time_estimate) && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {task.creator ? <TaskOriginBadge task={task} /> : <span />}
                  {dueDate}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Draggable>
  );
}
