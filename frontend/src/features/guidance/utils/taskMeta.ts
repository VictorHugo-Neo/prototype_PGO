import type { Task } from '../../../types';

export type TaskOrigin = 'advisor' | 'coadvisor' | 'student';

export function getTaskOrigin(task: Task): TaskOrigin | null {
  if (task.creator_role) return task.creator_role;
  if (task.creator?.type === 'advisor') return 'advisor';
  if (task.creator?.type === 'student') return 'student';
  return null;
}

export function isTaskOverdue(task: Task, columnSlug: string) {
  if (!task.time_estimate || columnSlug === 'completed') return false;
  const due = new Date(task.time_estimate);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

export function formatTaskDate(value: string) {
  return new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}
