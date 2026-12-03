import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, BarChart3, ChevronDown } from 'lucide-react';

import type { StudentGuidance, DashboardStats } from '../types';
import { guidanceService, statsService, authService } from '../services/api';

import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { DashboardHeader } from '../features/dashboard/components/DashboardHeader';
import { KpiCards } from '../features/dashboard/components/KpiCards';
import { TaskStatusChart } from '../features/dashboard/components/TaskStatusChart';
import { StudentRankingChart } from '../features/dashboard/components/StudentRankingChart';
import { GuidanceCard } from '../features/dashboard/components/GuidanceCard';
import { GuidanceCompactList } from '../features/dashboard/components/GuidanceCompactList';
import {
  GuidanceFilterBar,
  type GuidanceFilterType,
  type GuidanceSortOption,
} from '../features/dashboard/components/GuidanceFilterBar';
import { AdvisorPracticalMetrics } from '../features/dashboard/components/AdvisorPracticalMetrics';
import { LinkStudentModal } from '../features/dashboard/components/LinkStudentModal';
import { SendNotificationModal } from '../features/notifications/components/SendNotificationModal';
import { DashboardSectionNav } from '../features/dashboard/components/DashboardSectionNav';
import { SectionCard } from '../components/SectionCard';
import { GuidedTour } from '../features/onboarding/components/GuidedTour';
import { useTour } from '../features/onboarding/hooks/useTour';
import { TOURS } from '../features/onboarding/tours';

