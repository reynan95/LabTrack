import { Alert, PageHeader } from '../components/ui';

export default function SolicitantesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Comunidade Escolar"
        title="Solicitantes"
        subtitle="Alunos e professores autorizados com controle de limites simultâneos."
      />
      <Alert variant="info" title="Estrutura inicial pronta">
        A listagem e o cadastro de solicitantes serão implementados na Fase 3B.
      </Alert>
    </div>
  );
}
