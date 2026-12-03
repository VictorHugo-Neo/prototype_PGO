import { GraduationCap, User } from 'lucide-react';
import type { Task } from '../../../types';
import { getTaskOrigin } from '../utils/taskMeta';

const ORIGIN_STYLE = {
  advisor: {
    label: 'Orientador',
    who: 'orientador',
    icon: GraduationCap,
    badge: 'border-purple-200/80 bg-purple-50 text-purple-700',
    dot: 'bg-purple-500',
  },
  coadvisor: {
    label: 'Coorientador',
    who: 'coorientador',
    icon: GraduationCap,
    badge: 'border-indigo-200/80 bg-indigo-50 text-indigo-700',
    dot: 'bg-indigo-500',
  },
  student: {
    label: 'Aluno',
    who: 'aluno',
    icon: User,
    badge: 'border-emerald-200/80 bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
  },
} as const;

interface TaskOriginBadgeProps {
  task: Task;
  variant?: 'badge' | 'dot';
}

export function TaskOriginBadge({ task, variant = 'badge' }: TaskOriginBadgeProps) {
  const origin = getTaskOrigin(task);
  if (!origin || !task.creator) return null;
  const style = ORIGIN_STYLE[origin];
  const title = `Criada pelo ${style.who}: ${task.creator.name}`;

  if (variant === 'dot') {
    return (
      <span data-testid={`badge-${origin}`} title={title} className="inline-flex shrink-0 items-center">
        <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
        <span className="sr-only">{style.label}</span>
      </span>
    );
  }

  const Icon = style.icon;
  return (
    <span
      data-testid={`badge-${origin}`}
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
    >
      <Icon size={11} aria-hidden="true" />
      {style.label}
    </span>
  );
}