export default function Dashboard() {
  const navigate = useNavigate();
  const [guidances, setGuidances] = useState<StudentGuidance[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [selectedStudentForNotif, setSelectedStudentForNotif] = useState<number | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<GuidanceFilterType>('all');
  const [sortBy, setSortBy] = useState<GuidanceSortOption>('name');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    const saved = localStorage.getItem('pgo_advisor_view_mode');
    return saved === 'list' ? 'list' : 'grid';
  });

  const [showCharts, setShowCharts] = useState<boolean>(() => {
    const saved = localStorage.getItem('pgo_advisor_show_charts');
    return saved === null ? true : saved === 'true';
  });

  const [metricsTab, setMetricsTab] = useState<'practical' | 'kanban'>('practical');
  const tour = useTour('advisor-dashboard', !loading);

  const sections = useMemo(
    () => [
      { id: 'secao-resumo', label: 'Resumo' },
      { id: 'secao-painel', label: 'Painel' },
      { id: 'secao-orientacoes', label: 'Alunos', count: guidances.length },
    ],
    [guidances.length]
  );

  const loadDashboard = useCallback(async () => {
    try {
      const [gData, sData] = await Promise.all([
        guidanceService.getMyStudents(),
        statsService.getDashboard(),
      ]);
      setGuidances(gData);
      setStats(sData);
    } catch (error: unknown) {
      console.error('Erro ao carregar dados do dashboard:', error);
      const axiosError = error as { response?: { status?: number } };
      if (axiosError?.response?.status === 401) {
        authService.logout();
        navigate('/', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLinkStudent = async (
    email: string,
    theme: string,
    defenseDate?: string,
    coadvisorEmail?: string
  ) => {
    const created = await guidanceService.linkStudent(email, theme, defenseDate, coadvisorEmail);
    await loadDashboard();
    return created;
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/');
  };

  const toggleCharts = () => {
    setShowCharts((prev) => {
      const next = !prev;
      localStorage.setItem('pgo_advisor_show_charts', String(next));
      return next;
    });
  };

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('pgo_advisor_view_mode', mode);
  };

  const filterCounts = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let pendingMeetings = 0;

    guidances.forEach((g) => {
      const summary = stats?.guidances_summary?.[String(g.id)];
      const prog = summary?.progress ?? 0;
      if (prog === 100) completed++;
      else inProgress++;

      if ((summary?.pending_meetings ?? 0) > 0) pendingMeetings++;
    });

    return {
      all: guidances.length,
      in_progress: inProgress,
      completed,
      pending_meetings: pendingMeetings,
    };
  }, [guidances, stats]);

  const filteredAndSortedGuidances = useMemo(() => {
    const filtered = guidances.filter((g) => {
      const summary = stats?.guidances_summary?.[String(g.id)];
      const matchesSearch =
        searchQuery.trim() === '' ||
        g.student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.theme.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (activeFilter === 'completed') {
        return (summary?.progress ?? 0) === 100;
      }
      if (activeFilter === 'in_progress') {
        return (summary?.progress ?? 0) < 100;
      }
      if (activeFilter === 'pending_meetings') {
        return (summary?.pending_meetings ?? 0) > 0;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') {
        return a.student.name.localeCompare(b.student.name, 'pt-BR');
      }
      const progA = stats?.guidances_summary?.[String(a.id)]?.progress ?? 0;
      const progB = stats?.guidances_summary?.[String(b.id)]?.progress ?? 0;
      if (sortBy === 'progress_desc') {
        return progB - progA;
      }
      if (sortBy === 'progress_asc') {
        return progA - progB;
      }
      if (sortBy === 'defense_date') {
        if (!a.defense_date) return 1;
        if (!b.defense_date) return -1;
        return new Date(a.defense_date).getTime() - new Date(b.defense_date).getTime();
      }
      return 0;
    });
  }, [guidances, stats, searchQuery, activeFilter, sortBy]);

  if (loading) {
    return <LoadingSpinner fullScreen message="Carregando painel de orientações..." />;
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-10">
        <DashboardHeader
          onLogout={handleLogout}
          onOpenNotificationModal={() => {
            setSelectedStudentForNotif(undefined);
            setIsNotificationModalOpen(true);
          }}
          onOpenLinkModal={() => setIsLinkModalOpen(true)}
          onOpenGuide={tour.openTour}
        />

        <DashboardSectionNav sections={sections} />

        <SectionCard
          id="secao-resumo"
          variant="plain"
          title="Resumo"
          description="Visão geral das suas orientações"
          data-tour="advisor-kpis"
        >
          <KpiCards stats={stats} />
        </SectionCard>

        <SectionCard
          id="secao-painel"
          title="Painel do Orientador"
          description={
            metricsTab === 'practical'
              ? 'Prazos de bancas, acompanhamento preventivo e reuniões pendentes'
              : 'Distribuição agregada das colunas do Kanban e ranking'
          }
          data-tour="advisor-metrics"
          bodyClassName={showCharts ? 'bg-slate-50 rounded-b-xl p-3 sm:p-4' : 'hidden'}
          actions={
            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="flex-1 md:flex-none grid grid-cols-2 bg-slate-100 p-0.5 rounded-lg text-sm sm:text-xs">
                <button
                  type="button"
                  onClick={() => setMetricsTab('practical')}
                  aria-pressed={metricsTab === 'practical'}
                  className={`flex items-center justify-center gap-1.5 px-3 h-10 sm:h-8 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    metricsTab === 'practical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Calendar size={13} aria-hidden="true" />
                  <span>Prazos e atenção</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMetricsTab('kanban')}
                  aria-pressed={metricsTab === 'kanban'}
                  className={`flex items-center justify-center gap-1.5 px-3 h-10 sm:h-8 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    metricsTab === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 size={13} aria-hidden="true" />
                  <span>Fluxo Kanban</span>
                </button>
              </div>

              <button
                type="button"
                onClick={toggleCharts}
                aria-expanded={showCharts}
                className="p-2.5 sm:p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                title={showCharts ? 'Recolher métricas' : 'Expandir métricas'}
                aria-label={showCharts ? 'Recolher métricas' : 'Expandir métricas'}
              >
                <ChevronDown size={16} className={`transition-transform duration-200 ${showCharts ? 'rotate-180' : ''}`} />
              </button>
            </div>
          }
        >
          {showCharts && (
            <div className="animate-fadeIn">
              {metricsTab === 'practical' ? (
                <AdvisorPracticalMetrics
                  guidances={guidances}
                  stats={stats}
                  onNotifyStudent={(studentId) => {
                    setSelectedStudentForNotif(studentId);
                    setIsNotificationModalOpen(true);
                  }}
                />
              ) : (
                <section aria-label="Gráficos de desempenho" className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                  <TaskStatusChart data={stats?.task_stats} />
                  <StudentRankingChart data={stats?.student_ranking} />
                </section>
              )}
            </div>
          )}
        </SectionCard>

        <SectionCard
          id="secao-orientacoes"
          variant="plain"
          title="Suas Orientações"
          description="Acompanhe o progresso das tarefas e reuniões de cada estudante"
          data-tour="advisor-guidances"
          bodyClassName="space-y-4"
          badge={<span className="text-sm font-medium text-slate-400 tabular-nums">{guidances.length}</span>}
        >
          {guidances.length > 0 && (
            <GuidanceFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              counts={filterCounts}
              sortBy={sortBy}
              onSortByChange={setSortBy}
              viewMode={viewMode}
              onViewModeChange={handleViewModeChange}
            />
          )}

          {guidances.length === 0 ? (
            <EmptyState
              title="Nenhum aluno orientado no momento"
              description="Vincule um estudante pelo e-mail institucional para começar a acompanhar seu cronograma e tarefas."
              action={{
                label: '+ Vincular Primeiro Aluno',
                onClick: () => setIsLinkModalOpen(true),
              }}
            />
          ) : filteredAndSortedGuidances.length === 0 ? (
            <div className="p-8 bg-white border border-slate-200 rounded-xl text-center space-y-2">
              <p className="text-sm font-medium text-gray-700">Nenhuma orientação encontrada com os filtros atuais.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
                className="text-xs text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer transition-colors"
              >
                Limpar filtros de busca
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <GuidanceCompactList
              guidances={filteredAndSortedGuidances}
              stats={stats}
              onNotifyStudent={(studentId) => {
                setSelectedStudentForNotif(studentId);
                setIsNotificationModalOpen(true);
              }}
              onNavigateGuidance={(id) => navigate(`/guidance/${id}`)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {filteredAndSortedGuidances.map((guidance) => (
                <GuidanceCard
                  key={guidance.id}
                  guidance={guidance}
                  summary={stats?.guidances_summary?.[String(guidance.id)]}
                  onNotify={(studentId) => {
                    setSelectedStudentForNotif(studentId);
                    setIsNotificationModalOpen(true);
                  }}
                />
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <LinkStudentModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        onLink={handleLinkStudent}
      />

      <SendNotificationModal
        isOpen={isNotificationModalOpen}
        onClose={() => {
          setIsNotificationModalOpen(false);
          setSelectedStudentForNotif(undefined);
        }}
        guidances={guidances}
        initialStudentId={selectedStudentForNotif}
        initialTargetType={selectedStudentForNotif ? 'individual' : 'all'}
      />

      <GuidedTour
        tour={TOURS['advisor-dashboard']}
        isOpen={tour.isOpen}
        mandatory={tour.mandatory}
        onFinish={tour.finishTour}
        onClose={tour.closeTour}
      />
    </div>
  );
}
