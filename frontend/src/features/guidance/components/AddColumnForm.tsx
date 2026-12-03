import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { KANBAN_COLOR_OPTIONS } from '../constants/kanbanColors';

interface AddColumnFormProps {
  onSubmit: (title: string, color: string) => Promise<unknown>;
  onCancel: () => void;
  className?: string;
}

const DEFAULT_COLOR = 'bg-purple-50';

export function AddColumnForm({ onSubmit, onCancel, className = '' }: AddColumnFormProps) {
  const [title, setTitle] = useState('');
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmit(title.trim(), color);
      setTitle('');
      setColor(DEFAULT_COLOR);
      onCancel();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      className={`bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-800">Nova Coluna</h4>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 text-gray-400 hover:text-gray-700 rounded-md hover:bg-gray-100 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
          aria-label="Cancelar adição de coluna"
        >
          <X size={16} />
        </button>
      </div>

      <div>
        <label htmlFor="new-column-title" className="block text-xs font-medium text-gray-600 mb-1">
          Título da Etapa *
        </label>
        <input
          id="new-column-title"
          type="text"
          required
          autoFocus
          maxLength={60}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Revisão, Testes, Impedimentos..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 hover:border-gray-300 transition-colors"
        />
      </div>

      <div>
        <span className="block text-xs font-medium text-gray-600 mb-1.5">Cor da Coluna</span>
        <div className="flex flex-wrap gap-2">
          {KANBAN_COLOR_OPTIONS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setColor(c.value)}
              title={c.label}
              aria-label={`Cor ${c.label}`}
              aria-pressed={color === c.value}
              className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full ${c.value} border-2 cursor-pointer hover:scale-110 active:scale-95 ${
                color === c.value ? 'ring-2 ring-blue-500 ring-offset-1 border-blue-500 scale-110' : `${c.border} hover:border-gray-400`
              } transition-all`}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-800 rounded-lg transition-all cursor-pointer active:scale-95"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!title.trim() || isSubmitting}
          className="px-4 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-all flex items-center gap-1.5 shadow-sm hover:shadow active:scale-95 cursor-pointer disabled:cursor-not-allowed"
        >
          {isSubmitting && <Loader2 size={13} className="animate-spin" />}
          {isSubmitting ? 'Salvando...' : 'Adicionar'}
        </button>
      </div>
    </form>
  );
}
