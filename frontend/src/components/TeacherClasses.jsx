import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  School, Plus, Users, Copy, Check, Calendar,
  ArrowRight, FileSpreadsheet, X, AlertCircle,
  Trash2, AlertTriangle, Sliders, Scale, CheckCircle2
} from 'lucide-react';

export default function TeacherClasses({ onSelectClassReport }) {
  const { authFetch } = useAuth();
  const [classes, setClasses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);
  const [error, setError] = useState('');

  // Delete confirmation state
  const [classToDelete, setClassToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Ponderación de rúbrica personalizada
  const [weightModalClass, setWeightModalClass] = useState(null);
  const [weights, setWeights] = useState({
    estructura_logica: 25,
    relevancia_pertinencia: 25,
    consistencia_logica: 25,
    cohesion_calidad: 25
  });
  const [isSavingWeights, setIsSavingWeights] = useState(false);
  const [weightError, setWeightError] = useState('');
  const [weightSuccess, setWeightSuccess] = useState('');

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/classes/my');
      if (res.ok) {
        const data = await res.json();
        setClasses(data);
      }
    } catch (err) {
      console.error("Error cargando clases del docente:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsSubmitting(true);
    setError('');
    try {
      const res = await authFetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim(), description: newDesc.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al crear la clase');
      setNewTitle('');
      setNewDesc('');
      setShowModal(false);
      fetchClasses();
    } catch (err) {
      setError(err.message || 'No se pudo crear la clase');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteClass = async () => {
    if (!classToDelete) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      const res = await authFetch(`/api/classes/${classToDelete.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al eliminar la clase');
      setClassToDelete(null);
      fetchClasses();
    } catch (err) {
      setDeleteError(err.message || 'No se pudo eliminar la clase');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenWeightsModal = (cls) => {
    setWeightModalClass(cls);
    setWeightError('');
    setWeightSuccess('');

    // Cargar ponderaciones existentes o 25% por defecto
    const w = cls.rubric_weights || {};
    setWeights({
      estructura_logica: Math.round((w.estructura_logica !== undefined ? w.estructura_logica : 0.25) * 100),
      relevancia_pertinencia: Math.round((w.relevancia_pertinencia !== undefined ? w.relevancia_pertinencia : 0.25) * 100),
      consistencia_logica: Math.round((w.consistencia_logica !== undefined ? w.consistencia_logica : 0.25) * 100),
      cohesion_calidad: Math.round((w.cohesion_calidad !== undefined ? w.cohesion_calidad : 0.25) * 100)
    });
  };

  const currentTotalWeight = Number(weights.estructura_logica || 0) +
    Number(weights.relevancia_pertinencia || 0) +
    Number(weights.consistencia_logica || 0) +
    Number(weights.cohesion_calidad || 0);

  const applyPreset = (est, rel, con, coh) => {
    setWeights({
      estructura_logica: est,
      relevancia_pertinencia: rel,
      consistencia_logica: con,
      cohesion_calidad: coh
    });
    setWeightError('');
  };

  const handleSaveWeights = async () => {
    if (currentTotalWeight !== 100) {
      setWeightError(`La suma de ponderaciones debe ser exactamente 100% (actualmente es ${currentTotalWeight}%).`);
      return;
    }
    setIsSavingWeights(true);
    setWeightError('');
    setWeightSuccess('');

    try {
      const res = await authFetch(`/api/classes/${weightModalClass.id}/weights`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estructura_logica: weights.estructura_logica,
          relevancia_pertinencia: weights.relevancia_pertinencia,
          consistencia_logica: weights.consistencia_logica,
          cohesion_calidad: weights.cohesion_calidad
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al guardar ponderaciones');

      setWeightSuccess('✓ Ponderación guardada y aplicada exitosamente a la clase.');
      fetchClasses();
      setTimeout(() => {
        setWeightModalClass(null);
        setWeightSuccess('');
      }, 1400);
    } catch (err) {
      setWeightError(err.message || 'Error guardando ponderaciones');
    } finally {
      setIsSavingWeights(false);
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2200);
  };

  const formatDate = (isoStr) => {
    try {
      return new Date(isoStr).toLocaleDateString('es-PE', {
        day: '2-digit', month: 'short', year: 'numeric'
      });
    } catch { return isoStr; }
  };

  return (
    <div className="tab-pane-container">
      <div className="pane-header-box">
        <div>
          <h2 className="pane-title">Gestión de Clases y Sesiones</h2>
          <p className="pane-subtitle">
            Crea espacios académicos independientes para cada grupo de estudiantes y supervisa su avance individual.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          Crear Nueva Clase
        </button>
      </div>

      {isLoading ? (
        <div className="loading-box info-card" style={{ marginTop: '1.5rem' }}>
          <div className="loading-spinner"></div>
          <span>Cargando tus clases registradas...</span>
        </div>
      ) : classes.length === 0 ? (
        <div className="empty-state-card">
          <School size={40} style={{ opacity: 0.4, margin: '0 auto 0.75rem auto' }} />
          <h3>No tienes clases activas</h3>
          <p>Crea tu primera clase haciendo clic en <strong>"Crear Nueva Clase"</strong>. El sistema generará automáticamente un código único para que tus alumnos se vinculen.</p>
        </div>
      ) : (
        <div className="classes-grid">
          {classes.map((cls) => {
            const w = cls.rubric_weights || { estructura_logica: 0.25, relevancia_pertinencia: 0.25, consistencia_logica: 0.25, cohesion_calidad: 0.25 };

            return (
              <div key={cls.id} className="teacher-class-card info-card">
                <div className="teacher-class-card-header">
                  <div>
                    <h3 className="class-card-title">{cls.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginTop: '0.2rem' }}>
                      <Calendar size={12} />
                      <span>Creada el {formatDate(cls.created_at)}</span>
                    </div>
                  </div>
                  <div className="class-code-copy-box">
                    <span className="code-text">{cls.code}</span>
                    <button
                      className="btn-icon-copy"
                      onClick={() => handleCopyCode(cls.code)}
                      title="Copiar código para compartir con alumnos"
                    >
                      {copiedCode === cls.code
                        ? <Check size={14} style={{ color: 'hsl(var(--success-color))' }} />
                        : <Copy size={14} />}
                    </button>
                  </div>
                </div>

                {cls.description && (
                  <p className="class-card-desc">{cls.description}</p>
                )}

                {/* Resumen de ponderación actual */}
                <div style={{
                  background: 'hsl(var(--bg-color-tertiary))',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.45rem 0.65rem',
                  fontSize: '0.78rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '0.5rem',
                  marginBottom: '0.5rem'
                }}>
                  <span style={{ color: 'hsl(var(--text-secondary))', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Scale size={13} style={{ color: 'hsl(var(--primary-color))' }} />
                    Ponderación:
                  </span>
                  <span style={{ fontWeight: 600, color: 'hsl(var(--text-primary))' }}>
                    Est {Math.round(w.estructura_logica * 100)}% | Rel {Math.round(w.relevancia_pertinencia * 100)}% | Con {Math.round(w.consistencia_logica * 100)}% | Coh {Math.round(w.cohesion_calidad * 100)}%
                  </span>
                </div>

                <div className="teacher-class-card-footer">
                  <div className="enrolled-badge">
                    <Users size={15} />
                    <span><strong>{cls.enrolled_students}</strong> {cls.enrolled_students === 1 ? 'alumno' : 'alumnos'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      className="btn-secondary"
                      style={{ gap: '0.35rem', fontSize: '0.8rem', padding: '0.4rem 0.65rem' }}
                      onClick={() => handleOpenWeightsModal(cls)}
                      title="Configurar pesos porcentuales de los 4 criterios de la rúbrica"
                    >
                      <Sliders size={14} />
                      Ponderar Rúbrica
                    </button>
                    <button
                      className="btn-secondary"
                      style={{ gap: '0.4rem', fontSize: '0.8rem', padding: '0.4rem 0.65rem' }}
                      onClick={() => onSelectClassReport && onSelectClassReport(cls.id)}
                    >
                      <FileSpreadsheet size={14} />
                      Ver Reporte
                    </button>
                    <button
                      className="btn-danger-outline"
                      style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem', gap: '0.35rem' }}
                      onClick={() => { setClassToDelete(cls); setDeleteError(''); }}
                      title="Eliminar esta clase"
                    >
                      <Trash2 size={14} />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Crear clase */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <School size={20} style={{ color: 'hsl(var(--primary-color))' }} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Crear Clase / Sesión Académica</h3>
              </div>
              <button className="btn-icon-close" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateClass}>
              <div className="modal-body">
                {error && (
                  <div className="alert-banner error" style={{ marginBottom: '1rem' }}>
                    <AlertCircle size={16} /><span>{error}</span>
                  </div>
                )}
                <div className="form-group">
                  <label>Nombre de la Clase o Asignatura *</label>
                  <input
                    type="text"
                    placeholder="Ej. Argumentación y Lógica Jurídica - Sección A"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required autoFocus
                  />
                </div>
                <div className="form-group">
                  <label>Descripción u Observaciones (Opcional)</label>
                  <textarea
                    rows={3}
                    placeholder="Ej. Semestre 2026-I, casos de Derecho Civil y Constitucional..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>
                <div className="id-explanation-pill">
                  <span>El sistema generará automáticamente un código único con formato <strong>CLS-XXXXXX</strong>.</span>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={isSubmitting || !newTitle.trim()}>
                  {isSubmitting ? 'Creando...' : 'Crear Clase'}
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ponderación Personalizada de Rúbrica */}
      {weightModalClass && (
        <div className="modal-overlay" onClick={() => { if (!isSavingWeights) setWeightModalClass(null); }}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sliders size={20} style={{ color: 'hsl(var(--primary-color))' }} />
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>Ponderación de Rúbrica</h3>
                  <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>{weightModalClass.title}</span>
                </div>
              </div>
              <button className="btn-icon-close" onClick={() => setWeightModalClass(null)} disabled={isSavingWeights}><X size={18} /></button>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem', lineHeight: '1.5' }}>
                Configura el peso porcentual de cada uno de los 4 criterios de evaluación según los objetivos pedagógicos de esta sesión. La suma total debe ser exactamente <strong>100%</strong>.
              </p>

              {weightError && (
                <div className="alert-banner error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={15} /><span>{weightError}</span>
                </div>
              )}

              {weightSuccess && (
                <div className="alert-banner success" style={{ marginBottom: '1rem' }}>
                  <CheckCircle2 size={15} /><span>{weightSuccess}</span>
                </div>
              )}

              {/* Botones de Preajustes Rápidos */}
              <div style={{ marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'hsl(var(--text-muted))', textTransform: 'uppercase' }}>
                  Plantillas Pedagógicas Recomendadas:
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginTop: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.76rem', padding: '0.35rem 0.5rem', textAlign: 'center' }}
                    onClick={() => applyPreset(25, 25, 25, 25)}
                  >
                    Equitativo (25% c/u)
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.76rem', padding: '0.35rem 0.5rem', textAlign: 'center' }}
                    onClick={() => applyPreset(40, 20, 20, 20)}
                  >
                    Énfasis Estructura (40%)
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.76rem', padding: '0.35rem 0.5rem', textAlign: 'center' }}
                    onClick={() => applyPreset(20, 20, 40, 20)}
                  >
                    Énfasis Consistencia (40%)
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.76rem', padding: '0.35rem 0.5rem', textAlign: 'center' }}
                    onClick={() => applyPreset(20, 20, 20, 40)}
                  >
                    Énfasis Cohesión (40%)
                  </button>
                </div>
              </div>

              {/* Sliders / Inputs para cada criterio */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {/* 1. Estructura Lógica */}
                <div style={{ background: 'hsl(var(--bg-color-tertiary))', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>1. Estructura lógica del argumento</span>
                    <span style={{ fontWeight: 800, color: 'hsl(var(--primary-color))', fontSize: '0.95rem' }}>
                      {weights.estructura_logica}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="70"
                    step="5"
                    style={{ width: '100%', cursor: 'pointer' }}
                    value={weights.estructura_logica}
                    onChange={(e) => setWeights({ ...weights, estructura_logica: Number(e.target.value) })}
                  />
                </div>

                {/* 2. Relevancia y Pertinencia */}
                <div style={{ background: 'hsl(var(--bg-color-tertiary))', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>2. Relevancia y pertinencia del contenido</span>
                    <span style={{ fontWeight: 800, color: 'hsl(var(--primary-color))', fontSize: '0.95rem' }}>
                      {weights.relevancia_pertinencia}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="70"
                    step="5"
                    style={{ width: '100%', cursor: 'pointer' }}
                    value={weights.relevancia_pertinencia}
                    onChange={(e) => setWeights({ ...weights, relevancia_pertinencia: Number(e.target.value) })}
                  />
                </div>

                {/* 3. Consistencia Lógica */}
                <div style={{ background: 'hsl(var(--bg-color-tertiary))', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>3. Consistencia lógica del razonamiento</span>
                    <span style={{ fontWeight: 800, color: 'hsl(var(--primary-color))', fontSize: '0.95rem' }}>
                      {weights.consistencia_logica}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="70"
                    step="5"
                    style={{ width: '100%', cursor: 'pointer' }}
                    value={weights.consistencia_logica}
                    onChange={(e) => setWeights({ ...weights, consistencia_logica: Number(e.target.value) })}
                  />
                </div>

                {/* 4. Cohesión y Calidad Discursiva */}
                <div style={{ background: 'hsl(var(--bg-color-tertiary))', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>4. Cohesión y calidad discursiva</span>
                    <span style={{ fontWeight: 800, color: 'hsl(var(--primary-color))', fontSize: '0.95rem' }}>
                      {weights.cohesion_calidad}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="70"
                    step="5"
                    style={{ width: '100%', cursor: 'pointer' }}
                    value={weights.cohesion_calidad}
                    onChange={(e) => setWeights({ ...weights, cohesion_calidad: Number(e.target.value) })}
                  />
                </div>
              </div>

              {/* Barra de Validación de Suma Total (100%) */}
              <div style={{
                marginTop: '1.25rem',
                padding: '0.65rem 1rem',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: currentTotalWeight === 100 ? 'hsl(var(--success-color) / 0.12)' : 'hsl(var(--danger-color) / 0.12)',
                border: `1px solid ${currentTotalWeight === 100 ? 'hsl(var(--success-color))' : 'hsl(var(--danger-color))'}`
              }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>Suma Total Ponderada:</span>
                <span style={{
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  color: currentTotalWeight === 100 ? 'hsl(var(--success-color))' : 'hsl(var(--danger-color))'
                }}>
                  {currentTotalWeight}% {currentTotalWeight === 100 ? '✓ Exacto' : `(Debe ser 100%)`}
                </span>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setWeightModalClass(null)} disabled={isSavingWeights}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveWeights}
                disabled={isSavingWeights || currentTotalWeight !== 100}
                style={{ gap: '0.4rem' }}
              >
                <Check size={16} />
                {isSavingWeights ? 'Guardando...' : 'Aplicar Ponderaciones'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmar eliminación de clase */}
      {classToDelete && (
        <div className="modal-overlay" onClick={() => { if (!isDeleting) setClassToDelete(null); }}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} style={{ color: 'hsl(var(--danger-color))' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'hsl(var(--danger-color))' }}>
                  Eliminar / Terminar Clase
                </h3>
              </div>
              <button className="btn-icon-close" onClick={() => setClassToDelete(null)} disabled={isDeleting}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                ¿Estás seguro de que deseas eliminar y dar por concluida la clase <strong>"{classToDelete.title}"</strong>?
              </p>
              <div style={{
                background: 'hsl(var(--bg-color-tertiary))',
                border: '1px solid hsl(var(--border-color))',
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 1rem',
                marginBottom: '1rem',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between'
              }}>
                <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>Código: <strong style={{ color: 'hsl(var(--text-primary))' }}>{classToDelete.code}</strong></span>
                <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>Matriculados: <strong style={{ color: 'hsl(var(--text-primary))' }}>{classToDelete.enrolled_students}</strong></span>
              </div>
              <div style={{
                background: 'hsl(var(--danger-color) / 0.08)',
                border: '1px solid hsl(var(--danger-color) / 0.3)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.6rem 0.85rem',
                display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
                fontSize: '0.84rem', color: 'hsl(var(--danger-color))'
              }}>
                <AlertTriangle size={15} style={{ marginTop: '0.1rem', flexShrink: 0 }} />
                <span>Esta acción es <strong>irreversible</strong>. Los alumnos vinculados serán desvinculados de este espacio de trabajo.</span>
              </div>
              {deleteError && (
                <div className="alert-banner error" style={{ marginTop: '0.75rem' }}>
                  <AlertCircle size={15} /><span>{deleteError}</span>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setClassToDelete(null)} disabled={isDeleting}>Cancelar</button>
              <button className="btn-danger" onClick={handleConfirmDeleteClass} disabled={isDeleting}>
                <Trash2 size={15} />
                {isDeleting ? 'Eliminando...' : 'Sí, eliminar clase'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
