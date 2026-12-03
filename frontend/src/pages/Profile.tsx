import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Trash2 } from 'lucide-react';
import { userService, guidanceService, authService } from '../services/api';
import type { User, StudentGuidance } from '../types';
import type { ProfileFormData, ProfileStatusMessage } from '../features/profile/types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SectionCard } from '../components/SectionCard';
import { ProfileHeader } from '../features/profile/components/ProfileHeader';
import { ProfileAvatarSection } from '../features/profile/components/ProfileAvatarSection';
import { ProfileAcademicCard } from '../features/profile/components/ProfileAcademicCard';
import { ProfilePersonalForm } from '../features/profile/components/ProfilePersonalForm';
import { ProfileSecurityForm } from '../features/profile/components/ProfileSecurityForm';
import { ProfileDeleteModal } from '../features/profile/components/ProfileDeleteModal';
import { GuidedTour } from '../features/onboarding/components/GuidedTour';
import { useTour } from '../features/onboarding/hooks/useTour';
import { TOURS } from '../features/onboarding/tours';

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [guidance, setGuidance] = useState<StudentGuidance | null>(null);
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [statusMessage, setStatusMessage] = useState<ProfileStatusMessage | null>(null);
  const tour = useTour('profile', !loading && user !== null);

  const loadProfile = useCallback(async () => {
    try {
      const userData = await userService.getMe();
      setUser(userData);
      if (userData.type === 'student') {
        try {
          const guidanceData = await guidanceService.getStudentGuidance();
          setGuidance(guidanceData);
        } catch {
          setGuidance(null);
        }
      }
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSavePersonal = async (data: ProfileFormData) => {
    setIsSavingPersonal(true);
    setStatusMessage(null);
    try {
      const updated = await userService.updateMe({
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
      });
      setUser(updated);
      setStatusMessage({ type: 'success', text: 'Dados pessoais atualizados com sucesso!' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setStatusMessage({ type: 'error', text: axiosErr.response?.data?.detail || 'Erro ao atualizar dados.' });
    } finally {
      setIsSavingPersonal(false);
    }
  };

  const handleSaveSecurity = async (currentPassword: string, newPassword: string) => {
    setIsSavingSecurity(true);
    setStatusMessage(null);
    try {
      await userService.changePassword(currentPassword, newPassword);
      setStatusMessage({ type: 'success', text: 'Senha de acesso atualizada com sucesso!' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setStatusMessage({ type: 'error', text: axiosErr.response?.data?.detail || 'Erro ao atualizar senha.' });
    } finally {
      setIsSavingSecurity(false);
    }
  };

  const handleUploadAvatar = async (file: File) => {
    setIsAvatarBusy(true);
    setStatusMessage(null);
    try {
      const updated = await userService.uploadAvatar(file);
      setUser(updated);
      setStatusMessage({ type: 'success', text: 'Foto de perfil atualizada!' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setStatusMessage({ type: 'error', text: axiosErr.response?.data?.detail || 'Erro ao enviar foto.' });
    } finally {
      setIsAvatarBusy(false);
    }
  };

  const handleDeleteAvatar = async () => {
    setIsAvatarBusy(true);
    setStatusMessage(null);
    try {
      const updated = await userService.deleteAvatar();
      setUser(updated);
      setStatusMessage({ type: 'success', text: 'Foto de perfil removida!' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setStatusMessage({ type: 'error', text: axiosErr.response?.data?.detail || 'Erro ao remover foto.' });
    } finally {
      setIsAvatarBusy(false);
    }
  };

  const handleDeleteAccount = async (password: string) => {
    setIsDeletingAccount(true);
    setDeleteError('');
    try {
      await userService.deleteMe(password);
      authService.logout();
      navigate('/');
    } catch (err: unknown) {
      // O modal fica aberto com o motivo (senha errada, orientação sem coorientador...).
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setDeleteError(axiosErr.response?.data?.detail || 'Erro ao excluir conta.');
      setIsDeletingAccount(false);
    }
  };

  if (loading || !user) {
    return <LoadingSpinner fullScreen message="Carregando dados do perfil..." />;
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 flex justify-center items-start">
      <div className="max-w-2xl w-full space-y-8 sm:space-y-10">
        <ProfileHeader userType={user.type} onBack={() => navigate(-1)} onOpenGuide={tour.openTour} />

        {statusMessage && (
          <div
            role={statusMessage.type === 'error' ? 'alert' : 'status'}
            className={`p-4 rounded-xl text-xs font-medium flex items-center gap-2 ${
              statusMessage.type === 'error'
                ? 'bg-red-50 text-red-600 border border-red-200'
                : 'bg-green-50 text-green-700 border border-green-200'
            }`}
          >
            {statusMessage.type === 'success' && <Check size={16} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <SectionCard
          variant="plain"
          title="Sua Conta"
          description="Foto de perfil e vínculo acadêmico"
          bodyClassName="space-y-3 sm:space-y-4"
        >

          <div data-tour="profile-avatar">
            <ProfileAvatarSection
              name={user.name}
              avatarPath={user.avatar_path}
              onUpload={handleUploadAvatar}
              onDelete={handleDeleteAvatar}
              isLoading={isAvatarBusy}
            />
          </div>

          <div data-tour="profile-academic">
            <ProfileAcademicCard isStudent={user.type === 'student'} guidance={guidance} />
          </div>
        </SectionCard>

        <SectionCard
          variant="plain"
          title="Dados e Segurança"
          description="Informações pessoais, senha e exclusão da conta"
          bodyClassName="space-y-3 sm:space-y-4"
        >

          <div data-tour="profile-personal">
            <ProfilePersonalForm
              initialData={{ name: user.name, email: user.email, phone: user.phone || '' }}
              onSubmit={handleSavePersonal}
              isSaving={isSavingPersonal}
            />
          </div>

          <div data-tour="profile-security">
            <ProfileSecurityForm onSubmit={handleSaveSecurity} isSaving={isSavingSecurity} />
          </div>

          <div data-tour="profile-danger" className="p-5 bg-white rounded-2xl border border-red-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-red-600">Zona de Perigo</h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Excluir definitivamente sua conta e dados do sistema.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-all active:scale-95 cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Excluir Conta</span>
            </button>
          </div>
        </SectionCard>

        <ProfileDeleteModal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false);
            setDeleteError('');
          }}
          onConfirm={handleDeleteAccount}
          isDeleting={isDeletingAccount}
          errorMessage={deleteError}
        />

        <GuidedTour
          tour={TOURS.profile}
          isOpen={tour.isOpen}
          mandatory={tour.mandatory}
          onFinish={tour.finishTour}
          onClose={tour.closeTour}
        />
      </div>
    </div>
  );
}
