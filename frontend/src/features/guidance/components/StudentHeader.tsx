import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Plus,
  Camera,
  Users,
  Loader2,
  ChevronDown,
  Download,
  ExternalLink,
  GraduationCap,
  Clock,
  Pencil,
  Trash2,
  User as UserIcon,
  BellRing,
} from 'lucide-react';
import type { StudentGuidance } from '../../../types';
import { API_BASE_URL } from '../../../services/api';
import { NotificationBell } from '../../notifications/components/NotificationBell';
import { TourHelpButton } from '../../onboarding/components/TourHelpButton';

interface StudentHeaderProps {
  guidance: StudentGuidance;
  myUserId: number;
  meetingsCount: number;
  imgError: boolean;
  isGeneratingPdf?: boolean;
  onImgError: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpdateDefenseDate?: (date: string) => Promise<void>;
  onOpenDefenseModal?: () => void;
  onDeleteDefenseDate?: () => Promise<void>;
  onOpenMeetingsModal: () => void;
  onDownloadReport: () => void;
  onPreviewReport?: () => void;
  onOpenCreateTaskModal: () => void;
  onOpenCoadvisorModal?: () => void;
  onOpenNotificationModal?: () => void;
  onOpenGuide?: () => void;
}

function getDefenseDateMeta(defenseDate?: string | null) {
  if (!defenseDate) return null;
  const d = new Date(defenseDate);
  if (isNaN(d.getTime())) return null;

  const dateFormatted = d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeFormatted = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  let badgeText = '';
  let badgeClass = '';

  if (diffDays < 0) {
    badgeText = 'Realizada';
    badgeClass = 'bg-gray-100 text-gray-600 border border-gray-200';
  } else if (diffDays === 0) {
    badgeText = 'Hoje!';
    badgeClass = 'bg-purple-100 text-purple-700 border border-purple-200 font-bold';
  } else if (diffDays <= 7) {
    badgeText = `Faltam ${diffDays}d`;
    badgeClass = 'bg-amber-100 text-amber-800 border border-amber-200 font-bold';
  } else {
    badgeText = `Em ${diffDays}d`;
    badgeClass = 'bg-blue-100 text-blue-700 border border-blue-200';
  }

  return {
    dateFormatted,
    timeFormatted,
    badgeText,
    badgeClass,
  };
}

