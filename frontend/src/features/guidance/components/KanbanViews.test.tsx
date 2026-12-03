import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { KanbanBoard } from './KanbanBoard';
import type { KanbanColumn, Task } from '../../../types';

const columns: KanbanColumn[] = [
  { id: 1, guidance_id: 7, title: 'A Fazer', slug: 'pending', color: 'bg-gray-100', order: 0 },
  { id: 2, guidance_id: 7, title: 'Concluído', slug: 'completed', color: 'bg-emerald-50', order: 1 },
];

const tasks: Task[] = [
  {
    id: 1,
    title: 'Escrever introdução',
    description: 'Contextualizar o problema',
    status: 'pending',
    guidance_id: 7,
    time_estimate: '2020-01-10T12:00:00Z',
    creator: { id: 1, name: 'Prof. Ana', email: 'ana@uni.edu', type: 'advisor' },
  },
  {
    id: 2,
    title: 'Definir tema',
    status: 'completed',
    guidance_id: 7,
    time_estimate: '2020-01-10T12:00:00Z',
  },
];

function renderBoard(props: Partial<React.ComponentProps<typeof KanbanBoard>> = {}) {
  return render(
    <KanbanBoard tasks={tasks} columns={columns} onDragEnd={() => {}} onTaskClick={() => {}} {...props} />
  );
}

describe('KanbanBoard views', () => {
  beforeEach(() => window.localStorage.clear());

  it('switches to the list view and remembers the choice', () => {
    const { unmount } = renderBoard();
    fireEvent.click(screen.getByRole('button', { name: /lista/i }));

    expect(screen.getByRole('button', { name: /lista/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('region', { name: /etapas do quadro/i })).not.toBeInTheDocument();
    expect(screen.getByText('Escrever introdução')).toBeInTheDocument();

    unmount();
    renderBoard();
    expect(screen.getByRole('button', { name: /lista/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('collapses a list group and hides its tasks', () => {
    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: /lista/i }));

    const toggle = screen.getByRole('button', { name: /a fazer/i, expanded: true });
    fireEvent.click(toggle);

    expect(screen.getByRole('button', { name: /a fazer/i, expanded: false })).toBeInTheDocument();
    expect(screen.queryByText('Escrever introdução')).not.toBeInTheDocument();
    expect(screen.getByText('Definir tema')).toBeInTheDocument();
  });

  it('collapses a board column and expands it back', () => {
    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: /recolher coluna "a fazer"/i }));

    expect(screen.queryByText('Escrever introdução')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /expandir coluna "a fazer"/i }));
    expect(screen.getByText('Escrever introdução')).toBeInTheDocument();
  });

  it('collapses and expands every stage at once', () => {
    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: /recolher todas as etapas/i }));

    expect(screen.queryByText('Escrever introdução')).not.toBeInTheDocument();
    expect(screen.queryByText('Definir tema')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /expandir todas as etapas/i }));
    expect(screen.getByText('Definir tema')).toBeInTheDocument();
  });

  it('hides descriptions in compact mode', () => {
    renderBoard();
    expect(screen.getByText('Contextualizar o problema')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /compacto/i }));
    expect(screen.queryByText('Contextualizar o problema')).not.toBeInTheDocument();
    expect(screen.getByText('Escrever introdução')).toBeInTheDocument();
  });

  it('flags overdue dates only outside the completed stage', () => {
    renderBoard();
    const overdue = screen.getAllByTitle('Prazo vencido');
    expect(overdue).toHaveLength(1);
    expect(within(overdue[0].closest('[role="button"]') as HTMLElement).getByText('Escrever introdução')).toBeInTheDocument();
  });

  it('shows prominent create buttons for task and column', () => {
    const onOpenCreateTask = vi.fn();
    renderBoard({ isAdvisor: true, onOpenCreateTask, onAddColumn: vi.fn().mockResolvedValue({}) });

    fireEvent.click(screen.getByRole('button', { name: /^nova tarefa$/i }));
    expect(onOpenCreateTask).toHaveBeenCalledWith('pending');

    fireEvent.click(screen.getByRole('button', { name: /^nova coluna$/i }));
    expect(screen.getByRole('textbox', { name: /título da etapa/i })).toBeInTheDocument();
  });
});
