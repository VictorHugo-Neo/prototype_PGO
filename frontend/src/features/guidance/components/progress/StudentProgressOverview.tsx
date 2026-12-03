import { TrendingUp } from 'lucide-react';
import type { Task, KanbanColumn, Meeting } from '../../../../types';
import { SectionHeader } from '../../../../components/SectionHeader';
import { useStudentProgressMetrics } from '../../hooks/useStudentProgressMetrics';
import { StudentNextAction } from './StudentNextAction';
import { StudentNextMeeting } from './StudentNextMeeting';
import { StudentProgressMeter } from './StudentProgressMeter';

interface StudentProgressOverviewProps {
  tasks: Task[];
  columns?: KanbanColumn[];
  meetings: Meeting[];
  onTaskClick: (task: Task) => void;
  onOpenCreateTask?: () => void;
  onOpenMeetingsModal: () => void;
}

export function StudentProgressOverview({
  tasks,
  columns,
  meetings,
  onTaskClick,
  onOpenCreateTask,
  onOpenMeetingsModal,
}: StudentProgressOverviewProps) {
  const {
    totalTasks,
    completedTasks,
    completionPercentage,
    nextTask,
    nextTaskColumnTitle,
    nextStepState,
    upcomingMeeting,
  } = useStudentProgressMetrics(tasks, columns, meetings);

  return (
    <section
      data-testid="student-progress-overview"
      data-tour="guidance-progress"
      aria-label="Resumo do progresso da orientação"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-2 w-full space-y-3 sm:space-y-4"
    >
      <SectionHeader icon={TrendingUp} title="Progresso" description="Próxima ação, andamento das tarefas e próxima reunião" />
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <StudentNextAction
          nextTask={nextTask}
          columnTitle={nextTaskColumnTitle}
          nextStepState={nextStepState}
          onTaskClick={onTaskClick}
          onOpenCreateTask={onOpenCreateTask}
        />
        <StudentProgressMeter
          totalTasks={totalTasks}
          completedTasks={completedTasks}
          completionPercentage={completionPercentage}
        />
        <StudentNextMeeting meeting={upcomingMeeting} onOpenMeetings={onOpenMeetingsModal} />
      </div>
    </section>
  );
}
