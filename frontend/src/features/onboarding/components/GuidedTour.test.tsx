import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { GuidedTour } from './GuidedTour';
import { TourHelpButton } from './TourHelpButton';
import { useTour } from '../hooks/useTour';
import { clearTourCache } from '../storage';
import { userService } from '../../../services/api';
import type { TourDefinition } from '../types';

vi.mock('../../../services/api', () => ({
  userService: {
    getMe: vi.fn(),
    completeTour: vi.fn(),
  },
}));

const getMe = vi.mocked(userService.getMe);
const completeTour = vi.mocked(userService.completeTour);

function mockServerTours(tours: string[]) {
  getMe.mockResolvedValue({ id: 7, name: 'A', email: 'a@a.com', type: 'student', completed_tours: tours });
}

async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
}

const tour: TourDefinition = {
  id: 'profile',
  title: 'Guia de Teste',
  steps: [
    { title: 'Boas-vindas', content: 'Introdução' },
    { target: 'alvo', title: 'Parte destacada', content: 'Explica o alvo' },
    { target: 'inexistente', title: 'Passo oculto', content: 'Não deve aparecer' },
  ],
};

function fakeToken(id: number) {
  const payload = btoa(JSON.stringify({ sub: 'a@a.com', id, type: 'student' }));
  return `x.${payload}.y`;
}

function Harness() {
  const t = useTour('profile', true);
  return (
    <div>
      <TourHelpButton onClick={t.openTour} />
      <div data-tour="alvo">Elemento alvo</div>
      <GuidedTour
        tour={tour}
        isOpen={t.isOpen}
        mandatory={t.mandatory}
        onFinish={t.finishTour}
        onClose={t.closeTour}
      />
    </div>
  );
}

describe('GuidedTour / useTour', () => {
  beforeEach(() => {
    localStorage.clear();
    clearTourCache();
    getMe.mockReset();
    completeTour.mockReset().mockResolvedValue({ id: 7, name: 'A', email: 'a@a.com', type: 'student' });
    mockServerTours([]);
    localStorage.setItem('pgo_token', fakeToken(7));
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = vi.fn();
    // jsdom não calcula layout: simula um elemento visível
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 100, left: 100, width: 200, height: 40, bottom: 140, right: 300, x: 100, y: 100, toJSON: () => ({}),
    } as DOMRect);
  });

  it('abre obrigatoriamente na primeira vez, destaca o alvo e salva no servidor ao concluir', async () => {
    render(<Harness />);
    await flush();

    expect(screen.getByTestId('guided-tour')).toBeInTheDocument();
    expect(screen.queryByLabelText('Fechar guia')).not.toBeInTheDocument();
    expect(screen.getByText('1 de 2', { exact: false })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('guided-tour')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Próximo'));
    expect(screen.getByText('Parte destacada')).toBeInTheDocument();
    expect(screen.getByTestId('guided-tour-highlight')).toBeInTheDocument();
    expect(screen.queryByText('Passo oculto')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Concluir'));
    expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();
    await flush();
    expect(completeTour).toHaveBeenCalledWith('profile');
  });

  it('não abre sozinho se o servidor diz que já foi visto e pode ser reaberto pelo botão de ajuda', async () => {
    mockServerTours(['profile']);
    render(<Harness />);
    await flush();
    expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Ver guia'));
    expect(screen.getByTestId('guided-tour')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Fechar guia'));
    expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();
  });

  it('usa a cópia local se a API estiver indisponível', async () => {
    getMe.mockRejectedValue(new Error('offline'));
    localStorage.setItem('pgo_tour_seen:7:profile', 'true');
    render(<Harness />);
    await flush();
    expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();
  });

  it('não confia na cópia local quando o servidor responde', async () => {
    localStorage.setItem('pgo_tour_seen:7:profile', 'true');
    mockServerTours([]);
    render(<Harness />);
    await flush();
    expect(screen.getByTestId('guided-tour')).toBeInTheDocument();
  });
});
