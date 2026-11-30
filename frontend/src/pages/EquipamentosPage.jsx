import { Alert, PageHeader } from '../components/ui';

export default function EquipamentosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventário"
        title="Equipamentos"
        subtitle="Cadastro, patrimônio, disponibilidade e manutenção do laboratório."
      />
      <Alert variant="info" title="Estrutura inicial pronta">
        A gestão completa de equipamentos (CRUD, filtros e modal) será implementada na Fase 3B.
      </Alert>
    </div>
  );
}
