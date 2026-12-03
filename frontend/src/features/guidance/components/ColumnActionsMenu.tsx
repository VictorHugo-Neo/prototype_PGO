import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import type { KanbanColumn as KanbanColumnItem } from '../../../types';

interface ColumnActionsMenuProps {
  column: KanbanColumnItem;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
  onEdit?: (col: KanbanColumnItem) => void;
  onDelete?: (col: KanbanColumnItem) => void;
  onMoveLeft?: (col: KanbanColumnItem) => void;
  onMoveRight?: (col: KanbanColumnItem) => void;
  moveLabels?: { left: string; right: string };
  triggerClassName?: string;
}

const ITEM =
  'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent focus-visible:outline-none focus-visible:bg-slate-100';

export function ColumnActionsMenu({
  column,
  canMoveLeft,
  canMoveRight,
  onEdit,
  onDelete,
  onMoveLeft,
  onMoveRight,
  moveLabels = { left: 'Mover para a esquerda', right: 'Mover para a direita' },
  triggerClassName = '',
}: ColumnActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!onEdit && !onDelete && !onMoveLeft && !onMoveRight) return null;

  const run = (fn?: (col: KanbanColumnItem) => void) => () => {
    setOpen(false);
    fn?.(column);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Mais ações da coluna "${column.title}"`}
        title="Mais ações"
        className={triggerClassName}
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={`Ações da coluna "${column.title}"`}
          className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        >
          {onEdit && (
            <button type="button" role="menuitem" onClick={run(onEdit)} className={ITEM}>
              <Pencil size={13} aria-hidden="true" /> Editar coluna
            </button>
          )}
          {onMoveLeft && (
            <button type="button" role="menuitem" onClick={run(onMoveLeft)} disabled={!canMoveLeft} className={ITEM}>
              <ChevronLeft size={14} aria-hidden="true" /> {moveLabels.left}
            </button>
          )}
          {onMoveRight && (
            <button type="button" role="menuitem" onClick={run(onMoveRight)} disabled={!canMoveRight} className={ITEM}>
              <ChevronRight size={14} aria-hidden="true" /> {moveLabels.right}
            </button>
          )}
          {onDelete && (
            <>
              <div className="my-1 h-px bg-slate-100" role="separator" />
              <button
                type="button"
                role="menuitem"
                onClick={run(onDelete)}
                className={`${ITEM} text-red-600 hover:bg-red-50 hover:text-red-700 focus-visible:bg-red-50`}
              >
                <Trash2 size={13} aria-hidden="true" /> Excluir coluna
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
