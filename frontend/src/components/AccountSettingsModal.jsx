import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User, Mail, Lock, Trash2, AlertTriangle, X,
  CheckCircle2, AlertCircle, Copy, Check, Save, KeyRound,
  ShieldAlert, Sparkles, GraduationCap, School
} from 'lucide-react';

export default function AccountSettingsModal({ onClose, onAccountDeleted }) {
  const { user, authFetch, updateUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('perfil'); // 'perfil' | 'seguridad' | 'eliminar'

  // Profile details state
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Account deletion state
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Copy code feedback
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = () => {
    if (!user?.user_code) return;
    navigator.clipboard.writeText(user.user_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Submit profile changes
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!fullName.trim() || !email.trim()) {
      setProfileError('El nombre completo y el correo no pueden estar vacíos.');
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const res = await authFetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Error al actualizar los datos del perfil.');
      }

      updateUser(data.user);
      setProfileSuccess('Tus datos han sido actualizados con éxito.');
      setTimeout(() => setProfileSuccess(''), 4000);
    } catch (err) {
      setProfileError(err.message || 'Error al actualizar el perfil.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Submit password change
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Por favor completa todos los campos de contraseña.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Error al cambiar la contraseña.');
      }

      setPasswordSuccess('Contraseña cambiada exitosamente.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(''), 4000);
    } catch (err) {
      setPasswordError(err.message || 'Error al cambiar la contraseña.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Submit account deletion
  const handleDeleteAccountSubmit = async (e) => {
    e.preventDefault();
    if (confirmDeleteText.trim().toUpperCase() !== 'ELIMINAR') return;

    setDeleteError('');
    setIsDeletingAccount(true);
    try {
      const res = await authFetch('/api/auth/me', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Error al eliminar la cuenta.');
      }

      logout();
      if (onAccountDeleted) onAccountDeleted();
      if (onClose) onClose();
    } catch (err) {
      setDeleteError(err.message || 'No se pudo eliminar la cuenta.');
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 9999 }} onClick={onClose}>
      <div className="modal-card-lg account-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="account-modal-icon-badge">
              {user?.role === 'docente' ? <School size={20} /> : <GraduationCap size={20} />}
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Gestión de Cuenta</h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', margin: 0 }}>
                Administra tus datos personales, credenciales y preferencias
              </p>
            </div>
          </div>
          <button className="btn-icon-close" onClick={onClose} aria-label="Cerrar modal">
            <X size={18} />
          </button>
        </div>

        {/* User Identity Banner */}
        <div className="account-identity-hero">
          <div className="identity-avatar-box">
            <User size={26} />
          </div>
          <div className="identity-info-box">
            <div className="identity-name-row">
              <span className="identity-fullname">{user?.full_name || user?.username}</span>
              <span className="user-code-pill" data-role={user?.role}>
                {user?.role === 'docente' ? 'Docente' : 'Alumno'}
              </span>
            </div>
            <div className="identity-meta-row">
              <span className="identity-username">@{user?.username}</span>
              <span className="meta-dot">·</span>
              <span className="identity-email">{user?.email}</span>
            </div>
          </div>

          <div className="identity-code-badge" title="ID Institucional único">
            <span className="code-label">ID Institucional</span>
            <div className="code-value-wrap">
              <span className="code-val">{user?.user_code}</span>
              <button
                type="button"
                className="btn-icon-copy-mini"
                onClick={handleCopyCode}
                title="Copiar ID institucional"
              >
                {copiedCode ? <Check size={13} style={{ color: 'hsl(var(--success-color))' }} /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="account-tabs-bar">
          <button
            type="button"
            className={`account-tab-btn ${activeTab === 'perfil' ? 'active' : ''}`}
            onClick={() => { setActiveTab('perfil'); setProfileError(''); setProfileSuccess(''); }}
          >
            <User size={15} />
            <span>Detalles del Perfil</span>
          </button>

          <button
            type="button"
            className={`account-tab-btn ${activeTab === 'seguridad' ? 'active' : ''}`}
            onClick={() => { setActiveTab('seguridad'); setPasswordError(''); setPasswordSuccess(''); }}
          >
            <KeyRound size={15} />
            <span>Seguridad & Contraseña</span>
          </button>

          <button
            type="button"
            className={`account-tab-btn danger-tab ${activeTab === 'eliminar' ? 'active' : ''}`}
            onClick={() => { setActiveTab('eliminar'); setDeleteError(''); setConfirmDeleteText(''); }}
          >
            <ShieldAlert size={15} />
            <span>Zona de Peligro</span>
          </button>
        </div>

        {/* Modal Body with Scroll */}
        <div className="modal-body-scroll" style={{ padding: '1.25rem 1.5rem' }}>
          {/* TAB 1: PERFIL */}
          {activeTab === 'perfil' && (
            <form onSubmit={handleProfileSubmit}>
              {profileSuccess && (
                <div className="alert-banner success" style={{ marginBottom: '1rem' }}>
                  <CheckCircle2 size={16} />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {profileError && (
                <div className="alert-banner error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={16} />
                  <span>{profileError}</span>
                </div>
              )}

              <div className="form-row-2">
                <div className="form-group">
                  <label>ID Institucional (Inmutable)</label>
                  <input
                    type="text"
                    value={user?.user_code || ''}
                    disabled
                    style={{ opacity: 0.75, cursor: 'not-allowed', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700 }}
                  />
                </div>

                <div className="form-group">
                  <label>Nombre de Usuario (Inmutable)</label>
                  <input
                    type="text"
                    value={user?.username || ''}
                    disabled
                    style={{ opacity: 0.75, cursor: 'not-allowed' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Nombres y Apellidos *</label>
                <div className="input-with-icon">
                  <User size={16} className="input-icon" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ej. Juan Pérez Ramos"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Correo Electrónico Institucional *</label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@universidad.edu.pe"
                    required
                  />
                </div>
              </div>

              <div className="id-explanation-pill" style={{ marginTop: '1rem', marginBottom: '1.25rem' }}>
                <Sparkles size={14} style={{ color: 'hsl(var(--primary-color))', flexShrink: 0 }} />
                <span>
                  {user?.role === 'docente'
                    ? 'Al actualizar tu nombre completo, se actualizará automáticamente tu firma de autor en todos los casos que hayas publicado.'
                    : 'Tu nombre completo aparecerá en los reportes de calificaciones que tu docente supervise en sus clases.'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isUpdatingProfile || (fullName === user?.full_name && email === user?.email)}
                >
                  <Save size={15} />
                  {isUpdatingProfile ? 'Guardando cambios...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: SEGURIDAD & CONTRASEÑA */}
          {activeTab === 'seguridad' && (
            <form onSubmit={handlePasswordSubmit}>
              {passwordSuccess && (
                <div className="alert-banner success" style={{ marginBottom: '1rem' }}>
                  <CheckCircle2 size={16} />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              {passwordError && (
                <div className="alert-banner error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={16} />
                  <span>{passwordError}</span>
                </div>
              )}

              <div className="form-group">
                <label>Contraseña Actual *</label>
                <div className="input-with-icon">
                  <Lock size={16} className="input-icon" />
                  <input
                    type="password"
                    placeholder="Ingresa tu contraseña actual"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Nueva Contraseña *</label>
                  <div className="input-with-icon">
                    <Lock size={16} className="input-icon" />
                    <input
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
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
                      placeholder="Repite la nueva contraseña"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '0.5rem', marginBottom: '1.25rem' }}>
                Asegúrate de utilizar una contraseña segura que contenga letras y números.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
                >
                  <KeyRound size={15} />
                  {isChangingPassword ? 'Actualizando...' : 'Actualizar Contraseña'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: ZONA DE PELIGRO (ELIMINAR CUENTA) */}
          {activeTab === 'eliminar' && (
            <form onSubmit={handleDeleteAccountSubmit}>
              <div style={{
                background: 'hsl(var(--danger-color) / 0.08)',
                border: '1px solid hsl(var(--danger-color) / 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem 1.15rem',
                marginBottom: '1.25rem',
                color: 'hsl(var(--danger-color))'
              }}>
                <div style={{ fontWeight: 800, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.5rem' }}>
                  <AlertTriangle size={17} />
                  <span>Advertencia: Esta acción es completamente irreversible</span>
                </div>
                <p style={{ fontSize: '0.86rem', lineHeight: '1.6', margin: '0 0 0.5rem 0' }}>
                  Al eliminar tu cuenta, todos tus datos asociados serán purgados de forma permanente del sistema:
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.84rem', lineHeight: 1.7 }}>
                  {user?.role === 'alumno' ? (
                    <>
                      <li>Se borrará permanentemente todo tu historial de casos resueltos y notas.</li>
                      <li>Serás desvinculado de todas las clases y sesiones académicas en las que estás inscrito.</li>
                      <li>Tus métricas de análisis y progreso quedarán inaccesibles.</li>
                    </>
                  ) : (
                    <>
                      <li>Se eliminarán todas las clases y sesiones que hayas creado.</li>
                      <li>Todos los alumnos inscritos en tus clases quedarán desvinculados automáticamente.</li>
                      <li>Se eliminarán todos los casos jurídicos propuestos por ti (los 40 casos oficiales permanecerán intactos).</li>
                    </>
                  )}
                </ul>
              </div>

              {deleteError && (
                <div className="alert-banner error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={16} />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                  Para confirmar la eliminación permanente, escribe <strong style={{ color: 'hsl(var(--danger-color))' }}>ELIMINAR</strong> en el recuadro:
                </label>
                <input
                  type="text"
                  placeholder="ELIMINAR"
                  value={confirmDeleteText}
                  onChange={(e) => setConfirmDeleteText(e.target.value)}
                  disabled={isDeletingAccount}
                  style={{
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    borderColor: confirmDeleteText.trim().toUpperCase() === 'ELIMINAR' ? 'hsl(var(--danger-color))' : undefined
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onClose}
                  disabled={isDeletingAccount}
                >
                  Cancelar, conservar cuenta
                </button>
                <button
                  type="submit"
                  className="btn-danger"
                  disabled={isDeletingAccount || confirmDeleteText.trim().toUpperCase() !== 'ELIMINAR'}
                >
                  <Trash2 size={15} />
                  {isDeletingAccount ? 'Eliminando cuenta...' : 'Eliminar mi cuenta definitivamente'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
