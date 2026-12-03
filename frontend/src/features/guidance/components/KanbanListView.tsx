import React from 'react';
import { Calendar, ChevronRight, Plus } from 'lucide-react';
import { Draggable, Droppable } from '@hello-pangea/dnd';
import type { Task, TaskStatus, KanbanColumn as KanbanColumnItem } from '../../../types';
import { ColumnActionsMenu } from './ColumnActionsMenu';
import { TaskOriginBadge } from './TaskOriginBadge';
import { KANBAN_COLOR_OPTIONS } from '../constants/kanbanColors';
import { isTaskOverdue } from '../utils/taskMeta';

interface KanbanListViewProps {
  columns: KanbanColumnItem[];
  tasksByColumn: (slug: string) => Task[];
  getIcon: (slug: string) => React.ReactNode;
  isCollapsed: (slug: string) => boolean;
  onToggleCollapse: (slug: string) => void;
  onTaskClick: (task: Task) => void;
  onOpenCreateTask?: (status: TaskStatus) => void;
  isAdvisor?: boolean;
  compact?: boolean;
  onEditColumn?: (col: KanbanColumnItem) => void;
  onDeleteColumn?: (col: KanbanColumnItem) => void;
  onMoveColumnLeft?: (col: KanbanColumnItem) => void;
  onMoveColumnRight?: (col: KanbanColumnItem) => void;
}

const MENU_TRIGGER =
  'flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

function accentFor(color?: string) {
  return KANBAN_COLOR_OPTIONS.find((c) => c.value === color)?.dot ?? 'bg-slate-400';
}

export function KanbanListView({
  columns,
  tasksByColumn,
  getIcon,
  isCollapsed,
  onToggleCollapse,
  onTaskClick,
  onOpenCreateTask,
  isAdvisor,
  compact = false,
  onEditColumn,
  onDeleteColumn,
  onMoveColumnLeft,
  onMoveColumnRight,
}: KanbanListViewProps) {
  return (
    <div className="space-y-3" data-tour="kanban-board">
      {columns.map((col, index) => {
        const tasks = tasksByColumn(col.slug);
        const collapsed = isCollapsed(col.slug);
        const status = col.slug as TaskStatus;
        const groupId = `kanban-list-${col.id ?? col.slug}`;

        return (
          <section key={col.id || col.slug} aria-labelledby={`${groupId}-title`} className="rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className={`flex items-center gap-2 rounded-t-xl py-1.5 pr-2 pl-1.5 ${collapsed ? 'rounded-b-xl' : 'border-b border-slate-100'}`}>
              <button
                type="button"
                onClick={() => onToggleCollapse(col.slug)}
                aria-expanded={!collapsed}
                aria-controls={groupId}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1.5 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronRight
                  size={16}
                  className={`shrink-0 text-slate-400 transition-transform duration-150 ${collapsed ? '' : 'rotate-90'}`}
                  aria-hidden="true"
                />
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accentFor(col.color)}`} aria-hidden="true" />
                <span className="shrink-0">{getIcon(col.slug)}</span>
                <h3 id={`${groupId}-title`} className="min-w-0 truncate text-sm font-semibold text-slate-900">
                  {col.title}
                </h3>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
                  {tasks.length}
                  <span className="sr-only"> {tasks.length === 1 ? 'tarefa' : 'tarefas'}</span>
                </span>
              </button>

              {onOpenCreateTask && (
                <button
                  type="button"
                  onClick={() => onOpenCreateTask(status)}
                  aria-label={`Adicionar tarefa em ${col.title}`}
                  title={`Adicionar tarefa em ${col.title}`}
                  className={`${MENU_TRIGGER} hover:text-blue-600`}
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              )}
              {isAdvisor && (
                <ColumnActionsMenu
                  column={col}
                  canMoveLeft={index > 0}
                  canMoveRight={index < columns.length - 1}
                  onEdit={onEditColumn}
                  onDelete={onDeleteColumn}
                  onMoveLeft={onMoveColumnLeft}
                  onMoveRight={onMoveColumnRight}
                  moveLabels={{ left: 'Mover para cima', right: 'Mover para baixo' }}
                  triggerClassName={MENU_TRIGGER}
                />
              )}
            </div>

            {!collapsed && (
              <div id={groupId}>
                {!compact && tasks.length > 0 && (
                  <div className="hidden grid-cols-[minmax(0,1fr)_8.5rem_6.5rem] gap-3 border-b border-slate-100 px-4 py-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400 sm:grid">
                    <span>Tarefa</span>
                    <span>Origem</span>
                    <span>Prazo</span>
                  </div>
                )}
                <Droppable droppableId={col.slug}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`min-h-2 transition-colors ${snapshot.isDraggingOver ? 'bg-blue-50/60' : ''}`}
                    >
                      {tasks.map((task, taskIndex) => {
                        const overdue = isTaskOverdue(task, col.slug);
                        return (
                          <Draggable key={task.id} draggableId={String(task.id)} index={taskIndex}>
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                role="button"
                                tabIndex={0}
                                onClick={() => onTaskClick(task)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') onTaskClick(task);
                                }}
                                className={`group grid cursor-pointer items-center gap-x-3 gap-y-1 border-b border-slate-100 px-4 last:border-b-0 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                                  compact ? 'grid-cols-[auto_minmax(0,1fr)_auto] py-2' : 'grid-cols-[minmax(0,1fr)_auto] py-2.5 sm:grid-cols-[minmax(0,1fr)_8.5rem_6.5rem]'
                                } ${dragSnapshot.isDragging ? 'rounded-lg bg-white shadow-lg ring-2 ring-blue-500/70' : ''}`}
                              >
                                {compact && <TaskOriginBadge task={task} variant="dot" />}
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900 group-hover:text-blue-700" title={task.title}>
                                    {task.title}
                                  </p>
                                  {!compact && task.description && (
                                    <p className="truncate text-xs text-slate-500">{task.description}</p>
                                  )}
                                </div>
                                {!compact && (
                                  <div className="hidden sm:block">
                                    <TaskOriginBadge task={task} />
                                  </div>
                                )}
                                <span
                                  className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                                    overdue ? 'font-semibold text-red-600' : 'text-slate-500'
                                  }`}
                                  title={overdue ? 'Prazo vencido' : undefined}
                                >
                                  {task.time_estimate ? (
                                    <>
                                      <Calendar size={12} aria-hidden="true" />
                                      {new Date(task.time_estimate).toLocaleDateString('pt-BR')}
                                    </>
                                  ) : (
                                    <span className="text-slate-300" aria-label="Sem prazo">—</span>
                                  )}
                                </span>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>

                {onOpenCreateTask && (
                  <button
                    type="button"
                    onClick={() => onOpenCreateTask(status)}
                    className="flex w-full items-center gap-1.5 rounded-b-xl border-t border-slate-100 px-4 py-2.5 text-left text-xs font-semibold text-slate-500 hover:bg-blue-50/50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                  >
                    <Plus size={14} aria-hidden="true" /> Adicionar tarefa
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