export function StudentHeader({
  guidance,
  myUserId,
  meetingsCount,
  imgError,
  isGeneratingPdf = false,
  onImgError,
  onFileChange,
  onOpenDefenseModal,
  onDeleteDefenseDate,
  onOpenMeetingsModal,
  onDownloadReport,
  onPreviewReport,
  onOpenCreateTaskModal,
  onOpenCoadvisorModal,
  onOpenNotificationModal,
  onOpenGuide,
}: StudentHeaderProps) {
  const navigate = useNavigate();
  const isStudent = myUserId === guidance.student.id;
  const isPrincipalAdvisor = Boolean(guidance.advisor && myUserId === guidance.advisor.id);
  const isAdvisor = !isStudent || Boolean(
    isPrincipalAdvisor ||
    (guidance.coadvisor && myUserId === guidance.coadvisor.id)
  );
  const defenseMeta = getDefenseDateMeta(guidance.defense_date);
  const [isReportMenuOpen, setIsReportMenuOpen] = useState(false);
  const reportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (reportMenuRef.current && !reportMenuRef.current.contains(event.target as Node)) {
        setIsReportMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsReportMenuOpen(false);
      }
    };

    if (isReportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isReportMenuOpen]);

  const handlePreviewClick = () => {
    setIsReportMenuOpen(false);
    if (onPreviewReport) {
      onPreviewReport();
    } else {
      onDownloadReport();
    }
  };

  const handleDownloadClick = () => {
    setIsReportMenuOpen(false);
    onDownloadReport();
  };

  const secondaryBtn =
    'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-9';

  const hasNotify = isAdvisor && Boolean(onOpenNotificationModal);
  const actionBtn = `${secondaryBtn} min-w-0 flex-1 sm:flex-none ${
    hasNotify ? 'max-sm:h-14 max-sm:flex-col max-sm:gap-0.5 max-sm:px-1.5' : ''
  }`;

  return (
    <header className="z-30 border-b border-slate-200 bg-white lg:sticky lg:top-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2 pt-3 pb-3 sm:flex-nowrap sm:pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="order-1 -ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:mt-1 sm:h-9 sm:w-9"
            aria-label="Voltar"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="order-3 flex w-full min-w-0 items-start gap-3 sm:order-2 sm:w-auto sm:flex-1" data-tour="guidance-info">
            <div className="relative shrink-0 group">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-base font-semibold text-blue-700 ring-1 ring-slate-200 sm:h-14 sm:w-14 sm:text-lg">
                {guidance.student.avatar_path && !imgError ? (
                  <img
                    src={`${API_BASE_URL}/${guidance.student.avatar_path.replace(/\\/g, '/')}`}
                    alt={`Foto de ${guidance.student.name}`}
                    className="h-full w-full object-cover"
                    onError={onImgError}
                  />
                ) : (
                  <span>{guidance.student.name.substring(0, 2).toUpperCase()}</span>
                )}
              </div>
              {isStudent && (
                <label className="absolute -right-0.5 -bottom-0.5 flex items-center justify-center rounded-full border-2 border-white bg-blue-600 p-1 text-white shadow-sm transition-all hover:scale-110 hover:bg-blue-700 active:scale-95 cursor-pointer focus-within:ring-2 focus-within:ring-blue-500">
                  <Camera size={12} aria-hidden="true" />
                  <input
                    type="file"
                    className="hidden"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={onFileChange}
                    aria-label="Alterar foto de perfil"
                  />
                </label>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-semibold leading-tight text-balance text-slate-900 sm:text-xl">{guidance.student.name}</h1>
              <p className="mt-1 text-xs leading-snug text-slate-500 sm:text-sm">
                Tema: <span className="font-medium text-blue-700">{guidance.theme}</span>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                {guidance.advisor && (
                  <span>
                    Orientador: <strong className="font-medium text-slate-800">{guidance.advisor.name}</strong>
                  </span>
                )}
                {guidance.coadvisor ? (
                  <span className="inline-flex items-center gap-1">
                    Coorientador: <strong className="font-medium text-indigo-700">{guidance.coadvisor.name}</strong>
                    {isPrincipalAdvisor && onOpenCoadvisorModal && (
                      <button
                        type="button"
                        onClick={onOpenCoadvisorModal}
                        data-testid="manage-coadvisor-btn"
                        className="rounded p-1 text-slate-400 transition-all hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        title="Alterar ou desvincular coorientador"
                        aria-label="Alterar ou desvincular coorientador"
                      >
                        <Pencil size={12} />
                      </button>
                    )}
                  </span>
                ) : (
                  isPrincipalAdvisor && onOpenCoadvisorModal && (
                    <button
                      type="button"
                      onClick={onOpenCoadvisorModal}
                      data-testid="add-coadvisor-btn"
                      className="inline-flex items-center gap-1 rounded-md border border-indigo-200/70 bg-indigo-50/70 px-2 py-1 text-[11px] font-medium text-indigo-700 transition-all hover:bg-indigo-100 hover:text-indigo-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="Adicionar docente coorientador a este projeto"
                    >
                      <GraduationCap size={12} aria-hidden="true" />
                      <span>+ Coorientador</span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="order-2 ml-auto flex shrink-0 items-center gap-1 sm:order-3 sm:mt-0.5">
            {onOpenGuide && <TourHelpButton onClick={onOpenGuide} />}
            <NotificationBell />
            <button
              type="button"
              onClick={() => navigate('/profile')}
              data-tour="header-profile"
              className="flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:h-9"
              aria-label="Acessar Meu Perfil"
            >
              <UserIcon size={17} aria-hidden="true" />
              <span className="hidden sm:inline">Meu Perfil</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div data-tour="guidance-defense" className="w-fit max-w-full">
            {defenseMeta ? (
              <div
                data-testid="defense-date-badge"
                className="flex w-fit items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pr-1.5 pl-2.5"
              >
                <GraduationCap size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[11px] font-semibold text-slate-500">Banca</span>
                  <span className="text-xs font-semibold tabular-nums text-slate-900">
                    {defenseMeta.dateFormatted} às {defenseMeta.timeFormatted}
                  </span>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${defenseMeta.badgeClass}`}>
                    {defenseMeta.badgeText}
                  </span>
                </div>

                {isAdvisor && onOpenDefenseModal && (
                  <div className="flex items-center gap-0.5 border-l border-slate-200 pl-1">
                    <button
                      type="button"
                      onClick={onOpenDefenseModal}
                      data-testid="edit-defense-date-btn"
                      className="rounded-md p-1.5 text-slate-400 transition-all hover:bg-blue-50 hover:text-blue-600 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      title="Reagendar data da banca"
                      aria-label="Reagendar data da banca"
                    >
                      <Pencil size={13} />
                    </button>
                    {onDeleteDefenseDate && (
                      <button
                        type="button"
                        onClick={onDeleteDefenseDate}
                        data-testid="delete-defense-date-btn"
                        className="rounded-md p-1.5 text-slate-400 transition-all hover:bg-red-50 hover:text-red-600 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                        title="Desmarcar data da banca"
                        aria-label="Desmarcar data da banca"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : isAdvisor && onOpenDefenseModal ? (
              <button
                type="button"
                onClick={onOpenDefenseModal}
                data-testid="schedule-defense-btn"
                className="group flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-blue-50/60 px-3 text-xs font-semibold text-blue-700 transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                title="Agendar data da apresentação da banca examinadora"
              >
                <Calendar size={14} className="text-blue-600 transition-transform group-hover:scale-110" aria-hidden="true" />
                <span>+ Agendar Data da Banca</span>
              </button>
            ) : (
              <div
                data-testid="defense-date-pending"
                className="flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500"
                title="A data da banca examinadora ainda não foi definida pelo orientador"
              >
                <Clock size={13} className="text-slate-400" aria-hidden="true" />
                <span>Banca: <strong className="font-semibold text-slate-700">A definir</strong></span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:flex-wrap sm:justify-start lg:justify-end">
            <button
              type="button"
              onClick={onOpenMeetingsModal}
              data-tour="guidance-meetings"
              className={actionBtn}
            >
              <Users size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
              <span className="max-w-full truncate">
                Reuniões <span className="tabular-nums text-slate-500">({meetingsCount})</span>
              </span>
            </button>

            {isAdvisor && onOpenNotificationModal && (
              <button
                type="button"
                onClick={onOpenNotificationModal}
                data-tour="guidance-notify"
                className={actionBtn}
                title="Enviar notificação direta para este aluno"
                aria-label="Notificar Aluno"
              >
                <BellRing size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
                <span className="truncate sm:hidden">Notificar</span>
                <span className="hidden sm:inline">Notificar Aluno</span>
              </button>
            )}

            <div className="relative min-w-0 flex-1 sm:flex-none" ref={reportMenuRef} data-tour="guidance-report">
              <button
                type="button"
                onClick={() => setIsReportMenuOpen((prev) => !prev)}
                disabled={isGeneratingPdf}
                aria-expanded={isReportMenuOpen}
                aria-haspopup="menu"
                aria-label="Ações de Relatório em PDF"
                className={`${actionBtn} w-full sm:w-auto ${
                  isGeneratingPdf ? 'cursor-not-allowed bg-slate-100 text-slate-400 hover:bg-slate-100 hover:text-slate-400' : ''
                }`}
              >
                {isGeneratingPdf ? (
                  <>
                    <Loader2 size={16} className="shrink-0 animate-spin text-blue-600" aria-hidden="true" />
                    <span className="truncate sm:hidden" aria-hidden="true">Gerando...</span>
                    <span className="sr-only sm:not-sr-only">Gerando PDF...</span>
                  </>
                ) : (
                  <>
                    <FileText size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
                    <span className="inline-flex max-w-full items-center gap-1">
                      <span className="truncate sm:hidden">Relatório</span>
                      <span className="hidden sm:inline">PDF Relatório</span>
                      <ChevronDown
                        size={14}
                        className={`shrink-0 text-slate-400 transition-transform ${isReportMenuOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </span>
                  </>
                )}
              </button>

              {isReportMenuOpen && !isGeneratingPdf && (
                <div
                  role="menu"
                  aria-orientation="vertical"
                  className="absolute right-0 z-50 mt-1.5 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg animate-in fade-in slide-in-from-top-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handlePreviewClick}
                    className="group flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 active:bg-blue-100 cursor-pointer"
                  >
                    <ExternalLink size={16} className="mt-0.5 shrink-0 text-blue-500 group-hover:text-blue-600" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-semibold">Visualizar Relatório</div>
                      <div className="text-[11px] text-slate-500 group-hover:text-blue-600">
                        Abrir em nova aba do navegador
                      </div>
                    </div>
                  </button>

                  <div className="my-1 h-px bg-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadClick}
                    className="group flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700 active:bg-emerald-100 cursor-pointer"
                  >
                    <Download size={16} className="mt-0.5 shrink-0 text-emerald-500 group-hover:text-emerald-600" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-semibold">Baixar Arquivo PDF</div>
                      <div className="text-[11px] text-slate-500 group-hover:text-emerald-600">
                        Download com formatação oficial
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenCreateTaskModal}
              data-tour="guidance-new-task"
              className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white shadow-[0_8px_20px_-4px_rgb(37_99_235/0.45)] transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:static sm:h-9 sm:rounded-lg sm:px-4 sm:text-xs sm:shadow-sm sm:hover:shadow sm:focus-visible:ring-offset-1"
            >
              <Plus size={18} className="sm:size-4" aria-hidden="true" /> Nova Tarefa
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
