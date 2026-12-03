import { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Send,
  Paperclip,
  Download,
  Loader2,
  Pencil,
  Trash2,
  Calendar,
  AlertTriangle,
  Check,
  GraduationCap,
  User,
} from 'lucide-react';
import type { Task, Comment, Attachment, TaskStatus, TaskUpdatePayload, KanbanColumn } from '../../../types';
import { attachmentService } from '../../../services/api';

interface TaskDetailsModalProps {
  task: Task;
  comments: Comment[];
  attachments: Attachment[];
  columns?: KanbanColumn[];
  onClose: () => void;
  onUpdateStatus: (taskId: number, newStatus: TaskStatus) => Promise<void>;
  onUpdateTask: (taskId: number, data: TaskUpdatePayload) => Promise<Task>;
  onDeleteTask: (taskId: number) => Promise<void>;
  onAddComment: (taskId: number, content: string) => Promise<void>;
  onUploadAttachment: (taskId: number, file: File) => Promise<void>;
  onDeleteAttachment?: (attachmentId: number) => Promise<void>;
  /** Editar o conteúdo e excluir: orientador ou quem criou a tarefa (o backend também confere). */
  canManage?: boolean;
}

export function TaskDetailsModal({
  task,
  comments,
  attachments,
  columns,
  onClose,
  onUpdateStatus,
  onUpdateTask,
  onDeleteTask,
  onAddComment,
  onUploadAttachment,
  onDeleteAttachment,
  canManage = true,
}: TaskDetailsModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingAttachmentId, setConfirmingAttachmentId] = useState<number | null>(null);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<number | null>(null);
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || '');
  const [editTimeEstimate, setEditTimeEstimate] = useState(
    task.time_estimate ? task.time_estimate.split('T')[0] : ''
  );
  const [editStatus, setEditStatus] = useState<TaskStatus>(task.status);
  const [isSaving, setIsSaving] = useState(false);

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditTimeEstimate(task.time_estimate ? task.time_estimate.split('T')[0] : '');
    setEditStatus(task.status);
    setIsEditing(false);
    setIsConfirmingDelete(false);
  }, [task]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || isSaving) return;

    setIsSaving(true);
    try {
      await onUpdateTask(task.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
        time_estimate: editTimeEstimate || null,
        status: editStatus,
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Erro ao atualizar tarefa:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditTimeEstimate(task.time_estimate ? task.time_estimate.split('T')[0] : '');
    setEditStatus(task.status);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteTask(task.id);
      onClose();
    } catch (error) {
      console.error('Erro ao excluir tarefa:', error);
      setIsDeleting(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      await onAddComment(task.id, newComment);
      setNewComment('');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isUploading) return;

    setIsUploading(true);
    try {
      await onUploadAttachment(task.id, file);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleDownloadAttachment = async (file: Attachment) => {
    if (downloadingAttachmentId !== null) return;
    setDownloadingAttachmentId(file.id);
    try {
      await attachmentService.download(file);
    } catch {
      alert('Erro ao baixar o arquivo.');
    } finally {
      setDownloadingAttachmentId(null);
    }
  };

  const handleConfirmDeleteAttachment = async (attachmentId: number) => {
    if (!onDeleteAttachment || deletingAttachmentId !== null) return;
    setDeletingAttachmentId(attachmentId);
    try {
      await onDeleteAttachment(attachmentId);
    } finally {
      setDeletingAttachmentId(null);
      setConfirmingAttachmentId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-task-title"
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-150">
        <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50/50">
          <div className="space-y-1 pr-4 flex-1">
            {!isEditing ? (
              <>
                <h3 id="modal-task-title" className="text-xl font-bold text-gray-800 break-words">
                  {task.title}
                </h3>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <label htmlFor="task-status-select" className="text-xs text-gray-500 font-medium">
                      Status:
                    </label>
                    <select
                      id="task-status-select"
                      value={task.status}
                      onChange={(e) => onUpdateStatus(task.id, e.target.value as TaskStatus)}
                      className="text-xs bg-white border border-gray-200 rounded px-2 py-1 font-medium text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {columns && columns.length > 0 ? (
                        columns.map((c) => (
                          <option key={c.id || c.slug} value={c.slug}>
                            {c.title}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="pending">A Fazer</option>
                          <option value="in_progress">Em Andamento</option>
                          <option value="completed">Concluído</option>
                        </>
                      )}
                    </select>
                  </div>

                  {task.time_estimate && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-white border border-gray-200 px-2 py-1 rounded">
                      <Calendar size={13} className="text-blue-600" aria-hidden="true" />
                      <span>{new Date(task.time_estimate).toLocaleDateString('pt-BR')}</span>
                    </div>
                  )}

                  {task.creator && (() => {
                    const creatorRole = task.creator_role || (task.creator.type === 'advisor' ? 'advisor' : 'student');
                    const isCoadvisor = creatorRole === 'coadvisor';
                    const isAdvisor = creatorRole === 'advisor';
                    const roleLabel = isCoadvisor ? 'Coorientador' : (isAdvisor ? 'Orientador' : 'Aluno');
                    const badgeClass = isCoadvisor
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : (isAdvisor
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200');

                    return (
                      <div
                        data-testid="task-creator-info"
                        className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded font-medium border ${badgeClass}`}
                        title={task.creator.email ? `E-mail: ${task.creator.email}` : undefined}
                      >
                        {isCoadvisor || isAdvisor ? (
                          <GraduationCap size={13} className={isCoadvisor ? "text-indigo-600" : "text-purple-600"} aria-hidden="true" />
                        ) : (
                          <User size={13} className="text-emerald-600" aria-hidden="true" />
                        )}
                        <span>
                          Criada por:{' '}
                          <strong className="text-gray-800">{task.creator.name}</strong> ({roleLabel})
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : (
              <h3 id="modal-task-title" className="text-lg font-bold text-gray-800">
                Editar Tarefa
              </h3>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {!isEditing && canManage && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(true);
                    setIsConfirmingDelete(false);
                  }}
                  className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                  title="Editar dados da tarefa"
                  aria-label="Editar dados da tarefa"
                >
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(true)}
                  className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500"
                  title="Excluir tarefa"
                  aria-label="Excluir tarefa"
                >
                  <Trash2 size={18} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Fechar modal"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {isConfirmingDelete && (
          <div className="bg-red-50 border-b border-red-100 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-100">
            <div className="flex items-center gap-2.5 text-red-700 text-sm">
              <AlertTriangle size={18} className="shrink-0 text-red-600" />
              <span>
                Deseja excluir esta tarefa permanentemente? Seus anexos e mensagens serão removidos.
              </span>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(false)}
                disabled={isDeleting}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-100 active:scale-95 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 active:scale-95 transition-all flex items-center gap-1.5 shadow-sm hover:shadow cursor-pointer disabled:cursor-not-allowed"
              >
                {isDeleting && <Loader2 size={12} className="animate-spin" />}
                {isDeleting ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label htmlFor="edit-task-title" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Título da Tarefa *
                </label>
                <input
                  id="edit-task-title"
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="edit-task-desc" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Descrição
                </label>
                <textarea
                  id="edit-task-desc"
                  rows={4}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Descreva detalhes, objetivos ou referências..."
                  className="w-full border border-gray-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-task-date" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                    Prazo Estimado
                  </label>
                  <input
                    id="edit-task-date"
                    type="date"
                    value={editTimeEstimate}
                    onChange={(e) => setEditTimeEstimate(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-700"
                  />
                </div>
                <div>
                  <label htmlFor="edit-task-status" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                    Status
                  </label>
                  <select
                    id="edit-task-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-700 bg-white"
                  >
                    {columns && columns.length > 0 ? (
                      columns.map((c) => (
                        <option key={c.id || c.slug} value={c.slug}>
                          {c.title}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="pending">A Fazer</option>
                        <option value="in_progress">Em Andamento</option>
                        <option value="completed">Concluído</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-800 active:scale-95 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!editTitle.trim() || isSaving}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow active:scale-95 cursor-pointer disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          ) : (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Descrição
              </h4>
              {task.description ? (
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100 whitespace-pre-wrap">
                  {task.description}
                </p>
              ) : (
                <p className="text-xs text-gray-400 italic bg-gray-50/50 p-3 rounded-lg border border-dashed border-gray-200">
                  Nenhuma descrição detalhada informada. Clique em editar para adicionar.
                </p>
              )}
            </div>
          )}

          {!isEditing && (
            <>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Arquivos Anexados
                  </h4>
                  <label className="cursor-pointer text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1">
                    {isUploading ? (
                      <>
                        <Loader2 size={12} className="animate-spin" /> Enviando...
                      </>
                    ) : (
                      <>
                        <Paperclip size={12} /> + Adicionar
                      </>
                    )}
                    <input
                      type="file"
                      className="hidden"
                      onChange={handleFileChange}
                      disabled={isUploading}
                    />
                  </label>
                </div>

                {attachments.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">Nenhum arquivo anexado a esta tarefa.</p>
                ) : (
                  <div className="space-y-2">
                    {attachments.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg border border-gray-100 text-sm"
                      >
                        <span className="truncate max-w-[300px] text-gray-700 font-medium">
                          {file.filename}
                        </span>
                        {confirmingAttachmentId === file.id ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs text-red-600 font-medium">Remover?</span>
                            <button
                              type="button"
                              onClick={() => handleConfirmDeleteAttachment(file.id)}
                              disabled={deletingAttachmentId === file.id}
                              className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors cursor-pointer disabled:opacity-60"
                              aria-label={`Confirmar remoção de ${file.filename}`}
                            >
                              {deletingAttachmentId === file.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                'Sim'
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingAttachmentId(null)}
                              disabled={deletingAttachmentId === file.id}
                              className="px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-200 rounded-md transition-colors cursor-pointer"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(file)}
                              disabled={downloadingAttachmentId === file.id}
                              className="text-gray-500 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-all cursor-pointer hover:scale-110 active:scale-95 disabled:opacity-60"
                              aria-label={`Baixar arquivo ${file.filename}`}
                              title="Baixar arquivo"
                            >
                              {downloadingAttachmentId === file.id ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Download size={16} />
                              )}
                            </button>
                            {onDeleteAttachment && (
                              <button
                                type="button"
                                onClick={() => setConfirmingAttachmentId(file.id)}
                                className="text-gray-500 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-all cursor-pointer hover:scale-110 active:scale-95"
                                aria-label={`Remover arquivo ${file.filename}`}
                                title="Remover arquivo"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1">
                  <MessageSquare size={14} /> Mensagens e Feedbacks
                </h4>

                <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">Nenhum comentário registrado.</p>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                        <div className="flex justify-between items-center text-xs text-gray-400 mb-1">
                          <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                            {comment.user_name}
                            {comment.user_role && (
                              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                comment.user_role === 'coadvisor'
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : comment.user_role === 'advisor'
                                  ? 'bg-purple-100 text-purple-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}>
                                {comment.user_role === 'coadvisor' ? 'Coorientador' : comment.user_role === 'advisor' ? 'Orientador' : 'Aluno'}
                              </span>
                            )}
                          </span>
                          <span>{new Date(comment.created_at).toLocaleString('pt-BR')}</span>
                        </div>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Escreva uma mensagem ou tire uma dúvida..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 hover:border-gray-300 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!newComment.trim() || isSubmittingComment}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1 shadow-sm hover:shadow active:scale-95 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isSubmittingComment ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
