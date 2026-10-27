import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../api/config';
import { recuperarPalavraPasse } from '../../api/auth';
import { useNotification } from '../../context/NotificationContext';
import '../../../css/stylelogin.css';

export default function Login() {
  const { login, isAuthenticated, userType, logout } = useAuth();
  const { notify } = useNotification();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRecover, setShowRecover] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState('');

  useEffect(() => {
    document.body.classList.add('login-page');
    return () => document.body.classList.remove('login-page');
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message || 'Error: The Backend server is not responding.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecover = async (e) => {
    e.preventDefault();
    try {
      await recuperarPalavraPasse(recoverEmail);
      await notify({
        title: 'Email sent',
        message:
          'If the email exists in our database, you will receive a recovery link shortly!',
        variant: 'success',
      });
      setShowRecover(false);
    } catch {
      await notify({
        title: 'Error',
        message: 'Error connecting to the server.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="login-layout">
      <div className="video-background">
        <iframe
          src="https://www.youtube-nocookie.com/embed/3NLfrPjZQKY?autoplay=1&mute=1&loop=1&playlist=3NLfrPjZQKY&controls=0&showinfo=0&rel=0&modestbranding=1&iv_load_policy=3"
          title="Ent'Artes background video"
          frameBorder="0"
          allow="autoplay; encrypted-media"
          allowFullScreen
        />
      </div>
      <div className="video-overlay" />

      <div className="login-chrome">
        <img src="/imagens/LOGOENTARTESESCOLADEDANARBRANCO.png" alt="Ent'Artes" />
        <Link to="/" className="login-back-link">
          ← Back to Website
        </Link>
      </div>

      <div className="video-tagline">
        <h1>
          WHERE ART WINS <span className="gold">MOVEMENT</span>
        </h1>
        <p>Braga Dance School</p>
      </div>

      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-card-header">
            <h2>Welcome!</h2>
            <p>Sign in to your account to continue on the platform.</p>
          </div>

          <div className="auth-tabs">
            <div className="auth-tab active">Sign In</div>
          </div>

          {isAuthenticated && (
            <div
              style={{
                background: '#f0f9ff',
                border: '1px solid #bae6fd',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 16,
                fontSize: '0.85rem',
                color: '#0369a1',
              }}
            >
              You are already logged in.{' '}
              <a
                href={getDashboardPath(userType)}
                onClick={(e) => {
                  const dest = getDashboardPath(userType);
                  if (dest.startsWith('/admin/')) {
                    e.preventDefault();
                    window.location.assign(dest);
                  }
                }}
                style={{ fontWeight: 700, color: '#0e7490' }}
              >
                Go to the reserved area
              </a>{' '}
              or{' '}
              <button
                type="button"
                onClick={logout}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0e7490',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                end session
              </button>{' '}
              to sign in with another account.
            </div>
          )}

          <form id="loginForm" className="auth-form active" onSubmit={handleSubmit}>
            {error && (
              <p style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: 12 }}>{error}</p>
            )}
            <div className="form-group">
              <label htmlFor="loginEmail">Email</label>
              <input
                type="email"
                id="loginEmail"
                placeholder="Your email..."
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="loginPassword">Password</label>
              <div className="input-pw-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="loginPassword"
                  placeholder="Your password..."
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="toggle-pw-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>
            <div className="form-meta" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <label className="remember-label">
                <input type="checkbox" /> <span>Remember me</span>
              </label>
              <button
                type="button"
                className="forgot-link"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)' }}
                onClick={() => setShowRecover(true)}
              >
                Forgot your password?
              </button>
            </div>
            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: 10, borderRadius: 50 }}
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in to the Platform'}
            </button>
          </form>
        </div>
      </div>

      {showRecover && (
        <div className="modal-overlay visible" onClick={() => setShowRecover(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 400, padding: 30 }}
          >
            <button
              type="button"
              className="close-btn"
              onClick={() => setShowRecover(false)}
              style={{ cursor: 'pointer', float: 'right', fontSize: '1.5rem', border: 'none', background: 'none' }}
            >
              ×
            </button>
            <h2 style={{ marginTop: 0, color: 'var(--secondary)' }}>Recover Account</h2>
            <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: 20 }}>
              Enter your email associated with the account. We will send instructions to reset your
              password.
            </p>
            <form onSubmit={handleRecover}>
              <div className="form-group" style={{ marginBottom: 20, textAlign: 'left' }}>
                <label htmlFor="recuperarEmail">Email *</label>
                <input
                  type="email"
                  id="recuperarEmail"
                  required
                  value={recoverEmail}
                  onChange={(e) => setRecoverEmail(e.target.value)}
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ccc' }}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ background: 'white', color: '#64748b', border: '1px solid #cbd5e1', width: '40%' }}
                  onClick={() => setShowRecover(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ width: '60%', padding: 12 }}>
                  Send Email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
