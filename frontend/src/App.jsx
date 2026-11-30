import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import EmprestimosPage from './pages/EmprestimosPage';
import EquipamentosPage from './pages/EquipamentosPage';
import NovoEmprestimoPage from './pages/NovoEmprestimoPage';
import SolicitantesPage from './pages/SolicitantesPage';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/emprestimos" replace />} />
        <Route path="/emprestimos" element={<EmprestimosPage />} />
        <Route path="/emprestimos/novo" element={<NovoEmprestimoPage />} />
        <Route path="/equipamentos" element={<EquipamentosPage />} />
        <Route path="/solicitantes" element={<SolicitantesPage />} />
        <Route path="*" element={<Navigate to="/emprestimos" replace />} />
      </Route>
    </Routes>
  );
}
