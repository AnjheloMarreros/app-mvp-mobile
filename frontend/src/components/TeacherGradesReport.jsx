import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Users, RotateCcw, X, FileSpreadsheet, Printer,
  MessageSquare, Check, Edit3, Send
} from 'lucide-react';

export default function TeacherGradesReport({ preselectedClassId }) {
  const { authFetch } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(preselectedClassId || null);
  const [reportData, setReportData] = useState(null);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [selectedStudentSubmissions, setSelectedStudentSubmissions] = useState(null);

  // Estados para comentario docente manual
  const [editingCommentSubId, setEditingCommentSubId] = useState(null);
  const [teacherCommentText, setTeacherCommentText] = useState('');
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [commentSuccessMsg, setCommentSuccessMsg] = useState('');

  // Estado para modal de impresión / PDF
  const [showPrintModal, setShowPrintModal] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      loadReport(selectedClassId);
    }
  }, [selectedClassId]);

  const loadClasses = async () => {
    setIsLoadingClasses(true);
    try {
      const res = await authFetch('/api/classes/my');
      if (res.ok) {
        const data = await res.json();
        setClasses(data);
        if (data.length > 0 && !selectedClassId) {
          setSelectedClassId(data[0].id);
        }
      }
    } catch (err) {
      console.error("Error cargando clases del docente:", err);
    } finally {
      setIsLoadingClasses(false);
    }
  };

  const loadReport = async (classId) => {
    setIsLoadingReport(true);
    try {
      const res = await authFetch(`/api/classes/${classId}/report`);
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      }
    } catch (err) {
      console.error("Error cargando reporte de notas:", err);
    } finally {
      setIsLoadingReport(false);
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
    if (score === 0) return "Sin entregas";
    if (score <= 1.9) return "Muy bajo";
    if (score <= 2.9) return "Bajo";
    if (score <= 3.9) return "Medio";
    if (score <= 4.9) return "Alto";
    return "Excelente";
  };

  const formatDate = (isoStr) => {
    try {
      return new Date(isoStr).toLocaleDateString('es-PE', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return isoStr;
    }
  };

  // 1. Exportación a Excel (.csv con UTF-8 BOM para apertura nativa en Microsoft Excel)
  const handleExportExcel = () => {
    if (!reportData || !reportData.students || reportData.students.length === 0) return;

    // Encabezados con codificación limpia y separador de punto y coma
    const headers = [
      "ID Institucional",
      "Nombre Completo",
      "Correo Electrónico",
      "Casos Evaluados",
      "Promedio Estructura Lógica (/5)",
      "Promedio Relevancia (/5)",
      "Promedio Consistencia (/5)",
      "Promedio Cohesión (/5)",
      "Promedio Ponderado Final (/5)",
      "Nivel de Desempeño",
      "Observación Docente"
    ];

    const rows = reportData.students.map(st => {
      // Calcular promedios por criterio de las entregas del alumno
      let sumEst = 0, sumRel = 0, sumCon = 0, sumCoh = 0;
      const count = st.submissions?.length || 0;
      let lastTeacherComment = "";

      if (count > 0) {
        st.submissions.forEach(sub => {
          const r = sub.rubric_scores || {};
          sumEst += (r.estructura_logica || 0);
          sumRel += (r.relevancia_pertinencia || 0);
          sumCon += (r.consistencia_logica || 0);
          sumCoh += (r.cohesion_calidad || 0);
          if (sub.teacher_comment) {
            lastTeacherComment = sub.teacher_comment;
          }
        });
      }

      const avgEst = count > 0 ? (sumEst / count).toFixed(2) : "-";
      const avgRel = count > 0 ? (sumRel / count).toFixed(2) : "-";
      const avgCon = count > 0 ? (sumCon / count).toFixed(2) : "-";
      const avgCoh = count > 0 ? (sumCoh / count).toFixed(2) : "-";
      const avgFinal = count > 0 ? st.average_score.toFixed(2) : "-";
      const nivel = getNivel(st.average_score);

      const escapeCSV = (val) => {
        const str = String(val ?? "");
        return `"${str.replace(/"/g, '""')}"`;
      };

      return [
        escapeCSV(st.user_code),
        escapeCSV(st.full_name),
        escapeCSV(st.email),
        escapeCSV(st.total_cases_resolved),
        escapeCSV(avgEst),
        escapeCSV(avgRel),
        escapeCSV(avgCon),
        escapeCSV(avgCoh),
        escapeCSV(avgFinal),
        escapeCSV(nivel),
        escapeCSV(lastTeacherComment)
      ].join(";");
    });

    // Ponderaciones de rúbrica en cabecera de información
    const w = reportData.rubric_weights || { estructura_logica: 0.25, relevancia_pertinencia: 0.25, consistencia_logica: 0.25, cohesion_calidad: 0.25 };
    const weightsInfo = `Ponderaciones de la Rúbrica: Estructura Lógica (${Math.round((w.estructura_logica || 0.25) * 100)}%); Relevancia (${Math.round((w.relevancia_pertinencia || 0.25) * 100)}%); Consistencia (${Math.round((w.consistencia_logica || 0.25) * 100)}%); Cohesión (${Math.round((w.cohesion_calidad || 0.25) * 100)}%)`;

    const metaInfo = [
      `"REPORTE ACADÉMICO DE NOTAS - ARGUMENTACIÓN JURÍDICA"`,
      `"Clase: ${reportData.class_title.replace(/"/g, '""')}"`,
      `"Código de Clase: ${reportData.class_code}"`,
      `"Fecha de Generación: ${new Date().toLocaleDateString('es-PE')} ${new Date().toLocaleTimeString('es-PE')}"`,
      `"${weightsInfo}"`,
      "" // Línea vacía antes de la tabla
    ].join("\r\n");

    const csvContent = "\ufeff" + metaInfo + "\r\n" + headers.join(";") + "\r\n" + rows.join("\r\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const sanitizedTitle = (reportData.class_title || "Clase").replace(/[^a-zA-Z0-9_\-]/g, "_");
    link.setAttribute("href", url);
    link.setAttribute("download", `Sabana_Notas_${sanitizedTitle}_${reportData.class_code}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 2. Impresión y Exportación a PDF oficial (Aislamiento vía iframe limpio para evitar páginas en blanco)
  const handlePrintOfficialAct = () => {
    const printElement = document.getElementById('printable-official-act');
    if (!printElement) {
      window.print();
      return;
    }

    // Crear un iframe temporal invisible para garantizar aislamiento total y 0% hojas en blanco
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      window.print();
      return;
    }

    const printStyles = `
      <style>
        @page {
          size: A4 portrait;
          margin: 14mm 15mm;
        }
        * {
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }
        body {
          margin: 0;
          padding: 0;
          color: #1a202c;
          background: #ffffff;
          font-size: 10pt;
          line-height: 1.4;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        h2, h3, h4, p {
          margin: 0;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
          margin-bottom: 20px;
          font-size: 8.5pt;
        }
        th, td {
          border: 1px solid #cbd5e0;
          padding: 6px 7px;
        }
        th {
          background-color: #2b6cb0 !important;
          color: #ffffff !important;
          font-weight: 700;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        tr:nth-child(even) td {
          background-color: #f7fafc !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      </style>
    `;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <title>Acta_Evaluacion_${reportData?.class_code || 'Oficial'}</title>
          ${printStyles}
        </head>
        <body>
          ${printElement.innerHTML}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (e) {
        console.error("Error al imprimir desde iframe:", e);
        window.print();
      } finally {
        setTimeout(() => {
          try {
            document.body.removeChild(iframe);
          } catch { }
        }, 2000);
      }
    }, 350);
  };

  // 3. Guardar Comentario Manual Docente
  const handleSaveTeacherComment = async (submissionId) => {
    if (!teacherCommentText.trim()) return;
    setIsSavingComment(true);
    setCommentSuccessMsg('');

    try {
      const res = await authFetch(`/api/evaluations/${submissionId}/teacher-comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: teacherCommentText.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al guardar la observación');

      // Actualizar en el estado local de selectedStudentSubmissions
      if (selectedStudentSubmissions) {
        const updatedSubs = selectedStudentSubmissions.submissions.map(sub => {
          if (sub.id === submissionId) {
            return {
              ...sub,
              teacher_comment: data.teacher_comment,
              teacher_comment_at: data.teacher_comment_at
            };
          }
          return sub;
        });
        setSelectedStudentSubmissions({
          ...selectedStudentSubmissions,
          submissions: updatedSubs
        });
      }

      // Actualizar en reportData
      if (reportData) {
        const updatedStudents = reportData.students.map(st => {
          if (st.student_id === selectedStudentSubmissions?.student_id) {
            const upSubs = st.submissions.map(sub => {
              if (sub.id === submissionId) {
                return {
                  ...sub,
                  teacher_comment: data.teacher_comment,
                  teacher_comment_at: data.teacher_comment_at
                };
              }
              return sub;
            });
            return { ...st, submissions: upSubs };
          }
          return st;
        });
        setReportData({ ...reportData, students: updatedStudents });
      }

      setEditingCommentSubId(null);
      setTeacherCommentText('');
      setCommentSuccessMsg('✓ Observación docente guardada exitosamente.');
      setTimeout(() => setCommentSuccessMsg(''), 3000);
    } catch (err) {
      console.error("Error guardando comentario docente:", err);
      alert(err.message || 'Error al guardar comentario.');
    } finally {
      setIsSavingComment(false);
    }
  };

  const startEditingComment = (sub) => {
    setEditingCommentSubId(sub.id);
    setTeacherCommentText(sub.teacher_comment || '');
    setCommentSuccessMsg('');
  };

  // Calcular promedios generales de la clase para el reporte PDF
  const classAverages = (() => {
    if (!reportData || !reportData.students || reportData.students.length === 0) {
      return { general: 0, estructura: 0, relevancia: 0, consistencia: 0, cohesion: 0, totalSubmissions: 0 };
    }
    let totalScore = 0;
    let sumEst = 0, sumRel = 0, sumCon = 0, sumCoh = 0;
    let evalStudentsCount = 0;
    let totalSubs = 0;

    reportData.students.forEach(st => {
      if (st.total_cases_resolved > 0) {
        evalStudentsCount++;
        totalScore += st.average_score;
      }
      st.submissions?.forEach(sub => {
        totalSubs++;
        const r = sub.rubric_scores || {};
        sumEst += (r.estructura_logica || 0);
        sumRel += (r.relevancia_pertinencia || 0);
        sumCon += (r.consistencia_logica || 0);
        sumCoh += (r.cohesion_calidad || 0);
      });
    });

    return {
      general: evalStudentsCount > 0 ? (totalScore / evalStudentsCount).toFixed(2) : "0.00",
      estructura: totalSubs > 0 ? (sumEst / totalSubs).toFixed(2) : "0.00",
      relevancia: totalSubs > 0 ? (sumRel / totalSubs).toFixed(2) : "0.00",
      consistencia: totalSubs > 0 ? (sumCon / totalSubs).toFixed(2) : "0.00",
      cohesion: totalSubs > 0 ? (sumCoh / totalSubs).toFixed(2) : "0.00",
      totalSubmissions: totalSubs
    };
  })();

  const w = reportData?.rubric_weights || {
    estructura_logica: 0.25,
    relevancia_pertinencia: 0.25,
    consistencia_logica: 0.25,
    cohesion_calidad: 0.25
  };

  return (
    <div className="tab-pane-container">
      <div className="pane-header-box no-print">
        <div>
          <h2 className="pane-title">Reporte de Calificaciones por Clase</h2>
          <p className="pane-subtitle">
            Monitoreo en tiempo real de las posturas argumentativas y dictámenes de los alumnos inscritos.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {selectedClassId && (
            <button
              className="btn-secondary"
              onClick={() => loadReport(selectedClassId)}
              title="Actualizar reporte"
            >
              <RotateCcw size={15} />
              Actualizar
            </button>
          )}

          {reportData && reportData.students?.length > 0 && (
            <>
              <button
                className="btn-secondary"
                onClick={handleExportExcel}
                title="Descargar sábana de notas en formato Excel (.csv con UTF-8 BOM)"
                style={{ gap: '0.4rem', color: 'hsl(var(--success-color))', borderColor: 'hsl(var(--success-color) / 0.4)' }}
              >
                <FileSpreadsheet size={16} />
                Exportar a Excel (.xlsx)
              </button>

              <button
                className="btn-primary"
                onClick={() => setShowPrintModal(true)}
                title="Visualizar e imprimir acta oficial o guardar en PDF"
                style={{ gap: '0.4rem' }}
              >
                <Printer size={16} />
                Acta Resumen PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Selector de Clase */}
      <div className="class-selector-bar info-card no-print" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Seleccionar Clase:</span>
          {isLoadingClasses ? (
            <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>Cargando clases...</span>
          ) : classes.length === 0 ? (
            <span style={{ fontSize: '0.85rem', color: 'hsl(var(--warning-color))' }}>
              No tienes clases creadas aún. Crea una en la pestaña <strong>"Mis Clases"</strong>.
            </span>
          ) : (
            <select
              className="search-input"
              style={{ minWidth: '280px', padding: '0.5rem 0.85rem' }}
              value={selectedClassId || ''}
              onChange={(e) => setSelectedClassId(Number(e.target.value))}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.code}) - {c.enrolled_students} alumnos
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Report Table */}
      {isLoadingReport ? (
        <div className="loading-box info-card no-print">
          <div className="loading-spinner"></div>
          <span>Generando cuadro de calificaciones...</span>
        </div>
      ) : !reportData || reportData.students.length === 0 ? (
        <div className="empty-state-card no-print">
          <Users size={36} style={{ opacity: 0.4, margin: '0 auto 0.75rem auto' }} />
          <h4>No hay alumnos matriculados en esta clase</h4>
          <p>
            Comparte el código <strong>{reportData?.class_code}</strong> con tus estudiantes para que se vinculen a tu clase.
          </p>
        </div>
      ) : (
        <div className="grades-table-card info-card no-print">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{reportData.class_title}</h3>
              <span style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))' }}>
                Código de Clase: <strong>{reportData.class_code}</strong> | Total matriculados: <strong>{reportData.total_enrolled}</strong>
              </span>
            </div>
            {/* Ponderación badge */}
            <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', background: 'hsl(var(--bg-color-tertiary))', padding: '0.35rem 0.65rem', borderRadius: 'var(--radius-sm)' }}>
              Ponderación: Estructura {Math.round(w.estructura_logica * 100)}% | Relevancia {Math.round(w.relevancia_pertinencia * 100)}% | Consistencia {Math.round(w.consistencia_logica * 100)}% | Cohesión {Math.round(w.cohesion_calidad * 100)}%
            </div>
          </div>

          <div className="table-responsive">
            <table className="grades-table">
              <thead>
                <tr>
                  <th>ID Institucional</th>
                  <th>Alumno</th>
                  <th>Correo</th>
                  <th style={{ textAlign: 'center' }}>Casos Resueltos</th>
                  <th style={{ textAlign: 'center' }}>Promedio Ponderado</th>
                  <th style={{ textAlign: 'center' }}>Nivel</th>
                  <th style={{ textAlign: 'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {reportData.students.map((st) => {
                  const scoreColor = getScoreColor(st.average_score);
                  const nivel = getNivel(st.average_score);

                  return (
                    <tr key={st.student_id}>
                      <td>
                        <span className="user-code-pill" data-role="alumno">
                          {st.user_code}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700 }}>{st.full_name}</td>
                      <td style={{ color: 'hsl(var(--text-secondary))' }}>{st.email}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>
                        {st.total_cases_resolved}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontWeight: 800, color: scoreColor, fontSize: '1.05rem' }}>
                          {st.total_cases_resolved > 0 ? st.average_score.toFixed(2) : '-'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="case-badge" style={{ color: scoreColor, borderColor: scoreColor }}>
                          {nivel}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          disabled={st.total_cases_resolved === 0}
                          onClick={() => setSelectedStudentSubmissions(st)}
                        >
                          Ver Entregas ({st.total_cases_resolved})
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal para ver detalle de entregas del alumno y emitir retroalimentación docente manual */}
      {selectedStudentSubmissions && (
        <div className="modal-overlay no-print" onClick={() => setSelectedStudentSubmissions(null)}>
          <div className="modal-card-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="user-code-pill" data-role="alumno" style={{ marginBottom: '0.4rem', display: 'inline-flex' }}>
                  {selectedStudentSubmissions.user_code}
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  Entregas de {selectedStudentSubmissions.full_name}
                </h3>
                <span style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))' }}>
                  Promedio general: <strong>{selectedStudentSubmissions.average_score.toFixed(2)} / 5.00</strong> ({selectedStudentSubmissions.total_cases_resolved} casos resueltos)
                </span>
              </div>
              <button className="btn-icon-close" onClick={() => setSelectedStudentSubmissions(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body-scroll">
              {commentSuccessMsg && (
                <div className="alert-banner success" style={{ marginBottom: '1rem' }}>
                  <Check size={16} />
                  <span>{commentSuccessMsg}</span>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {selectedStudentSubmissions.submissions.map((sub, i) => (
                  <div key={sub.id || i} className="info-card" style={{ borderLeft: `4px solid ${getScoreColor(sub.score_total)}`, position: 'relative' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.6rem' }}>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{sub.case_title}</h4>
                        <span style={{ fontSize: '0.76rem', color: 'hsl(var(--text-muted))' }}>
                          Evaluado el {formatDate(sub.created_at)}
                        </span>
                      </div>
                      <div className="history-score-badge" style={{ borderColor: getScoreColor(sub.score_total), color: getScoreColor(sub.score_total) }}>
                        <span className="score-num">{sub.score_total.toFixed(2)}</span>
                        <span className="score-nivel">{getNivel(sub.score_total)}</span>
                      </div>
                    </div>

                    {/* Rubric scores */}
                    <div className="history-rubric-mini-grid" style={{ marginBottom: '0.75rem' }}>
                      <div className="rubric-mini-chip">
                        <span className="chip-name">Estructura ({Math.round(w.estructura_logica * 100)}%)</span>
                        <span className="chip-val">{sub.rubric_scores?.estructura_logica || '-'}/5</span>
                      </div>
                      <div className="rubric-mini-chip">
                        <span className="chip-name">Relevancia ({Math.round(w.relevancia_pertinencia * 100)}%)</span>
                        <span className="chip-val">{sub.rubric_scores?.relevancia_pertinencia || '-'}/5</span>
                      </div>
                      <div className="rubric-mini-chip">
                        <span className="chip-name">Consistencia ({Math.round(w.consistencia_logica * 100)}%)</span>
                        <span className="chip-val">{sub.rubric_scores?.consistencia_logica || '-'}/5</span>
                      </div>
                      <div className="rubric-mini-chip">
                        <span className="chip-name">Cohesión ({Math.round(w.cohesion_calidad * 100)}%)</span>
                        <span className="chip-val">{sub.rubric_scores?.cohesion_calidad || '-'}/5</span>
                      </div>
                    </div>

                    {/* Argumento del alumno */}
                    <div style={{ marginBottom: '0.65rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'hsl(var(--text-secondary))', textTransform: 'uppercase' }}>
                        Postura Argumentativa Dictada:
                      </span>
                      <p style={{ fontSize: '0.88rem', fontStyle: 'italic', color: 'hsl(var(--text-primary))', marginTop: '0.2rem' }}>
                        "{sub.student_argument}"
                      </p>
                    </div>

                    {/* Feedback automático de la IA */}
                    {sub.final_feedback && (
                      <div style={{ background: 'hsl(var(--bg-color-tertiary))', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', marginBottom: '0.85rem' }}>
                        <strong>Dictamen IA:</strong> {sub.final_feedback}
                      </div>
                    )}

                    {/* Falacias detectadas si las hubiera */}
                    {sub.fallacy_analysis?.has_fallacies && sub.fallacy_analysis.fallacies?.length > 0 && (
                      <div style={{ background: 'hsl(var(--danger-color) / 0.1)', border: '1px solid hsl(var(--danger-color) / 0.3)', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', marginBottom: '0.85rem' }}>
                        <span style={{ fontWeight: 700, color: 'hsl(var(--danger-color))' }}>⚠️ Falacias detectadas por IA: </span>
                        <span>{sub.fallacy_analysis.fallacies.map(f => f.fallacy_name).join(', ')}</span>
                      </div>
                    )}

                    {/* RETROALIMENTACIÓN PEDAGÓGICA MANUAL DEL DOCENTE */}
                    <div className="teacher-manual-feedback-box" style={{
                      marginTop: '0.75rem',
                      padding: '0.85rem',
                      background: 'hsl(var(--primary-color) / 0.07)',
                      border: '1px solid hsl(var(--primary-color) / 0.3)',
                      borderRadius: 'var(--radius-md)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'hsl(var(--primary-color))', fontWeight: 700, fontSize: '0.88rem' }}>
                          <MessageSquare size={16} />
                          <span>Retroalimentación Pedagógica del Docente (Manual)</span>
                        </div>
                        {sub.teacher_comment && editingCommentSubId !== sub.id && (
                          <button
                            className="btn-text-link"
                            style={{ fontSize: '0.78rem', gap: '0.25rem' }}
                            onClick={() => startEditingComment(sub)}
                          >
                            <Edit3 size={13} />
                            Editar observación
                          </button>
                        )}
                      </div>

                      {editingCommentSubId === sub.id ? (
                        <div style={{ marginTop: '0.5rem' }}>
                          <textarea
                            className="form-control"
                            rows={3}
                            style={{ width: '100%', padding: '0.6rem', fontSize: '0.86rem', borderRadius: 'var(--radius-sm)', background: 'hsl(var(--bg-card))', color: 'hsl(var(--text-primary))', border: '1px solid hsl(var(--primary-color))' }}
                            placeholder="Escribe una observación pedagógica, indicación o corrección metodológica para el estudiante..."
                            value={teacherCommentText}
                            onChange={(e) => setTeacherCommentText(e.target.value)}
                            autoFocus
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                              onClick={() => { setEditingCommentSubId(null); setTeacherCommentText(''); }}
                              disabled={isSavingComment}
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem', gap: '0.3rem' }}
                              onClick={() => handleSaveTeacherComment(sub.id)}
                              disabled={isSavingComment || !teacherCommentText.trim()}
                            >
                              {isSavingComment ? 'Guardando...' : 'Guardar Observación'}
                              <Send size={13} />
                            </button>
                          </div>
                        </div>
                      ) : sub.teacher_comment ? (
                        <div>
                          <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-primary))', lineHeight: '1.5' }}>
                            {sub.teacher_comment}
                          </p>
                          {sub.teacher_comment_at && (
                            <span style={{ fontSize: '0.74rem', color: 'hsl(var(--text-muted))', display: 'block', marginTop: '0.35rem' }}>
                              Registrado el {formatDate(sub.teacher_comment_at)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.82rem', color: 'hsl(var(--text-muted))' }}>
                            No has agregado una observación manual aún para este caso.
                          </span>
                          <button
                            className="btn-secondary"
                            style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem', gap: '0.3rem' }}
                            onClick={() => startEditingComment(sub)}
                          >
                            <Edit3 size={13} />
                            Agregar nota pedagógica
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedStudentSubmissions(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL / VISTA DE ACTA RESUMEN PARA IMPRESIÓN Y GUARDADO EN PDF */}
      {showPrintModal && reportData && (
        <div className="modal-overlay printable-modal-overlay" onClick={() => setShowPrintModal(false)}>
          <div className="modal-card-lg printable-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '850px' }}>
            <div className="modal-header no-print">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Printer size={20} style={{ color: 'hsl(var(--primary-color))' }} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Acta Resumen Oficial para PDF / Impresión</h3>
              </div>
              <button className="btn-icon-close no-print" onClick={() => setShowPrintModal(false)}><X size={18} /></button>
            </div>

            {/* Documento oficial con formato universitario para imprimir */}
            <div
              id="printable-official-act"
              className="modal-body-scroll printable-document"
              style={{ background: '#fff', color: '#1a202c', padding: '2rem', borderRadius: 'var(--radius-sm)' }}
            >
              {/* Encabezado Universitario */}
              <div style={{ borderBottom: '2px solid #2b6cb0', paddingBottom: '1rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1a365d', textTransform: 'uppercase', margin: 0 }}>
                    Acta de Evaluación Académica
                  </h2>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#2b6cb0', margin: '0.2rem 0' }}>
                    Curso: Lógica y Argumentación Jurídica Oral
                  </h3>
                  <div style={{ fontSize: '0.82rem', color: '#4a5568' }}>
                    Clase: <strong>{reportData.class_title}</strong> | Código: <strong>{reportData.class_code}</strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.8rem', color: '#718096' }}>
                  <div>Fecha de Emisión: <strong>{new Date().toLocaleDateString('es-PE')}</strong></div>
                  <div>Alumnos Inscritos: <strong>{reportData.total_enrolled}</strong></div>
                  <div>Entregas Totales: <strong>{classAverages.totalSubmissions}</strong></div>
                </div>
              </div>

              {/* Resumen de Rúbrica y Ponderaciones */}
              <div style={{ background: '#f7fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: '#2d3748' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.3rem', color: '#1a365d' }}>
                  Ponderación Oficial de Criterios (Promedios Consolidados de la Clase):
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
                  <div style={{ background: '#edf2f7', padding: '0.4rem', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.75rem' }}>Estructura ({Math.round(w.estructura_logica * 100)}%)</div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2b6cb0' }}>{classAverages.estructura} / 5</div>
                  </div>
                  <div style={{ background: '#edf2f7', padding: '0.4rem', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.75rem' }}>Relevancia ({Math.round(w.relevancia_pertinencia * 100)}%)</div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2b6cb0' }}>{classAverages.relevancia} / 5</div>
                  </div>
                  <div style={{ background: '#edf2f7', padding: '0.4rem', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.75rem' }}>Consistencia ({Math.round(w.consistencia_logica * 100)}%)</div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2b6cb0' }}>{classAverages.consistencia} / 5</div>
                  </div>
                  <div style={{ background: '#edf2f7', padding: '0.4rem', borderRadius: '4px' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.75rem' }}>Cohesión ({Math.round(w.cohesion_calidad * 100)}%)</div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2b6cb0' }}>{classAverages.cohesion} / 5</div>
                  </div>
                </div>
              </div>

              {/* Tabla Oficial de Alumnos y Notas */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', marginBottom: '1.5rem' }}>
                <thead>
                  <tr style={{ background: '#2b6cb0', color: '#ffffff' }}>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'left' }}>N°</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'left' }}>ID Alumno</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'left' }}>Apellidos y Nombres</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Casos</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Estructura</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Relevancia</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Consistencia</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Cohesión</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Prom. Ponderado</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>Nivel</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.students.map((st, idx) => {
                    let sumEst = 0, sumRel = 0, sumCon = 0, sumCoh = 0;
                    const count = st.submissions?.length || 0;
                    if (count > 0) {
                      st.submissions.forEach(sub => {
                        const r = sub.rubric_scores || {};
                        sumEst += (r.estructura_logica || 0);
                        sumRel += (r.relevancia_pertinencia || 0);
                        sumCon += (r.consistencia_logica || 0);
                        sumCoh += (r.cohesion_calidad || 0);
                      });
                    }

                    return (
                      <tr key={st.student_id} style={{ background: idx % 2 === 0 ? '#ffffff' : '#f7fafc' }}>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', fontFamily: 'monospace' }}>{st.user_code}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', fontWeight: 600 }}>{st.full_name}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>{st.total_cases_resolved}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>{count > 0 ? (sumEst / count).toFixed(2) : '-'}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>{count > 0 ? (sumRel / count).toFixed(2) : '-'}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>{count > 0 ? (sumCon / count).toFixed(2) : '-'}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center' }}>{count > 0 ? (sumCoh / count).toFixed(2) : '-'}</td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center', fontWeight: 700, color: '#1a365d' }}>
                          {count > 0 ? st.average_score.toFixed(2) : '-'}
                        </td>
                        <td style={{ padding: '0.4rem', border: '1px solid #cbd5e0', textAlign: 'center', fontSize: '0.75rem' }}>
                          {getNivel(st.average_score)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pie de firma institucional */}
              <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'space-between', padding: '0 2rem' }}>
                <div style={{ textAlign: 'center', borderTop: '1px solid #718096', width: '220px', paddingTop: '0.5rem', fontSize: '0.75rem', color: '#4a5568' }}>
                  Firma del Docente Responsable
                </div>
                <div style={{ textAlign: 'center', borderTop: '1px solid #718096', width: '220px', paddingTop: '0.5rem', fontSize: '0.75rem', color: '#4a5568' }}>
                  Sello y Conformidad de Dirección Académica
                </div>
              </div>
            </div>

            <div className="modal-footer no-print">
              <button className="btn-secondary" onClick={() => setShowPrintModal(false)}>
                Cerrar
              </button>
              <button
                className="btn-primary"
                onClick={handlePrintOfficialAct}
                style={{ gap: '0.4rem' }}
              >
                <Printer size={16} />
                Imprimir / Guardar en PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
