import { HelpCircle } from 'lucide-react';

interface TourHelpButtonProps {
  onClick: () => void;
  label?: string;
  showLabel?: boolean;
}

export function TourHelpButton({ onClick, label = 'Ver guia', showLabel = false }: TourHelpButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-tour="tour-help"
      className="flex items-center gap-1.5 p-2.5 lg:p-2 text-gray-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      title="Ver guia de uso desta tela"
      aria-label={label}
    >
      <HelpCircle size={17} aria-hidden="true" />
      {showLabel && <span>{label}</span>}
    </button>
  );
}
