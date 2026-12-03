import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TaskDetailsModal } from './TaskDetailsModal';
import type { Task, Attachment, KanbanColumn } from '../../../types';
import { attachmentService } from '../../../services/api';

vi.mock('../../../services/api', () => ({
  attachmentService: { download: vi.fn().mockResolvedValue(undefined) },
}));

const task: Task = { id: 1, title: 'Revisão bibliográfica', status: 'pending', guidance_id: 1 };
const columns: KanbanColumn[] = [
  { id: 1, guidance_id: 1, title: 'A Fazer', slug: 'pending', color: 'bg-gray-100', order: 0 },
];
const attachments: Attachment[] = [
  { id: 10, filename: 'artigo.pdf', file_path: 'static/uploads/a.pdf', created_at: '2026-01-01', task_id: 1 },
  { id: 11, filename: 'notas.docx', file_path: 'static/uploads/b.docx', created_at: '2026-01-01', task_id: 1 },
];

function renderModal(onDeleteAttachment?: (id: number) => Promise<void>) {
  return render(
    <TaskDetailsModal
      task={task}
      comments={[]}
      attachments={attachments}
      columns={columns}
      onClose={() => {}}
      onUpdateStatus={async () => {}}
      onUpdateTask={async () => task}
      onDeleteTask={async () => {}}
      onAddComment={async () => {}}
      onUploadAttachment={async () => {}}
      onDeleteAttachment={onDeleteAttachment}
    />
  );
}

describe('TaskDetailsModal - baixar anexos', () => {
  it('baixa pelo serviço autenticado em vez de link público', async () => {
    renderModal();
    expect(document.querySelector('a[href*="static/uploads"]')).toBeNull();

    fireEvent.click(screen.getByLabelText('Baixar arquivo notas.docx'));
    await waitFor(() =>
      expect(attachmentService.download).toHaveBeenCalledWith(attachments[1])
    );
  });
});

describe('TaskDetailsModal - remover anexos', () => {
  it('pede confirmação e remove o anexo escolhido', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    renderModal(onDelete);

    fireEvent.click(screen.getByLabelText('Remover arquivo artigo.pdf'));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText('Confirmar remoção de artigo.pdf'));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(10));
  });

  it('cancela a remoção ao clicar em "Não"', () => {
    const onDelete = vi.fn();
    renderModal(onDelete);

    fireEvent.click(screen.getByLabelText('Remover arquivo notas.docx'));
    fireEvent.click(screen.getByText('Não'));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Remover arquivo notas.docx')).toBeInTheDocument();
  });

  it('não mostra o botão de remover sem handler', () => {
    renderModal(undefined);
    expect(screen.queryByLabelText('Remover arquivo artigo.pdf')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Baixar arquivo artigo.pdf')).toBeInTheDocument();
  });
});
