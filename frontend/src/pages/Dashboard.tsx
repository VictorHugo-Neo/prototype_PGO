import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, BarChart3, ChevronDown, LayoutGrid, Activity, Users } from 'lucide-react';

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
import { SectionHeader } from '../components/SectionHeader';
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

        <section id="secao-resumo" aria-label="Indicadores chave" data-tour="advisor-kpis" className="space-y-3 sm:space-y-4 scroll-mt-20 lg:scroll-mt-6">
          <SectionHeader icon={LayoutGrid} title="Resumo" description="Visão geral das suas orientações" />
          <KpiCards stats={stats} />
        </section>

        <section id="secao-painel" aria-label="Painel de métricas e acompanhamento" className="space-y-3 sm:space-y-4 scroll-mt-20 lg:scroll-mt-6" data-tour="advisor-metrics">
          <SectionHeader icon={Activity} title="Painel do Orientador" description="Prazos, alertas e andamento das tarefas" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 bg-white border border-slate-200 p-2 sm:px-4 sm:py-2.5 rounded-2xl shadow-xs">
            <div className="hidden sm:flex items-center min-w-0">
              <p className="text-[11px] text-gray-500 truncate">
                {metricsTab === 'practical'
                  ? 'Prazos de bancas, acompanhamento preventivo e reuniões pendentes'
                  : 'Distribuição agregada das colunas do Kanban e ranking'}
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <div className="flex-1 sm:flex-none grid grid-cols-2 bg-gray-100/90 p-0.5 rounded-xl text-sm sm:text-xs">
                <button
                  type="button"
                  onClick={() => setMetricsTab('practical')}
                  className={`flex items-center justify-center gap-1.5 px-3 h-10 sm:h-auto sm:py-1 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    metricsTab === 'practical'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Calendar size={13} />
                  <span>Prazos & Atenção</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMetricsTab('kanban')}
                  className={`flex items-center justify-center gap-1.5 px-3 h-10 sm:h-auto sm:py-1 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    metricsTab === 'kanban'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <BarChart3 size={13} />
                  <span>Fluxo Kanban</span>
                </button>
              </div>

              <button
                type="button"
                onClick={toggleCharts}
                className="p-2.5 sm:p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                title={showCharts ? 'Recolher métricas' : 'Expandir métricas'}
                aria-label={showCharts ? 'Recolher métricas' : 'Expandir métricas'}
              >
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-200 ${showCharts ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          </div>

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
        </section>

        <section id="secao-orientacoes" aria-label="Orientações ativas" className="space-y-3 sm:space-y-4 scroll-mt-20 lg:scroll-mt-6" data-tour="advisor-guidances">
          <div className="flex flex-col gap-3 sm:gap-4">
            <SectionHeader
              icon={Users}
              title="Suas Orientações"
              description="Acompanhe o progresso das tarefas e reuniões de cada estudante"
              badge={
                <span className="text-xs font-semibold px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded-full tabular-nums">
                  {guidances.length}
                </span>
              }
            />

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
          </div>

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
            <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center space-y-2 shadow-xs">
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
        </section>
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
