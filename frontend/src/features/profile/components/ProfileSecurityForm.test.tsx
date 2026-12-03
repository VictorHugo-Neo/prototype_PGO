import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProfileSecurityForm } from './ProfileSecurityForm';

function fill(current: string, next: string, confirm: string) {
  fireEvent.change(screen.getByLabelText(/senha atual/i), { target: { value: current } });
  fireEvent.change(screen.getByLabelText(/^nova senha/i), { target: { value: next } });
  fireEvent.change(screen.getByLabelText(/confirmar nova senha/i), { target: { value: confirm } });
  fireEvent.click(screen.getByRole('button', { name: /atualizar senha/i }));
}

describe('ProfileSecurityForm', () => {
  it('validates password matching before submitting', () => {
    const handleSubmit = vi.fn();
    render(<ProfileSecurityForm onSubmit={handleSubmit} isSaving={false} />);

    fill('senhaatual1', 'novasenha123', 'outrasenha123');

    expect(screen.getByText(/as senhas digitadas não coincidem/i)).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('rejects new passwords shorter than 8 characters', () => {
    const handleSubmit = vi.fn();
    render(<ProfileSecurityForm onSubmit={handleSubmit} isSaving={false} />);

    fill('senhaatual1', '1234567', '1234567');

    expect(screen.getByText(/no mínimo 8 caracteres/i)).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('submits the current and the new password', () => {
    const handleSubmit = vi.fn();
    render(<ProfileSecurityForm onSubmit={handleSubmit} isSaving={false} />);

    fill('senhaatual1', 'novasenha123', 'novasenha123');

    expect(handleSubmit).toHaveBeenCalledWith('senhaatual1', 'novasenha123');
  });
});
