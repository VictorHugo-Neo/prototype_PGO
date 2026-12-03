import type { Task, KanbanColumn, Meeting } from '../../../../types';
import { SectionCard } from '../../../../components/SectionCard';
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 w-full">
      <SectionCard
        title="Progresso"
        description="Próxima ação, andamento das tarefas e próxima reunião"
        ariaLabel="Resumo do progresso da orientação"
        data-testid="student-progress-overview"
        data-tour="guidance-progress"
        bodyClassName="grid grid-cols-2 overflow-hidden rounded-b-xl lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]"
      >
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
      </SectionCard>
    </div>
  );
}
