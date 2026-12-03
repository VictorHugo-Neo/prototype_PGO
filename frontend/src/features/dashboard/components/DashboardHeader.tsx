import { User, LogOut, BellRing, Plus, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NotificationBell } from '../../notifications/components/NotificationBell';
import { TourHelpButton } from '../../onboarding/components/TourHelpButton';

interface DashboardHeaderProps {
  onLogout: () => void;
  onOpenNotificationModal: () => void;
  onOpenLinkModal: () => void;
  onOpenGuide?: () => void;
}

export function DashboardHeader({
  onLogout,
  onOpenNotificationModal,
  onOpenLinkModal,
  onOpenGuide,
}: DashboardHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_auto_auto] items-start lg:items-center gap-x-3 gap-y-4 pb-1">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-3xl font-extrabold text-gray-900 tracking-tight text-balance">
            Dashboard de Orientação
          </h1>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 shrink-0">
            <Sparkles size={11} className="text-blue-500" />
            Orientador
          </span>
        </div>
        <p className="hidden sm:block text-sm text-gray-500 mt-1">
          Gestão de prazos de bancas, acompanhamento de orientandos e fluxos de tese
        </p>
      </div>

      <div className="flex items-center bg-white border border-slate-200 p-1 rounded-xl shadow-xs gap-0.5">
        <HeaderUtilities onLogout={onLogout} onOpenGuide={onOpenGuide} navigate={navigate} />
      </div>

      <div className="col-span-2 lg:col-span-1 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenNotificationModal}
          data-tour="advisor-notify"
          className="flex-1 lg:flex-none justify-center bg-white border border-slate-200 hover:bg-gray-50 text-gray-700 hover:text-blue-700 px-3.5 h-11 lg:h-10 rounded-xl flex items-center gap-2 text-sm font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-[0.99]"
          title="Criar e enviar notificação para orientandos"
        >
          <BellRing size={16} className="text-blue-600 shrink-0" />
          <span>Notificar</span>
        </button>

        <button
          type="button"
          onClick={onOpenLinkModal}
          data-tour="advisor-new-guidance"
          className="flex-1 lg:flex-none justify-center bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white px-3.5 h-11 lg:h-10 rounded-xl flex items-center gap-1.5 text-sm font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <Plus size={17} />
          <span>Nova Orientação</span>
        </button>
      </div>
    </header>
  );
}

interface HeaderUtilitiesProps {
  onLogout: () => void;
  onOpenGuide?: () => void;
  navigate: ReturnType<typeof useNavigate>;
}

function HeaderUtilities({ onLogout, onOpenGuide, navigate }: HeaderUtilitiesProps) {
  const iconButton =
    'p-2.5 lg:p-2 text-gray-500 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2';

  return (
    <>
      {onOpenGuide && <TourHelpButton onClick={onOpenGuide} />}
      <NotificationBell />
      <button
        type="button"
        onClick={() => navigate('/profile')}
        data-tour="header-profile"
        className={`${iconButton} hover:text-gray-900 hover:bg-gray-100 focus-visible:ring-blue-500`}
        title="Meu Perfil"
        aria-label="Meu Perfil"
      >
        <User size={18} />
      </button>
      <button
        type="button"
        onClick={onLogout}
        className={`${iconButton} hover:text-rose-600 hover:bg-rose-50 focus-visible:ring-rose-500`}
        title="Sair"
        aria-label="Sair"
      >
        <LogOut size={18} />
      </button>
    </>
  );
}
