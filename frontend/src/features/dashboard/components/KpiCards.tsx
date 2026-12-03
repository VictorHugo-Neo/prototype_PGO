import type { DashboardStats } from '../../../types';

interface KpiCardsProps {
  stats: DashboardStats | null;
}

const CARD = 'bg-white border border-slate-200 p-3.5 sm:p-4 rounded-xl flex flex-col';
const LABEL = 'text-xs sm:text-sm text-slate-500';
const VALUE = 'mt-1 text-2xl font-semibold text-slate-900 tabular-nums';
const HINT = 'mt-auto pt-1 text-xs text-slate-500';

export function KpiCards({ stats }: KpiCardsProps) {
  const completedTasksCount =
    stats?.completed_tasks ??
    stats?.task_stats.find((t) => t.name.toLowerCase().includes('conclu'))?.value ??
    0;

  const totalTasksCount =
    stats?.total_tasks ??
    (stats?.task_stats ? stats.task_stats.reduce((acc, t) => acc + t.value, 0) : 0);

  const inProgressTasksCount =
    stats?.in_progress_tasks ??
    stats?.task_stats.find((t) => t.name.toLowerCase().includes('andamento'))?.value ??
    0;

  const overallProgress =
    stats?.overall_progress ??
    (totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0);

  const pendingMeetings = stats?.pending_meetings || 0;

  return (
    <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className={CARD}>
        <dt className={LABEL}>Total de alunos</dt>
        <dd className={VALUE}>{stats?.total_students || 0}</dd>
        <dd className={HINT}>Orientações ativas</dd>
      </div>

      <div className={CARD}>
        <dt className={LABEL}>Tarefas concluídas</dt>
        <dd className="mt-1 flex items-baseline justify-between gap-2">
          <span className="flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">{completedTasksCount}</span>
            <span className="text-xs text-slate-500 tabular-nums">de {totalTasksCount}</span>
          </span>
          <span className="text-xs font-semibold text-slate-700 tabular-nums">{overallProgress}%</span>
        </dd>
        <dd className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div className="h-full rounded-full bg-blue-600 transition-[width] duration-500" style={{ width: `${overallProgress}%` }} />
        </dd>
      </div>

      <div className={CARD}>
        <dt className={LABEL}>Em andamento</dt>
        <dd className={VALUE}>{inProgressTasksCount}</dd>
        <dd className={HINT}>Tarefas em execução</dd>
      </div>

      <div className={CARD}>
        <dt className={LABEL}>Reuniões pendentes</dt>
        <dd className={VALUE}>{pendingMeetings}</dd>
        <dd className={pendingMeetings > 0 ? `${HINT} font-medium text-amber-700` : HINT}>
          {pendingMeetings > 0 ? 'Aguardando resposta' : 'Tudo em dia'}
        </dd>
      </div>
    </dl>
  );
}
