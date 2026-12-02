import { useState } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import {
  User, Lock, Mail, GraduationCap, School, ArrowRight,
  CheckCircle2, AlertCircle, Shield, Sparkles, X, KeyRound,
  ArrowLeft, HelpCircle
} from 'lucide-react';

export default function AuthModal({ onClose, onEnterGuest, onLoginSuccess, isStandalone = false }) {
  const { login, register, isLoadingAuth } = useAuth();
  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'forgot'
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [role, setRole] = useState('alumno'); // 'alumno' | 'docente'
  const [fullName, setFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Forgot password form state
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotUserCode, setForgotUserCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!loginIdentifier.trim() || !loginPassword) {
      setError('Por favor ingresa tu usuario o correo y contraseña.');
      return;
    }

    try {
      await login(loginIdentifier.trim(), loginPassword);
      if (onLoginSuccess) onLoginSuccess();
      if (onClose) onClose();
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!fullName.trim() || !regUsername.trim() || !regEmail.trim() || !regPassword) {
      setError('Por favor completa todos los campos.');
      return;
    }

    if (regPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      const res = await register({
        role,
        full_name: fullName.trim(),
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword
      });

      setSuccessMsg(`¡Registro exitoso! Tu ID asignado es ${res.user.user_code}`);
      setTimeout(() => {
        if (onLoginSuccess) onLoginSuccess();
        if (onClose) onClose();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Error al crear la cuenta');
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!forgotIdentifier.trim()) {
      setError('Ingresa tu correo o usuario para identificar tu cuenta.');
      return;
    }

    if (forgotNewPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (forgotNewPassword !== forgotConfirmPassword) {
      setError('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    setIsSubmittingForgot(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: forgotIdentifier.trim(),
          user_code: forgotUserCode.trim() || null,
          new_password: forgotNewPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Error al restablecer la contraseña.');
      }

      setSuccessMsg(data.message || 'Contraseña restablecida con éxito.');
      setTimeout(() => {
        setLoginIdentifier(forgotIdentifier.trim());
        setTab('login');
        setError('');
        setSuccessMsg('');
        setForgotNewPassword('');
        setForgotConfirmPassword('');
        setForgotUserCode('');
      }, 2500);
    } catch (err) {
      setError(err.message || 'No se pudo restablecer la contraseña.');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  const modalBody = (
    <div className={`auth-modal-card ${isStandalone ? 'standalone' : ''}`}>
      {/* Header */}
      <div className="auth-header-wrapper">
        {!isStandalone && onClose && (
          <button
            type="button"
            className="auth-close-btn"
            onClick={onClose}
            aria-label="Cerrar modal"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        )}

        <div className="auth-header">
          <div className="auth-logo-badge">
            <Shield size={24} style={{ color: 'hsl(var(--primary-color))' }} />
          </div>
          <h2>Plataforma de Argumentación Jurídica</h2>
          <p className="auth-subtitle">
            {tab === 'login'
              ? 'Ingresa a tu cuenta para evaluar tus casos o gestionar tus clases.'
              : tab === 'register'
              ? 'Crea tu cuenta institucional como Alumno o Docente.'
              : 'Recupera tu acceso restableciendo tu contraseña.'}
          </p>
        </div>
      </div>

      {/* Tab switchers (only visible for login and register) */}
      {tab !== 'forgot' ? (
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab-btn ${tab === 'login' ? 'active' : ''}`}
            onClick={() => { setTab('login'); setError(''); setSuccessMsg(''); }}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            className={`auth-tab-btn ${tab === 'register' ? 'active' : ''}`}
            onClick={() => { setTab('register'); setError(''); setSuccessMsg(''); }}
          >
            Crear Cuenta
          </button>
        </div>
      ) : (
        <div className="auth-forgot-header-bar">
          <button
            type="button"
            className="btn-back-to-login"
            onClick={() => { setTab('login'); setError(''); setSuccessMsg(''); }}
          >
            <ArrowLeft size={16} />
            <span>Volver a Iniciar Sesión</span>
          </button>
          <span className="auth-forgot-pill">Recuperación de Cuenta</span>
        </div>
      )}

      {/* Error and Success alerts */}
      {error && (
        <div className="alert-banner error" style={{ margin: '0.75rem 0' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="alert-banner success" style={{ margin: '0.75rem 0' }}>
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1. Login Form */}
      {tab === 'login' && (
        <form onSubmit={handleLoginSubmit} className="auth-form">
          <div className="form-group">
            <label>Usuario o Correo Electrónico</label>
            <div className="input-with-icon">
              <User size={17} className="input-icon" />
              <input
                type="text"
                placeholder="Ej. juan_perez o juan@universidad.edu.pe"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label style={{ margin: 0 }}>Contraseña</label>
              <button
                type="button"
                className="auth-link-forgot"
                onClick={() => {
                  setTab('forgot');
                  setError('');
                  setSuccessMsg('');
                  if (loginIdentifier.trim()) {
                    setForgotIdentifier(loginIdentifier.trim());
                  }
                }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <div className="input-with-icon">
              <Lock size={17} className="input-icon" />
              <input
                type="password"
                placeholder="Tu contraseña"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={isLoadingAuth}
          >
            {isLoadingAuth ? 'Iniciando sesión...' : 'Ingresar a la plataforma'}
            <ArrowRight size={16} />
          </button>
        </form>
      )}

      {/* 2. Register Form */}
      {tab === 'register' && (
        <form onSubmit={handleRegisterSubmit} className="auth-form">
          {/* Role selector */}
          <div className="form-group">
            <label>Selecciona tu Rol</label>
            <div className="role-selector-grid">
              <div
                className={`role-option-card ${role === 'alumno' ? 'selected' : ''}`}
                onClick={() => setRole('alumno')}
              >
                <GraduationCap size={22} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Alumno</div>
                  <div style={{ fontSize: '0.74rem', opacity: 0.8 }}>ID: AXXXXXXXX</div>
                </div>
              </div>

              <div
                className={`role-option-card ${role === 'docente' ? 'selected' : ''}`}
                onClick={() => setRole('docente')}
              >
                <School size={22} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Docente</div>
                  <div style={{ fontSize: '0.74rem', opacity: 0.8 }}>ID: DXXXXXXXX</div>
                </div>
              </div>
            </div>
          </div>

          <div className="id-explanation-pill">
            <Sparkles size={14} style={{ color: 'hsl(var(--primary-color))', flexShrink: 0 }} />
            <span>
              Se te asignará automáticamente un ID institucional único que iniciará con la letra{' '}
              <strong>{role === 'alumno' ? "'A' (AXXXXXXXX)" : "'D' (DXXXXXXXX)"}</strong>.
            </span>
          </div>

          <div className="form-group">
            <label>Nombres y Apellidos</label>
            <div className="input-with-icon">
              <User size={17} className="input-icon" />
              <input
                type="text"
                placeholder="Ej. Carlos Mendoza Ríos"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label>Nombre de Usuario</label>
              <input
                type="text"
                placeholder="Ej. cmendoza"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                required
              />
            </div>

            <div className="form-group">
              <label>Correo Electrónico</label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input
                  type="email"
                  placeholder="carlos@correo.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label>Contraseña</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Confirmar Contraseña</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  type="password"
                  placeholder="Repite tu contraseña"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={isLoadingAuth}
          >
            {isLoadingAuth ? 'Creando cuenta...' : `Registrarse como ${role === 'alumno' ? 'Alumno' : 'Docente'}`}
            <ArrowRight size={16} />
          </button>
        </form>
      )}

      {/* 3. Forgot Password Form */}
      {tab === 'forgot' && (
        <form onSubmit={handleForgotSubmit} className="auth-form">
          <div className="id-explanation-pill" style={{ marginBottom: '1.15rem' }}>
            <HelpCircle size={16} style={{ color: 'hsl(var(--primary-color))', flexShrink: 0 }} />
            <span>
              Ingresa tu correo electrónico, usuario o ID institucional (AXXXXXXXX/DXXXXXXXX) para verificar tu cuenta y definir tu nueva contraseña.
            </span>
          </div>

          <div className="form-group">
            <label>Correo Electrónico o Nombre de Usuario *</label>
            <div className="input-with-icon">
              <User size={17} className="input-icon" />
              <input
                type="text"
                placeholder="Ej. juan@correo.com o juan_perez"
                value={forgotIdentifier}
                onChange={(e) => setForgotIdentifier(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="form-group">
            <label>ID Institucional (Opcional - ej. A20349182 / D10928374)</label>
            <input
              type="text"
              placeholder="AXXXXXXXX o DXXXXXXXX"
              value={forgotUserCode}
              onChange={(e) => setForgotUserCode(e.target.value.toUpperCase())}
              style={{ fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.04em' }}
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label>Nueva Contraseña *</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={forgotNewPassword}
                  onChange={(e) => setForgotNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Confirmar Nueva Contraseña *</label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  type="password"
                  placeholder="Repite la contraseña"
                  value={forgotConfirmPassword}
                  onChange={(e) => setForgotConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={isSubmittingForgot || !forgotIdentifier.trim() || !forgotNewPassword || !forgotConfirmPassword}
          >
            <KeyRound size={16} />
            {isSubmittingForgot ? 'Restableciendo contraseña...' : 'Restablecer mi Contraseña'}
          </button>
        </form>
      )}

      {/* Guest entry link */}
      <div className="auth-guest-footer">
        <div className="auth-divider">
          <span>o continúa sin cuenta</span>
        </div>
        <button
          type="button"
          className="auth-guest-link"
          onClick={() => {
            if (onEnterGuest) onEnterGuest();
            if (onClose) onClose();
          }}
        >
          Ingresar como invitado
        </button>
        <p className="auth-guest-desc">
          Explora y resuelve los casos jurídicos sin necesidad de iniciar sesión
        </p>
      </div>
    </div>
  );

  if (isStandalone) {
    return modalBody;
  }

  return (
    <div className="auth-overlay">
      {modalBody}
    </div>
  );
}
