import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { getUserId } from '../../../api/auth';
import {
  fetchTeacherPrivateLessons,
  updatePrivateLessonState,
  verifyPastLessons,
} from '../../../api/teacher';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { useNotification } from '../../../context/NotificationContext';
import { displayLabel } from '../../../utils/displayLabels';

function studentName(aula) {
  if (!aula.encEducacao) return 'To be determined';
  const enc = aula.encEducacao;
  return `${enc.nomeAluno || enc.nomeEncEducacao || ''} ${enc.apelidoAluno || enc.apelidoEncEducacao || ''}`.trim() || 'To be determined';
}

export default function TeacherGestao() {
  const { user } = useAuth();
  const teacherId = getUserId(user);
  const { notify, confirm, prompt } = useNotification();

  const [privadas, setPrivadas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    if (!teacherId) return;
    setLoading(true);
    try {
      const aulasPriv = await fetchTeacherPrivateLessons(teacherId);
      setPrivadas(aulasPriv);
    } catch (e) {
      console.error('Error teacher management:', e);
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    verifyPastLessons();
    load();
  }, [load]);

  const pedidos = privadas.filter((a) =>
    ['Pedido', 'A Aguardar', 'Pendente'].includes(a.estado),
  );

  const handleUpdate = async (id, novoEstado) => {
    const ok = await confirm({
      title: 'Confirm change',
      message: `Are you sure you want to mark this lesson as "${displayLabel(novoEstado)}"?`,
    });
    if (!ok) return;

    setProcessing(true);
    try {
      await updatePrivateLessonState(id, novoEstado);
      await notify({
        title: 'Success',
        message: `Lesson updated to ${displayLabel(novoEstado)}!`,
        variant: 'success',
      });
      await load();
    } catch {
      await notify({
        title: 'Error',
        message: 'Error updating lesson state.',
        variant: 'error',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (id) => {
    const justificacao = await prompt({
      title: 'Reject Request',
      message: 'Indicate the reason for not accepting this request:',
      placeholder: 'Reason for rejection...',
    });
    if (justificacao === null) return;

    await notify({
      title: 'Rejection Registered',
      message: `The Administration will be notified with the reason: "${justificacao}" to manage the cancellation.`,
      variant: 'info',
    });
    await handleUpdate(id, 'Rejeitada');
  };

  return (
    <section className="section-view active">
      <LoadingOverlay visible={loading || processing} />
      <div className="card">
        <h2 style={{ color: '#1e293b', borderBottom: '1px solid #e2e8f0', paddingBottom: 15 }}>
          Order Management
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: 20 }}>
          Analyze and respond to new private lesson requests.
        </p>

        <div className="custom-table-wrapper">
          <table className="clean-table">
            <thead>
              <tr>
                <th>Date / Time</th>
                <th>Details</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center' }}>
                    No new orders at the moment.
                  </td>
                </tr>
              )}
              {pedidos.map((aula) => (
                <tr key={aula.idAulaPrivada}>
                  <td>
                    {aula.dia || 'To be determined'}
                    <br />
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      {aula.horaInicio || '--:--'}
                    </span>
                  </td>
                  <td>
                    Private (Type: {aula.cod_tipoaula}) <br />
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      Student: {studentName(aula)}
                    </span>
                  </td>
                  <td>
                    <span className="badge-orange">To Be Analyzed</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="btn-green"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => handleUpdate(aula.idAulaPrivada, 'Aguardar Direcao')}
                      >
                        ✓ Accept
                      </button>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{
                          padding: '6px 12px',
                          fontSize: '0.8rem',
                          color: '#ef4444',
                          borderColor: '#ef4444',
                        }}
                        onClick={() => handleReject(aula.idAulaPrivada)}
                      >
                        ❌ Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
