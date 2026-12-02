import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  BarChart3, TrendingUp, Award, Target, CheckCircle2,
  RotateCcw, Trophy, Lock, Sparkles
} from 'lucide-react';

export default function StudentAnalytics() {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [badgeFilter, setBadgeFilter] = useState('all'); // 'all', 'unlocked', 'locked'

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/evaluations/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Error cargando analíticas:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 4.5) return 'hsl(var(--level-5))';
    if (score >= 3.5) return 'hsl(var(--level-4))';
    if (score >= 2.5) return 'hsl(var(--level-3))';
    if (score >= 1.5) return 'hsl(var(--level-2))';
    return 'hsl(var(--level-1))';
  };

  const getNivel = (score) => {
    if (score <= 1.9) return "Muy bajo";
    if (score <= 2.9) return "Bajo";
    if (score <= 3.9) return "Medio";
    if (score <= 4.9) return "Alto";
    return "Excelente";
  };

  if (isLoading) {
    return (
      <div className="tab-pane-container">
        <div className="loading-box info-card" style={{ marginTop: '1.5rem' }}>
          <div className="loading-spinner"></div>
          <span>Calculando tus métricas de desempeño jurídico y logros...</span>
        </div>
      </div>
    );
  }

  if (!stats || stats.total_cases_resolved === 0) {
    return (
      <div className="tab-pane-container">
        <div className="empty-state-card">
          <BarChart3 size={40} style={{ opacity: 0.4, margin: '0 auto 0.75rem auto' }} />
          <h3>Sin datos suficientes para gráficos</h3>
          <p>
            Resuelve casos en la sección <strong>"Resolver Casos"</strong> para generar tus métricas de consistencia,
            evolución de notas y desbloquear tus primeras <strong>Insignias Académicas</strong>.
          </p>
        </div>
      </div>
    );
  }

  const {
    total_cases_resolved,
    average_general,
    criteria_averages,
    timeline,
    performance_levels,
    badges = [],
    badges_unlocked_count = 0,
    total_badges = 8
  } = stats;

  // Filtrar insignias
  const filteredBadges = badges.filter(b => {
    if (badgeFilter === 'unlocked') return b.unlocked;
    if (badgeFilter === 'locked') return !b.unlocked;
    return true;
  });

  // Encontrar criterio más fuerte y más débil
  const criteriaList = [
    { key: 'estructura_logica', label: 'Estructura Lógica', val: criteria_averages.estructura_logica },
    { key: 'relevancia_pertinencia', label: 'Relevancia y Pertinencia', val: criteria_averages.relevancia_pertinencia },
    { key: 'consistencia_logica', label: 'Consistencia Lógica', val: criteria_averages.consistencia_logica },
    { key: 'cohesion_calidad', label: 'Cohesión Discursiva', val: criteria_averages.cohesion_calidad },
  ];

  criteriaList.sort((a, b) => b.val - a.val);
  const bestCriteria = criteriaList[0];

  // Configuración SVG para el gráfico de línea temporal
  const svgWidth = 600;
  const svgHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const points = timeline.map((pt, index) => {
    const x = timeline.length === 1
      ? svgWidth / 2
      : paddingX + (index / (timeline.length - 1)) * (svgWidth - paddingX * 2);
    const y = svgHeight - paddingY - (pt.score / 5) * (svgHeight - paddingY * 2);
    return { ...pt, x, y };
  });

  const pathD = points.length === 1
    ? `M ${points[0].x} ${points[0].y}`
    : points.reduce((acc, curr, idx) => {
      return idx === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
    }, '');

  const areaD = points.length > 1
    ? `${pathD} L ${points[points.length - 1].x} ${svgHeight - paddingY} L ${points[0].x} ${svgHeight - paddingY} Z`
    : '';

  const overallBadgePercent = Math.round((badges_unlocked_count / (total_badges || 8)) * 100);

  return (
    <div className="tab-pane-container">
      <div className="pane-header-box">
        <div>
          <h2 className="pane-title">Panel de Desempeño y Analítica</h2>
          <p className="pane-subtitle">
            Monitoreo gráfico de tu progreso, logros formativos y consolidación en argumentación jurídica.
          </p>
        </div>
        <button className="btn-secondary" onClick={fetchStats} title="Recalcular métricas">
          <RotateCcw size={15} />
          Actualizar
        </button>
      </div>

      {/* 1. Summary Hero KPI Cards */}
      <div className="analytics-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-pill" style={{ color: 'hsl(var(--primary-color))', backgroundColor: 'hsl(var(--primary-color) / 0.12)' }}>
            <Award size={20} />
          </div>
          <div className="kpi-value">{average_general.toFixed(2)}</div>
          <div className="kpi-label">Promedio General Ponderado</div>
          <div className="kpi-sub" style={{ color: getScoreColor(average_general) }}>
            Nivel: {getNivel(average_general)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-pill" style={{ color: 'hsl(var(--accent-color))', backgroundColor: 'hsl(var(--accent-color) / 0.12)' }}>
            <Target size={20} />
          </div>
          <div className="kpi-value">{total_cases_resolved}</div>
          <div className="kpi-label">Casos Evaluados</div>
          <div className="kpi-sub">Total de participaciones registradas</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-pill" style={{ color: 'hsl(var(--success-color))', backgroundColor: 'hsl(var(--success-color) / 0.12)' }}>
            <CheckCircle2 size={20} />
          </div>
          <div className="kpi-value" style={{ fontSize: '1.25rem' }}>{bestCriteria.label}</div>
          <div className="kpi-label">Mayor Fortaleza</div>
          <div className="kpi-sub" style={{ color: 'hsl(var(--success-color))' }}>
            Promedio: {bestCriteria.val.toFixed(2)} / 5.00
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-pill" style={{ color: 'hsl(var(--warning-color))', backgroundColor: 'hsl(var(--warning-color) / 0.12)' }}>
            <Trophy size={20} />
          </div>
          <div className="kpi-value">{badges_unlocked_count} / {total_badges}</div>
          <div className="kpi-label">Insignias Desbloqueadas</div>
          <div className="kpi-sub" style={{ color: 'hsl(var(--warning-color))' }}>
            {overallBadgePercent}% de progresión académica
          </div>
        </div>
      </div>

      {/* 2. SISTEMA DE GAMIFICACIÓN: INSIGNIAS Y LOGROS DE PROGRESIÓN */}
      <div className="info-card" style={{ marginBottom: '1.5rem', border: '1px solid hsl(var(--primary-color) / 0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              background: 'hsl(var(--warning-color) / 0.15)',
              color: 'hsl(var(--warning-color))',
              padding: '0.45rem',
              borderRadius: 'var(--radius-md)'
            }}>
              <Trophy size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                Insignias y Logros de Progresión Académica
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                Reconocimientos automáticos basados en consistencia, solidez de Toulmin y rigor lógico.
              </span>
            </div>
          </div>

          {/* Filtros de insignias */}
          <div style={{ display: 'flex', gap: '0.35rem', background: 'hsl(var(--bg-color-tertiary))', padding: '0.25rem', borderRadius: 'var(--radius-sm)' }}>
            <button
              className={`btn-filter ${badgeFilter === 'all' ? 'active' : ''}`}
              style={{
                background: badgeFilter === 'all' ? 'hsl(var(--primary-color))' : 'transparent',
                color: badgeFilter === 'all' ? '#fff' : 'hsl(var(--text-secondary))',
                border: 'none', padding: '0.25rem 0.65rem', borderRadius: 'var(--radius-sm)', fontSize: '0.76rem', cursor: 'pointer', fontWeight: 600
              }}
              onClick={() => setBadgeFilter('all')}
            >
              Todas ({badges.length})
            </button>
            <button
              className={`btn-filter ${badgeFilter === 'unlocked' ? 'active' : ''}`}
              style={{
                background: badgeFilter === 'unlocked' ? 'hsl(var(--success-color))' : 'transparent',
                color: badgeFilter === 'unlocked' ? '#fff' : 'hsl(var(--text-secondary))',
                border: 'none', padding: '0.25rem 0.65rem', borderRadius: 'var(--radius-sm)', fontSize: '0.76rem', cursor: 'pointer', fontWeight: 600
              }}
              onClick={() => setBadgeFilter('unlocked')}
            >
              Desbloqueadas ({badges_unlocked_count})
            </button>
            <button
              className={`btn-filter ${badgeFilter === 'locked' ? 'active' : ''}`}
              style={{
                background: badgeFilter === 'locked' ? 'hsl(var(--text-muted))' : 'transparent',
                color: badgeFilter === 'locked' ? '#fff' : 'hsl(var(--text-secondary))',
                border: 'none', padding: '0.25rem 0.65rem', borderRadius: 'var(--radius-sm)', fontSize: '0.76rem', cursor: 'pointer', fontWeight: 600
              }}
              onClick={() => setBadgeFilter('locked')}
            >
              En progreso ({badges.length - badges_unlocked_count})
            </button>
          </div>
        </div>

        {/* Barra de progreso global */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.3rem' }}>
            <span style={{ color: 'hsl(var(--text-muted))' }}>Nivel de maestría global</span>
            <span style={{ fontWeight: 700, color: 'hsl(var(--warning-color))' }}>
              {badges_unlocked_count} de {total_badges} logros alcanzados ({overallBadgePercent}%)
            </span>
          </div>
          <div style={{ height: '7px', background: 'hsl(var(--bg-color-tertiary))', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
            <div style={{
              width: `${overallBadgePercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, hsl(var(--primary-color)), hsl(var(--warning-color)))',
              transition: 'width 0.4s ease'
            }}></div>
          </div>
        </div>

        {/* Grilla de 8 Insignias */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.85rem' }}>
          {filteredBadges.map((b) => (
            <div
              key={b.id}
              style={{
                background: b.unlocked ? 'hsl(var(--bg-card))' : 'hsl(var(--bg-card) / 0.5)',
                border: `1.5px solid ${b.unlocked ? 'hsl(var(--warning-color) / 0.7)' : 'hsl(var(--border-color))'}`,
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: b.unlocked ? '0 0 12px hsl(var(--warning-color) / 0.15)' : 'none',
                position: 'relative',
                transition: 'all 0.2s ease'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <div style={{ fontSize: '1.8rem', lineHeight: 1 }}>{b.icon}</div>
                  {b.unlocked ? (
                    <span style={{
                      background: 'hsl(var(--warning-color) / 0.2)',
                      color: 'hsl(var(--warning-color))',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '0.15rem 0.5rem',
                      borderRadius: 'var(--radius-full)',
                      border: '1px solid hsl(var(--warning-color) / 0.5)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.2rem'
                    }}>
                      <Sparkles size={10} />
                      ¡Desbloqueada!
                    </span>
                  ) : (
                    <span style={{
                      background: 'hsl(var(--bg-color-tertiary))',
                      color: 'hsl(var(--text-muted))',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      padding: '0.15rem 0.45rem',
                      borderRadius: 'var(--radius-full)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.2rem'
                    }}>
                      <Lock size={10} />
                      {b.progress}%
                    </span>
                  )}
                </div>

                <h4 style={{
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  color: b.unlocked ? 'hsl(var(--text-primary))' : 'hsl(var(--text-secondary))',
                  marginBottom: '0.25rem'
                }}>
                  {b.title}
                </h4>

                <p style={{
                  fontSize: '0.78rem',
                  color: 'hsl(var(--text-muted))',
                  lineHeight: '1.45',
                  marginBottom: '0.75rem'
                }}>
                  {b.description}
                </p>
              </div>

              {/* Barra de progreso de la insignia */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'hsl(var(--text-muted))', marginBottom: '0.25rem' }}>
                  <span>Progreso:</span>
                  <span style={{ fontWeight: 700, color: b.unlocked ? 'hsl(var(--warning-color))' : 'hsl(var(--text-secondary))' }}>
                    {b.target === 1 ? (b.unlocked ? '1/1' : '0/1') : `${b.current} / ${b.target}`}
                  </span>
                </div>
                <div style={{ height: '5px', background: 'hsl(var(--bg-color-tertiary))', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  <div style={{
                    width: `${b.progress}%`,
                    height: '100%',
                    background: b.unlocked ? 'hsl(var(--warning-color))' : 'hsl(var(--primary-color))',
                    borderRadius: 'var(--radius-full)'
                  }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Evolución Temporal de Calificaciones */}
      <div className="chart-card info-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 className="section-title" style={{ margin: 0 }}>
              <TrendingUp size={18} />
              Evolución de Calificaciones
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
              Puntaje obtenido a lo largo de cada caso evaluado cronológicamente.
            </span>
          </div>
        </div>

        <div className="svg-chart-wrapper">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="line-chart-svg">
            {/* Líneas guía horizontales (1.0 a 5.0) */}
            {[1, 2, 3, 4, 5].map((lvl) => {
              const y = svgHeight - paddingY - (lvl / 5) * (svgHeight - paddingY * 2);
              return (
                <g key={lvl}>
                  <line
                    x1={paddingX}
                    y1={y}
                    x2={svgWidth - paddingX}
                    y2={y}
                    stroke="hsl(var(--border-color))"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={paddingX - 8}
                    y={y + 4}
                    fill="hsl(var(--text-muted))"
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    {lvl}.0
                  </text>
                </g>
              );
            })}

            {/* Área sombreada bajo la curva */}
            {areaD && (
              <path
                d={areaD}
                fill="url(#lineGradient)"
                opacity="0.35"
              />
            )}

            {/* Gradiente para el área */}
            <defs>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary-color))" stopOpacity="0.8" />
                <stop offset="100%" stopColor="hsl(var(--primary-color))" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Trazo de línea */}
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke="hsl(var(--primary-color))"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Puntos y etiquetas */}
            {points.map((pt, idx) => (
              <g key={idx} className="chart-point-group">
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="5"
                  fill="hsl(var(--bg-card))"
                  stroke={getScoreColor(pt.score)}
                  strokeWidth="3"
                />
                <text
                  x={pt.x}
                  y={pt.y - 10}
                  fill="hsl(var(--text-primary))"
                  fontSize="11"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {pt.score.toFixed(1)}
                </text>
                <text
                  x={pt.x}
                  y={svgHeight - 10}
                  fill="hsl(var(--text-muted))"
                  fontSize="9"
                  textAnchor="middle"
                >
                  {pt.case_title.length > 9 ? pt.case_title.slice(0, 9) + '..' : pt.case_title}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* 4. Gráficos de Criterios y Distribución de Niveles */}
      <div className="analytics-two-col-grid">
        {/* 4.1 Criterios de la Rúbrica */}
        <div className="chart-card info-card">
          <h3 className="section-title">
            <Award size={18} />
            Promedios por Criterio de la Rúbrica
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginBottom: '1.25rem' }}>
            Desempeño consolidado en cada una de las 4 competencias jurídicas evaluadas.
          </p>

          <div className="criteria-bars-list">
            {[
              { key: 'estructura_logica', label: 'Estructura Lógica del Argumento', val: criteria_averages.estructura_logica, desc: 'Toulmin: Datos, Garantía, Respaldo y Conclusión' },
              { key: 'relevancia_pertinencia', label: 'Relevancia y Pertinencia Normativa', val: criteria_averages.relevancia_pertinencia, desc: 'Alineamiento con hechos del caso y leyes peruanas' },
              { key: 'consistencia_logica', label: 'Consistencia Lógica del Razonamiento', val: criteria_averages.consistencia_logica, desc: 'Ausencia de falacias, sesgos y contradicciones' },
              { key: 'cohesion_calidad', label: 'Cohesión y Calidad Discursiva Oral', val: criteria_averages.cohesion_calidad, desc: 'Claridad, conectores jurídicos y elocuencia' },
            ].map((c) => {
              const pct = (c.val / 5) * 100;
              const color = getScoreColor(c.val);

              return (
                <div key={c.key} className="criteria-bar-item">
                  <div className="criteria-bar-header">
                    <div>
                      <span className="criteria-bar-label">{c.label}</span>
                      <span className="criteria-bar-sub">{c.desc}</span>
                    </div>
                    <span className="criteria-bar-score" style={{ color }}>
                      {c.val.toFixed(2)} / 5.00
                    </span>
                  </div>
                  <div className="criteria-bar-track">
                    <div
                      className="criteria-bar-fill"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4.2 Gráfico de Distribución de Niveles de Desempeño */}
        <div className="chart-card info-card">
          <h3 className="section-title">
            <BarChart3 size={18} />
            Distribución de Niveles de Logro
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginBottom: '1.25rem' }}>
            Frecuencia de calificaciones agrupadas por nivel de competencia.
          </p>

          <div className="levels-distribution-list">
            {[
              { name: 'Excelente', range: '5.00', color: 'hsl(var(--level-5))' },
              { name: 'Alto', range: '4.00 - 4.99', color: 'hsl(var(--level-4))' },
              { name: 'Medio', range: '3.00 - 3.99', color: 'hsl(var(--level-3))' },
              { name: 'Bajo', range: '2.00 - 2.99', color: 'hsl(var(--level-2))' },
              { name: 'Muy bajo', range: '1.00 - 1.99', color: 'hsl(var(--level-1))' },
            ].map((lvl) => {
              const count = performance_levels[lvl.name] || 0;
              const pct = total_cases_resolved > 0 ? (count / total_cases_resolved) * 100 : 0;

              return (
                <div key={lvl.name} className="level-distribution-item">
                  <div className="level-item-info">
                    <span className="level-name-dot" style={{ backgroundColor: lvl.color }}></span>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{lvl.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>({lvl.range})</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div className="level-bar-container">
                      <div
                        className="level-bar-fill"
                        style={{ width: `${pct}%`, backgroundColor: lvl.color }}
                      ></div>
                    </div>
                    <span style={{ minWidth: '40px', textAlign: 'right', fontSize: '0.82rem', fontWeight: 700 }}>
                      {count} {count === 1 ? 'caso' : 'casos'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
