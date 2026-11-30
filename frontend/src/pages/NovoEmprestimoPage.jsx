import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Button, PageHeader } from '../components/ui';

export default function NovoEmprestimoPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nova Retirada"
        title="Novo Empréstimo"
        subtitle="Selecione um equipamento disponível e o solicitante responsável."
        actions={
          <Link to="/emprestimos">
            <Button variant="secondary" icon={<ArrowLeft className="w-4 h-4" />}>
              Voltar para Empréstimos
            </Button>
          </Link>
        }
      />
      <Alert variant="info" title="Estrutura inicial pronta">
        O fluxo assistido de retirada com prévia de prazo será implementado na Fase 3B.
      </Alert>
    </div>
  );
}
