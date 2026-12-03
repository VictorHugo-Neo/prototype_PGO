import type { TourDefinition, TourId } from './types';

export const TOURS: Record<TourId, TourDefinition> = {
  'advisor-dashboard': {
    id: 'advisor-dashboard',
    title: 'Guia do Dashboard do Orientador',
    steps: [
      {
        title: 'Bem-vindo(a) ao PGO! 👋',
        content:
          'Este é o seu painel de orientador. Aqui você acompanha todos os seus orientandos, prazos de banca e o andamento das tarefas. Vamos conhecer cada parte em poucos passos.',
      },
      {
        target: 'advisor-new-guidance',
        title: 'Nova Orientação',
        content:
          'Comece por aqui: vincule um aluno pelo e-mail cadastrado, informe o tema do trabalho e, se quiser, já defina a data da banca e um coorientador.',
      },
      {
        target: 'advisor-notify',
        title: 'Notificar orientandos',
        content:
          'Envie avisos para todos os alunos ou para um aluno específico, pelo sistema e também pelo WhatsApp.',
      },
      {
        target: 'header-notifications',
        title: 'Suas notificações',
        content:
          'O sino mostra o que aconteceu recentemente, como novas tarefas, comentários e pedidos de reunião. O número indica quantas ainda não foram lidas.',
      },
      {
        target: 'header-profile',
        title: 'Meu Perfil',
        content: 'Atualize seus dados pessoais, foto, telefone (usado no WhatsApp) e sua senha.',
      },
      {
        target: 'advisor-kpis',
        title: 'Indicadores principais',
        content:
          'Um resumo rápido: total de alunos, tarefas concluídas, reuniões pendentes e outros números importantes da sua orientação.',
      },
      {
        target: 'advisor-metrics',
        title: 'Painel de métricas',
        content:
          'Alterne entre "Prazos & Atenção" (bancas próximas e alunos que precisam de acompanhamento) e "Fluxo Kanban" (distribuição das tarefas e ranking). A seta recolhe ou expande o painel.',
      },
      {
        target: 'advisor-guidances',
        title: 'Suas Orientações',
        content:
          'Cada aluno aparece aqui com seu progresso. Use a busca, os filtros e a ordenação, e alterne entre cartões e lista. Clique em um aluno para abrir o quadro de tarefas dele.',
      },
      {
        target: 'tour-help',
        title: 'Precisa rever o guia?',
        content: 'Sempre que quiser, clique neste botão para ver este guia de novo.',
      },
    ],
  },

  'advisor-guidance': {
    id: 'advisor-guidance',
    title: 'Guia da Orientação (Orientador)',
    steps: [
      {
        title: 'Página da orientação',
        content:
          'Aqui você acompanha um orientando em detalhe: tarefas, reuniões, banca e relatórios. Vamos ver cada parte.',
      },
      {
        target: 'guidance-info',
        title: 'Dados do orientando',
        content:
          'Nome, tema, orientador e coorientador. Como orientador principal, você pode adicionar ou trocar o coorientador por aqui.',
      },
      {
        target: 'guidance-defense',
        title: 'Data da banca',
        content:
          'Agende, reagende ou desmarque a data da banca. O aluno vê a contagem regressiva no painel dele.',
      },
      {
        target: 'guidance-meetings',
        title: 'Reuniões',
        content:
          'Veja os pedidos de reunião do aluno, confirme ou recuse e acompanhe o histórico de encontros.',
      },
      {
        target: 'guidance-notify',
        title: 'Notificar aluno',
        content: 'Mande um aviso direto para este orientando, pelo sistema e/ou pelo WhatsApp.',
      },
      {
        target: 'guidance-report',
        title: 'Relatório em PDF',
        content:
          'Gere um relatório com o andamento da orientação. Você pode visualizar em uma nova aba ou baixar o arquivo.',
      },
      {
        target: 'guidance-new-task',
        title: 'Nova tarefa',
        content: 'Crie tarefas para o aluno com título, descrição e estimativa de tempo.',
      },
      {
        target: 'guidance-progress',
        title: 'Resumo do progresso',
        content: 'A próxima ação do aluno, a porcentagem de tarefas concluídas e a próxima reunião, tudo num lugar só.',
      },
      {
        target: 'kanban-filter',
        title: 'Filtrar por autor',
        content: 'Mostre apenas as tarefas criadas por você, pelo coorientador ou pelo aluno.',
      },
      {
        target: 'kanban-board',
        title: 'Quadro Kanban',
        content:
          'Cada coluna é uma etapa do trabalho. Arraste os cartões entre colunas para mudar o status e clique em uma tarefa para comentar, anexar arquivos ou editar.',
      },
      {
        target: 'kanban-add-column',
        title: 'Personalize as etapas',
        content:
          'Crie novas colunas (ex.: Revisão, Impedimentos). Nos menus das colunas você renomeia, troca a cor, reordena ou exclui.',
      },
      {
        target: 'tour-help',
        title: 'Precisa rever o guia?',
        content: 'Clique aqui sempre que quiser rever este guia.',
      },
    ],
  },

  'student-guidance': {
    id: 'student-guidance',
    title: 'Guia do Aluno',
    steps: [
      {
        title: 'Bem-vindo(a) ao PGO! 🎓',
        content:
          'Este é o seu espaço de orientação. Aqui você organiza suas tarefas, conversa com seu orientador e acompanha seu progresso até a banca. Vamos conhecer cada parte.',
      },
      {
        target: 'guidance-info',
        title: 'Seus dados',
        content:
          'Seu nome, o tema do trabalho e seu(s) orientador(es). Clique no ícone da câmera para trocar sua foto.',
      },
      {
        target: 'guidance-defense',
        title: 'Data da banca',
        content:
          'Quando o orientador agendar sua banca, a data e a contagem regressiva aparecem aqui.',
      },
      {
        target: 'student-notification-banner',
        title: 'Avisos do orientador',
        content: 'Mensagens novas do seu orientador aparecem nesta faixa. Clique para ver todas.',
      },
      {
        target: 'header-notifications',
        title: 'Notificações',
        content: 'O sino mostra as novidades: tarefas novas, comentários, reuniões confirmadas e avisos.',
      },
      {
        target: 'header-profile',
        title: 'Meu Perfil',
        content:
          'Atualize seus dados e cadastre seu telefone para receber avisos pelo WhatsApp.',
      },
      {
        target: 'guidance-meetings',
        title: 'Reuniões',
        content:
          'Peça uma reunião ao seu orientador, sugerindo data e assunto. Aqui também você vê se ela foi confirmada.',
      },
      {
        target: 'guidance-report',
        title: 'Relatório em PDF',
        content: 'Gere um relatório com tudo que você já fez, para visualizar ou baixar.',
      },
      {
        target: 'guidance-new-task',
        title: 'Nova tarefa',
        content:
          'Você também pode criar suas próprias tarefas para organizar o trabalho. O orientador consegue vê-las.',
      },
      {
        target: 'guidance-progress',
        title: 'Seu progresso',
        content:
          'Sua próxima ação, a porcentagem de tarefas concluídas e a próxima reunião. Clique na próxima ação para abrir a tarefa.',
      },
      {
        target: 'kanban-filter',
        title: 'Filtrar tarefas',
        content: 'Veja só as tarefas criadas pelo orientador, pelo coorientador ou por você.',
      },
      {
        target: 'kanban-board',
        title: 'Quadro de tarefas',
        content:
          'Cada coluna é uma etapa. Arraste o cartão para a próxima coluna conforme avança. Clique em uma tarefa para ver detalhes, comentar e anexar arquivos.',
      },
      {
        target: 'tour-help',
        title: 'Precisa rever o guia?',
        content: 'Clique aqui sempre que quiser ver este guia de novo.',
      },
    ],
  },

  profile: {
    id: 'profile',
    title: 'Guia do Perfil',
    steps: [
      {
        target: 'profile-avatar',
        title: 'Foto de perfil',
        content: 'Envie, recorte ou remova sua foto. Ela aparece para quem acompanha sua orientação.',
      },
      {
        target: 'profile-academic',
        title: 'Informações acadêmicas',
        content: 'Resumo do seu vínculo acadêmico no sistema, como tema, orientador e data da banca.',
      },
      {
        target: 'profile-personal',
        title: 'Dados pessoais',
        content:
          'Atualize nome, e-mail e telefone. Use o telefone com DDD para receber notificações pelo WhatsApp.',
      },
      {
        target: 'profile-security',
        title: 'Segurança',
        content: 'Troque sua senha informando a senha atual e a nova.',
      },
      {
        target: 'profile-danger',
        title: 'Excluir conta',
        content: 'Remove sua conta de forma permanente. Essa ação não pode ser desfeita.',
      },
    ],
  },
};
