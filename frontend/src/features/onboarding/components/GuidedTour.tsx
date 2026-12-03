import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { TourDefinition, TourStep } from '../types';

interface GuidedTourProps {
  tour: TourDefinition;
  isOpen: boolean;
  /** Na primeira vez o guia é obrigatório: sem botão de fechar/pular e sem ESC. */
  mandatory: boolean;
  onFinish: () => void;
  onClose: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const HIGHLIGHT_PADDING = 8;
const TOOLTIP_WIDTH = 340;
const TOOLTIP_GAP = 14;

function findTarget(step: TourStep): HTMLElement | null {
  if (!step.target) return null;
  const elements = document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`);
  // Usa o primeiro elemento realmente visível (ignora os ocultos por breakpoint).
  for (const el of Array.from(elements)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

export function GuidedTour({ tour, isOpen, mandatory, onFinish, onClose }: GuidedTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [tooltipHeight, setTooltipHeight] = useState(0);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const primaryButtonRef = useRef<HTMLButtonElement>(null);

  // Mantém apenas os passos cujo elemento existe na tela neste momento.
  const steps = useMemo(() => {
    if (!isOpen) return [];
    return tour.steps.filter((s) => !s.target || findTarget(s) !== null);
  }, [isOpen, tour]);

  useEffect(() => {
    if (isOpen) setStepIndex(0);
  }, [isOpen, tour.id]);

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  const measure = useCallback(() => {
    if (!step) return;
    const el = findTarget(step);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step]);

  // Rola até o elemento destacado e mede sua posição.
  useLayoutEffect(() => {
    if (!isOpen || !step) return;
    const el = findTarget(step);
    if (el) {
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    }
    measure();
    const timeout = window.setTimeout(measure, 350);
    return () => window.clearTimeout(timeout);
  }, [isOpen, step, measure]);

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, measure]);

  useLayoutEffect(() => {
    if (tooltipRef.current) setTooltipHeight(tooltipRef.current.offsetHeight);
  }, [step, rect]);

  useEffect(() => {
    if (isOpen) primaryButtonRef.current?.focus();
  }, [isOpen, stepIndex]);

  const goNext = useCallback(() => {
    if (isLast) onFinish();
    else setStepIndex((i) => i + 1);
  }, [isLast, onFinish]);

  const goBack = useCallback(() => setStepIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !mandatory) onClose();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goBack();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, mandatory, onClose, goNext, goBack]);

  if (!isOpen || !step) return null;

  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const tooltipW = Math.min(TOOLTIP_WIDTH, viewportW - 24);

  const highlight = rect && {
    top: rect.top - HIGHLIGHT_PADDING,
    left: rect.left - HIGHLIGHT_PADDING,
    width: rect.width + HIGHLIGHT_PADDING * 2,
    height: rect.height + HIGHLIGHT_PADDING * 2,
  };

  let tooltipStyle: React.CSSProperties;
  if (highlight) {
    const spaceBelow = viewportH - (highlight.top + highlight.height);
    const placeBelow = spaceBelow >= tooltipHeight + TOOLTIP_GAP || spaceBelow > highlight.top;
    let top = placeBelow
      ? highlight.top + highlight.height + TOOLTIP_GAP
      : highlight.top - tooltipHeight - TOOLTIP_GAP;
    top = Math.max(12, Math.min(top, viewportH - tooltipHeight - 12));
    let left = highlight.left + highlight.width / 2 - tooltipW / 2;
    left = Math.max(12, Math.min(left, viewportW - tooltipW - 12));
    tooltipStyle = { top, left, width: tooltipW };
  } else {
    tooltipStyle = {
      top: '50%',
      left: '50%',
      width: tooltipW,
      transform: 'translate(-50%, -50%)',
    };
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[1000]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-tour-title"
      aria-describedby="guided-tour-content"
      data-testid="guided-tour"
    >
      {/* Camada que bloqueia cliques fora do guia */}
      <div className="absolute inset-0" />

      {highlight ? (
        <>
          {/* Recorte: escurece tudo, exceto a área ensinada */}
          <div
            className="absolute rounded-xl pointer-events-none transition-all duration-300 ease-out"
            style={{
              ...highlight,
              boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.65)',
            }}
          />
          {/* Borda de destaque pulsante */}
          <div
            data-testid="guided-tour-highlight"
            className="absolute rounded-xl pointer-events-none ring-4 ring-blue-500 transition-all duration-300 ease-out"
            style={highlight}
          >
            <span className="absolute inset-0 rounded-xl ring-4 ring-blue-400/70 animate-ping" />
          </div>
        </>
      ) : (
        <div className="absolute inset-0 bg-slate-900/65" />
      )}

      <div
        ref={tooltipRef}
        className="absolute bg-white rounded-2xl shadow-2xl p-5 transition-[top,left] duration-300 ease-out"
        style={tooltipStyle}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">
              {tour.title} · {stepIndex + 1} de {steps.length}
            </p>
            <h2 id="guided-tour-title" className="text-base font-bold text-gray-900 mt-0.5">
              {step.title}
            </h2>
          </div>
          {!mandatory && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
              aria-label="Fechar guia"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <p id="guided-tour-content" className="text-sm text-gray-600 leading-relaxed">
          {step.content}
        </p>

        <div className="flex items-center gap-1 mt-4" aria-hidden="true">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === stepIndex ? 'w-5 bg-blue-600' : i < stepIndex ? 'w-1.5 bg-blue-300' : 'w-1.5 bg-gray-200'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 mt-4">
          <button
            type="button"
            onClick={goBack}
            disabled={stepIndex === 0}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer disabled:opacity-0 disabled:pointer-events-none"
          >
            <ChevronLeft size={14} /> Voltar
          </button>
          <button
            ref={primaryButtonRef}
            type="button"
            onClick={goNext}
            className="flex items-center gap-1 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
          >
            {isLast ? 'Concluir' : (
              <>
                Próximo <ChevronRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
