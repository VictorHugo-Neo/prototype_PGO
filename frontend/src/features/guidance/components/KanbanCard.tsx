import { Calendar, GraduationCap, User } from 'lucide-react';
import { Draggable } from '@hello-pangea/dnd';
import type { Task } from '../../../types';

interface KanbanCardProps {
  task: Task;
  index: number;
  onClick: (task: Task) => void;
}

export function KanbanCard({ task, index, onClick }: KanbanCardProps) {
  const isCoadvisor = task.creator_role === 'coadvisor';
  const isAdvisor = !isCoadvisor && (task.creator_role === 'advisor' || (!task.creator_role && task.creator?.type === 'advisor'));
  const isStudent = task.creator_role === 'student' || (!task.creator_role && task.creator?.type === 'student');

  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(task)}
          style={{ ...provided.draggableProps.style }}
          className={`group relative rounded-lg border border-slate-200 bg-white p-3 shadow-2xs transition-[border-color,box-shadow,transform] duration-150 hover:border-slate-300 hover:shadow-sm active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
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
          <h4 className="break-words text-sm font-medium leading-snug text-slate-900 line-clamp-3 transition-colors group-hover:text-blue-700">{task.title}</h4>
          {task.description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500 line-clamp-2">{task.description}</p>
          )}

          {(task.creator || task.time_estimate) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {task.creator ? (
                <div>
                  {isCoadvisor && (
                    <span
                      data-testid="badge-coadvisor"
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700"
                      title={`Criada pelo coorientador: ${task.creator.name}`}
                    >
                      <GraduationCap size={11} aria-hidden="true" />
                      Coorientador
                    </span>
                  )}
                  {isAdvisor && (
                    <span
                      data-testid="badge-advisor"
                      className="inline-flex items-center gap-1 rounded-full border border-purple-200/80 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700"
                      title={`Criada pelo orientador: ${task.creator.name}`}
                    >
                      <GraduationCap size={11} aria-hidden="true" />
                      Orientador
                    </span>
                  )}
                  {isStudent && (
                    <span
                      data-testid="badge-student"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                      title={`Criada pelo aluno: ${task.creator.name}`}
                    >
                      <User size={11} aria-hidden="true" />
                      Aluno
                    </span>
                  )}
                </div>
              ) : (
                <span />
              )}
              {task.time_estimate && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-slate-500 transition-colors group-hover:text-blue-700">
                  <Calendar size={11} aria-hidden="true" />
                  {new Date(task.time_estimate).toLocaleDateString('pt-BR')}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </Draggable>
  );
}
