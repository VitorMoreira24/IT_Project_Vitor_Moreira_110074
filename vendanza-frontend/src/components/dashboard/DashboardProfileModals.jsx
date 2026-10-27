import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getUserId } from '../../api/auth';
import { USER_TYPES } from '../../api/config';
import { updateUserProfile } from '../../api/profile';
import { useGuardianProfile } from '../../hooks/useGuardianProfile';
import { useTeacherProfile } from '../../hooks/useTeacherProfile';
import Modal, { ModalCloseButton } from '../ui/Modal';
import { useNotification } from '../../context/NotificationContext';

const inputStyle = { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ccc', fontFamily: 'inherit' };
const labelStyle = { display: 'block', marginBottom: 5, fontWeight: 'bold', color: 'var(--secondary)' };

const BILLING_ROWS = [
  { data: '10 April 2026', desc: 'April Monthly Fee', valor: '55.00€' },
  { data: '15 March 2026', desc: 'Coaching Solo (60m)', valor: '36.00€' },
  { data: '10 March 2026', desc: 'March Monthly Fee', valor: '55.00€' },
];

const TEACHER_BILLING_EXTRA = { horas: '42.5h', ganhos: '0.00' };

export default function DashboardProfileModals({ userType, displayName, openModal, onCloseModal }) {
  const { user } = useAuth();
  const { notify } = useNotification();
  const userId = getUserId(user);
  const isTeacher = userType === USER_TYPES.TEACHER;
  const { profile: guardianProfile } = useGuardianProfile();
  const { profile: teacherProfile } = useTeacherProfile();

  const [form, setForm] = useState({ nome: '', telemovel: '', nif: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [language, setLanguage] = useState('pt');

  useEffect(() => {
    if (openModal !== 'profile') return;
    const p = isTeacher ? teacherProfile : guardianProfile;
    setForm({
      nome: p.nome || displayName,
      telemovel: p.telefone || '',
      nif: p.nif || '',
      email: p.email || user?.email || '',
    });
  }, [openModal, isTeacher, teacherProfile, guardianProfile, displayName, user?.email]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    try {
      await updateUserProfile(userId, {
        nome: form.nome,
        telemovel: form.telemovel,
        nif: form.nif,
        email: form.email,
      });
      await notify({
        title: 'Success',
        message: 'Profile updated successfully!',
        variant: 'success',
      });
      onCloseModal();
      window.location.reload();
    } catch {
      await notify({
        title: 'Error',
        message: 'An error occurred while updating the profile.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=00bcd4&color=fff&bold=true`;

  return (
    <>
      <Modal open={openModal === 'profile'} onClose={onCloseModal} maxWidth={500}>
        <ModalCloseButton onClose={onCloseModal} />
        <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>
          {isTeacher ? 'My Professional Profile' : 'My Profile'}
        </h2>
        {!isTeacher && (
          <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>
            Update your personal and contact information.
          </p>
        )}
        <form onSubmit={handleSaveProfile}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 15, marginBottom: 20 }}>
            <img src={avatarUrl} alt="" style={{ width: 70, height: 70, borderRadius: '50%', objectFit: 'cover' }} />
            <div>
              <label style={{ ...labelStyle, fontSize: '0.8rem' }}>Profile Picture</label>
              <input type="file" accept="image/*" style={{ fontSize: '0.8rem' }} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 15 }}>
            <label style={labelStyle}>Full Name *</label>
            <input type="text" required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ display: 'flex', gap: 15, marginBottom: 15 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label style={labelStyle}>Mobile Phone *</label>
              <input type="tel" required value={form.telemovel} onChange={(e) => setForm({ ...form, telemovel: e.target.value })} style={inputStyle} />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label style={labelStyle}>Fiscal Number *</label>
              <input type="text" required value={form.nif} onChange={(e) => setForm({ ...form, nif: e.target.value })} style={inputStyle} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 25 }}>
            <label style={labelStyle}>Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-primary" style={{ width: '40%', background: 'white', color: '#64748b', border: '1px solid #cbd5e1' }} onClick={onCloseModal}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ width: '60%', padding: 12 }} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === 'students'} onClose={onCloseModal} maxWidth={500}>
        <ModalCloseButton onClose={onCloseModal} />
        <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>My Students</h2>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>Manage the learners associated with your account.</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 15, border: '1px solid #e2e8f0', borderRadius: 12, marginBottom: 15, background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
            <div style={{ background: 'var(--primary)', color: 'white', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>LS</div>
            <div>
              <h4 style={{ margin: 0, color: '#1e293b', fontSize: '1rem' }}>Leonor Santos</h4>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.8rem' }}>Age: 12 years | Student ID: 4021</p>
            </div>
          </div>
          <button type="button" className="btn-primary" style={{ background: 'transparent', color: 'var(--primary)', border: '1px solid var(--primary)', padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => notify({ title: 'Coming soon', message: 'Student editing will be available soon.', variant: 'info' })}>
            Edit
          </button>
        </div>
        <button type="button" className="btn-primary" style={{ width: '100%', background: 'white', color: 'var(--primary)', border: '2px dashed var(--primary)' }} onClick={() => notify({ title: 'Coming soon', message: 'The enrollment form will be available soon.', variant: 'info' })}>
          + Add New Learner
        </button>
      </Modal>

      <Modal open={openModal === 'billing'} onClose={onCloseModal} maxWidth={600}>
        <ModalCloseButton onClose={onCloseModal} />
        <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>
          {isTeacher ? 'My Receipts and Hours' : 'Billing and Receipts'}
        </h2>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>
          {isTeacher
            ? 'Consulte o resumo de horas e recibos de coaching.'
            : 'Consulte as suas mensalidades, pagamentos de coachings e descarregue faturas.'}
        </p>
        {isTeacher && (
          <p style={{ marginBottom: 16, color: '#64748b', fontSize: '0.9rem' }}>
            Hours this month: <strong>{TEACHER_BILLING_EXTRA.horas}</strong> · Coaching earnings:{' '}
            <strong>{TEACHER_BILLING_EXTRA.ganhos}€</strong>
          </p>
        )}
        <div className="custom-table-wrapper" style={{ maxHeight: 300, overflowY: 'auto' }}>
          <table className="clean-table" style={{ width: '100%', fontSize: '0.85rem' }}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {BILLING_ROWS.map((row) => (
                <tr key={row.data + row.desc}>
                  <td>{row.data}</td>
                  <td>{row.desc}</td>
                  <td>{row.valor}</td>
                  <td>
                    <span className="badge-green" style={{ background: '#dcfce7', color: '#059669', padding: '3px 8px', borderRadius: 12 }}>
                      Paid
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <a href="#" onClick={(e) => e.preventDefault()} style={{ color: '#64748b', textDecoration: 'none' }} title="Download PDF">
                      ⬇️ PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      <Modal open={openModal === 'classes'} onClose={onCloseModal} maxWidth={550}>
        <ModalCloseButton onClose={onCloseModal} />
        <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>My Classes</h2>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>Classes assigned this academic year.</p>
        <div style={{ padding: 15, border: '1px solid #e2e8f0', borderRadius: 12, marginBottom: 12, background: '#f8fafc' }}>
          <h4 style={{ margin: '0 0 8px', color: '#1e293b' }}>Ballet Beginners A</h4>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.85rem' }}>Monday 17:00 · Studio 1 · 12 students</p>
        </div>
        <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={() => notify({ title: 'In Development', message: 'Feature in development', variant: 'info' })}>
          View Complete Syllabus
        </button>
      </Modal>

      <Modal open={openModal === 'settings'} onClose={onCloseModal} maxWidth={450}>
        <ModalCloseButton onClose={onCloseModal} />
        <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>Settings</h2>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 25 }}>Personalize your experience on the Ent&apos;Artes portal.</p>
        <h4 style={{ color: '#1e293b', marginBottom: 15, borderBottom: '1px solid #f1f5f9', paddingBottom: 5 }}>Notifications</h4>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
          <span style={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Email Alerts</span>
          <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
        </label>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
          <span style={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>SMS Alerts (Mobile)</span>
          <input type="checkbox" checked={smsAlerts} onChange={(e) => setSmsAlerts(e.target.checked)} />
        </label>
        <h4 style={{ color: '#1e293b', marginBottom: 15, borderBottom: '1px solid #f1f5f9', paddingBottom: 5 }}>Language</h4>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} style={{ ...inputStyle, marginBottom: 25 }}>
          <option value="pt">Portuguese</option>
          <option value="en">English</option>
        </select>
        <button type="button" className="btn-primary" style={{ width: '100%', padding: 12 }} onClick={async () => { await notify({ title: 'Success', message: 'Settings saved!', variant: 'success' }); onCloseModal(); }}>
          Save Settings
        </button>
      </Modal>
    </>
  );
}
