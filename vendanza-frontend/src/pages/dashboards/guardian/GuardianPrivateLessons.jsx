import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { getUserId } from '../../../api/auth';
import { fetchPrivateLessons, updatePrivateLessonState } from '../../../api/schedule';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { useNotification } from '../../../context/NotificationContext';
import { displayLabel } from '../../../utils/displayLabels';

const FORMAT_NAMES = { 1: 'Private', 2: 'Duet', 3: 'Trio', 4: 'Ensemble' };

function statusClass(estado) {
  if (estado === 'Concluida' || estado === 'Concluída' || estado === 'Realizada') return 'status-realized';
  if (estado === 'Agendada') return 'status-scheduled';
  if (estado === 'Aguardar Direcao') return 'status-pending';
  if (estado === 'Pendente' || estado === 'Pedido') return 'status-pending';
  if (estado === 'Falta') return 'status-absent';
  if (estado === 'Cancelada' || estado === 'Rejeitada') return 'status-cancelled';
  return 'status-pending';
}

function ActionCell({ aula, onUpdate, onReportAbsence }) {
  const { estado, idAulaPrivada, dia, horaInicio } = aula;

  if (estado === 'Pendente') {
    return (
      <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>
        Wait for class confirmation
      </span>
    );
  }
  if (estado === 'Aguardar Direcao') {
    return (
      <span style={{ color: '#0369a1', fontSize: '0.85rem', fontWeight: 'bold' }}>
        Prof. Accepted (Awaiting Studio)
      </span>
    );
  }
  if (estado === 'Agendada') {
    return <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>Class scheduled</span>;
  }
  if (estado === 'Realizada') {
    const dataAula = new Date(`${dia}T${horaInicio}`);
    const diffHoras = (Date.now() - dataAula.getTime()) / (1000 * 60 * 60);
    if (diffHoras <= 48) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '4px 8px', fontSize: '0.75rem', borderColor: '#2c8927', color: '#2c8927' }}
            onClick={() => onUpdate(idAulaPrivada, 'Concluida')}
          >
            ✓ Confirm Presence
          </button>
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '4px 8px', fontSize: '0.75rem', color: '#ef4444', borderColor: '#ef4444' }}
            onClick={() => onReportAbsence(idAulaPrivada)}
          >
            ❌ Report Absence
          </button>
        </div>
      );
    }
    return (
      <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>
        Verification period expired
      </span>
    );
  }
  if (estado === 'Concluida' || estado === 'Concluída') {
    return <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>Completed</span>;
  }
  if (estado === 'Falta') {
    return <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>Foul recorded</span>;
  }
  if (estado === 'Rejeitada' || estado === 'Cancelada') {
    return <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>Cancelled</span>;
  }
  return <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 'bold' }}>Wait for the teacher</span>;
}

export default function GuardianPrivateLessons() {
  const { user } = useAuth();
  const userId = getUserId(user);
  const { notify, confirm } = useNotification();
  const [aulas, setAulas] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await fetchPrivateLessons(userId);
      setAulas(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (id, estado) => {
    const ok = await confirm({
      title: 'Confirm',
      message: `Confirm that the lesson was ${displayLabel(estado)}? (This action sends the record for invoicing)`,
    });
    if (!ok) return;

    try {
      await updatePrivateLessonState(id, estado);
      await notify({
        title: 'Success',
        message: 'Presence registered successfully!',
        variant: 'success',
      });
      load();
    } catch {
      await notify({
        title: 'Error',
        message: 'Error updating the lesson status.',
        variant: 'error',
      });
    }
  };

  const handleReportAbsence = async (id) => {
    const ok = await confirm({
      title: 'Report Absence',
      message: 'Are you sure you want to report your absence for this lesson?',
      danger: true,
      confirmLabel: 'Report Absence',
    });
    if (!ok) return;
    await handleUpdate(id, 'Falta');
  };

  return (
    <section className="section-view active">
      <LoadingOverlay visible={loading} />
      <div className="card">
        <h2>History</h2>
        <div className="table-responsive">
          <table id="historyTable">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Teacher</th>
                <th>Format</th>
                <th>Studio</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && aulas.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center' }}>
                    You have not requested any private lessons yet.
                  </td>
                </tr>
              )}
              {aulas.map((aula) => {
                const teacherName = aula.docente
                  ? `${aula.docente.nome} ${aula.docente.apelido}`
                  : 'To be determined';
                const studioId = aula.estudio?.idEstudio ?? aula.idEstudio ?? null;
                const studioName = studioId != null ? `Studio ${studioId}` : 'To be determined';
                return (
                  <tr key={aula.idAulaPrivada}>
                    <td>{aula.dia}</td>
                    <td>
                      {aula.horaInicio?.substring(0, 5)} ({aula.duracao} min)
                    </td>
                    <td>{teacherName}</td>
                    <td>{FORMAT_NAMES[aula.cod_tipoaula] || 'Privada'}</td>
                    <td>{studioName}</td>
                    <td>
                      <span className={`status-badge ${statusClass(aula.estado)}`}>{displayLabel(aula.estado)}</span>
                    </td>
                    <td>
                      <ActionCell
                        aula={aula}
                        onUpdate={handleUpdate}
                        onReportAbsence={handleReportAbsence}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
