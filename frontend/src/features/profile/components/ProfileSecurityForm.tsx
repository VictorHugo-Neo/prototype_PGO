import { useState } from 'react';
import { Lock, Loader2, KeyRound } from 'lucide-react';
import { MIN_PASSWORD_LENGTH } from '../../../utils/password';
import { PasswordInput } from '../../../components/PasswordInput';

interface ProfileSecurityFormProps {
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
  isSaving: boolean;
}

export function ProfileSecurityForm({ onSubmit, isSaving }: ProfileSecurityFormProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`A nova senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    await onSubmit(currentPassword, password);
    setCurrentPassword('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4"
    >
      <div className="pb-3 border-b border-gray-100">
        <h2 className="text-sm font-bold text-gray-800">Segurança & Acesso</h2>
        <p className="text-[11px] text-gray-500">Ao trocar a senha, as sessões abertas em outros aparelhos são encerradas.</p>
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="profile-current-pwd" className="block text-xs font-semibold text-gray-700 mb-1">
          Senha Atual
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-3 text-gray-400" size={17} aria-hidden="true" />
          <PasswordInput
            id="profile-current-pwd"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full pl-9 pr-10 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            placeholder="Sua senha atual"
          />
        </div>
      </div>

      <div>
        <label htmlFor="profile-pwd" className="block text-xs font-semibold text-gray-700 mb-1">
          Nova Senha
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-3 text-gray-400" size={17} aria-hidden="true" />
          <PasswordInput
            id="profile-pwd"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-9 pr-10 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            autoComplete="new-password"
            placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="profile-confirm-pwd" className="block text-xs font-semibold text-gray-700 mb-1">
          Confirmar Nova Senha
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-3 text-gray-400" size={17} aria-hidden="true" />
          <PasswordInput
            id="profile-confirm-pwd"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full pl-9 pr-10 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            placeholder="Repita a nova senha"
          />
        </div>
      </div>

      <div className="flex justify-end pt-3">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 bg-gray-800 hover:bg-gray-900 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg text-xs transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer disabled:cursor-not-allowed"
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
          <span>{isSaving ? 'Atualizando...' : 'Atualizar Senha'}</span>
        </button>
      </div>
    </form>
  );
}
