import { PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Button, PageHeader } from '../components/ui';

export default function EmprestimosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operação Diária"
        title="Empréstimos"
        subtitle="Acompanhamento de retiradas ativas, devoluções pendentes e atrasos."
        actions={
          <Link to="/emprestimos/novo">
            <Button icon={<PlusCircle className="w-4 h-4" />}>Novo Empréstimo</Button>
          </Link>
        }
      />
      <Alert variant="info" title="Estrutura inicial pronta">
        A listagem completa, KPIs, filtros e ação de devolução serão implementados na Fase 3B.
      </Alert>
    </div>
  );
}
