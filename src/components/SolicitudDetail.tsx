import React, { useState, useEffect } from 'react';
import { ArrowLeft, Edit, Save, X, FileText, CheckCircle2, AlertTriangle, Play, HelpCircle, Download, Check, Search } from 'lucide-react';
import { Solicitud, RequestState, STATE_LABELS, STATE_BADGE_CLASSES } from '../types';
import { ANALISTAS } from '../data';

interface SolicitudDetailProps {
  solicitud: Solicitud;
  role: 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA';
  onBack: () => void;
  onUpdateSolicitud: (updated: Solicitud) => void;
  onEditSolicitud?: (solicitud: Solicitud) => void;
}

export default function SolicitudDetail({
  solicitud,
  role,
  onBack,
  onUpdateSolicitud,
  onEditSolicitud
}: SolicitudDetailProps) {
  // Common states
  const [isEditing, setIsEditing] = useState(false);
  const [showToast, setShowToast] = useState(false);
  
  // Sidebar actions for Coordinadora (Screenshot 4)
  const [solicitudCorrecta, setSolicitudCorrecta] = useState<'SI' | 'NO' | ''>(solicitud.solicitudCorrecta || '');
  const [solicitudComentario, setSolicitudComentario] = useState(solicitud.solicitudComentario || '');
  const [asignadoA, setAsignadoA] = useState(solicitud.analistaAsignado || '');
  const [correoAsignadoA, setCorreoAsignadoA] = useState('');

  // Sidebar actions for Analista (Screenshot 6)
  const [estadoSelect, setEstadoSelect] = useState<RequestState>(solicitud.estado);
  const [comentarioAnalista, setComentarioAnalista] = useState(solicitud.comentariosAnalista || '');

  // Other dates / Analista inputs (Screenshot 6, right canvas)
  const [fechaAsignacion, setFechaAsignacion] = useState('mi., 17 de dic. de 2025');
  const [fechaRevUsuarios, setFechaRevUsuarios] = useState('ju., 23 de abr. de 2026');
  const [solicitudComentarioCoordinador, setSolicitudComentarioCoordinador] = useState(
    solicitud.solicitudComentario || 'Sin comentarios adicionales del coordinador.'
  );

  // Sync correo when analyst changes
  useEffect(() => {
    if (asignadoA) {
      setCorreoAsignadoA(`${asignadoA.toLowerCase().replace(' ', '.')}@integral.com.sv`);
    } else {
      setCorreoAsignadoA('');
    }
  }, [asignadoA]);

  // Automated transition from ASIGNADO to EN_PROCESO when Analista opens it
  useEffect(() => {
    if (role === 'ANALISTA' && solicitud.estado === 'ASIGNADO') {
      const todayStr = new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      const updated: Solicitud = {
        ...solicitud,
        estado: 'EN_PROCESO',
        fechaModificacion: todayStr,
      };
      onUpdateSolicitud(updated);
      setEstadoSelect('EN_PROCESO');
    }
  }, [role, solicitud.id]);

  // Color helper for state badge
  const getBadgeStyle = (state: RequestState) => {
    return STATE_BADGE_CLASSES[state] || 'bg-gray-100 text-[#43474E] border-[#c4c6d4]';
  };

  const handleToggleEditing = () => {
    setIsEditing(prev => !prev);
  };

  const handleSaveChanges = () => {
    const updated: Solicitud = {
      ...solicitud,
      solicitudCorrecta: role === 'COORDINADORA' ? solicitudCorrecta : solicitud.solicitudCorrecta,
      solicitudComentario: role === 'COORDINADORA' ? solicitudComentario : (role === 'ANALISTA' ? solicitudComentarioCoordinador : solicitud.solicitudComentario),
      analistaAsignado: role === 'COORDINADORA' ? (asignadoA || null) : solicitud.analistaAsignado,
      estado: role === 'ANALISTA' 
        ? estadoSelect 
        : (role === 'COORDINADORA' 
          ? (solicitudCorrecta === 'NO' ? 'DETENIDO' : (asignadoA ? 'ASIGNADO' : 'PENDIENTE')) 
          : solicitud.estado),
      comentariosAnalista: role === 'ANALISTA' ? comentarioAnalista : solicitud.comentariosAnalista,
      fechaModificacion: new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
    };

    onUpdateSolicitud(updated);
    setIsEditing(false);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-4 px-4 flex flex-col lg:flex-row gap-8 animate-fade-in pb-16">
      
      {/* Toast Alert */}
      {showToast && (
        <div className="fixed top-20 right-6 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 z-50 animate-bounce">
          <Check className="w-5 h-5 bg-white text-emerald-600 rounded-full p-0.5" />
          <span className="font-semibold text-sm">Cambios guardados con éxito en Banco Integral</span>
        </div>
      )}

      {/* LEFT COLUMN: Controls Panel (Adapts to Role) */}
      <aside className="w-full lg:w-72 flex-shrink-0 flex flex-col gap-6">
        
        {/* Back Link */}
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[#003A96] hover:text-[#002D75] transition-all font-bold text-base w-fit group"
        >
          <ArrowLeft className="w-5 h-5 text-[#FF6B53] group-hover:-translate-x-1 transition-transform" />
          <span>Regresar</span>
        </button>

        {/* Coordinadora control panel (Screenshot 4) */}
        {role === 'COORDINADORA' && solicitud.estado !== 'PUBLICACION_PENDIENTE' && (
          <div className="bg-white p-5 rounded-2xl border border-[#E1E7EE] shadow-sm flex flex-col gap-5">
            <div className="flex items-center gap-2 border-b border-[#E1E7EE] pb-3">
              <span className="bg-[#003A96] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">1</span>
              <h3 className="font-bold text-xs text-[#003A96] uppercase tracking-wide">Acción de Coordinación</h3>
            </div>

            <button
              onClick={handleToggleEditing}
              className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs transition-colors shadow-sm select-none ${
                isEditing 
                  ? 'bg-amber-500 text-white hover:bg-amber-600' 
                  : 'bg-[#FF6B53] hover:bg-red-500 text-white'
              }`}
            >
              {isEditing ? "Detener Edición" : "Habilitar Edición"}
            </button>

            {/* Editing Form controls */}
            <div className={`${isEditing ? 'opacity-100' : 'opacity-60 pointer-events-none'} transition-all flex flex-col gap-4`}>
              
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#1A1C1E] uppercase tracking-wide">
                  * ¿Solicitud Correcta?
                </label>
                <select
                  value={solicitudCorrecta}
                  onChange={(e) => setSolicitudCorrecta(e.target.value as 'SI' | 'NO' | '')}
                  className="w-full bg-white border border-[#73777F] text-xs font-semibold rounded-lg p-2.5 focus:border-[#003A96]"
                >
                  <option value="">Seleccione...</option>
                  <option value="SI">Sí, todo conforme</option>
                  <option value="NO">No, requiere correcciones</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#1A1C1E] uppercase tracking-wide">
                  Comentarios del Revisor
                </label>
                <textarea
                  rows={3}
                  value={solicitudComentario}
                  onChange={(e) => setSolicitudComentario(e.target.value)}
                  className="w-full border border-[#73777F] text-xs rounded-lg p-2.5 focus:border-[#003A96] resize-none"
                  placeholder="Ingrese observaciones de control de calidad..."
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#1A1C1E] uppercase tracking-wide">
                  * Asignar Analista
                </label>
                <select
                  value={asignadoA}
                  onChange={(e) => setAsignadoA(e.target.value)}
                  className="w-full bg-white border border-[#73777F] text-xs font-semibold rounded-lg p-2.5 focus:border-[#003A96]"
                >
                  <option value="">Sin Asignar</option>
                  {ANALISTAS.map((item, idx) => (
                    <option key={idx} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#43474E] uppercase">
                  Correo del Analista
                </label>
                <input
                  type="email"
                  readOnly
                  placeholder="@integral.com.sv"
                  value={correoAsignadoA}
                  className="w-full bg-gray-100 text-gray-500 border border-gray-300 text-xs rounded-lg p-2.5 outline-none cursor-not-allowed"
                />
              </div>

            </div>

            <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-[#E1E7EE]">
              <div className="flex items-center gap-2">
                <span className="bg-[#003A96] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">2</span>
                <span className="text-[11px] font-bold text-gray-500 uppercase">Salvar estado</span>
              </div>
              <button
                disabled={!isEditing}
                onClick={handleSaveChanges}
                className="w-full bg-[#003A96] text-white hover:bg-[#002D75] disabled:bg-gray-300 disabled:cursor-not-allowed text-xs py-2.5 px-3 rounded-lg font-bold transition-all shadow-sm"
              >
                Guardar Cambios
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="w-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs py-2 px-3 rounded-lg font-medium transition-all"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Coordinadora Visto Bueno y Cierre Formal box for PUBLICACION_PENDIENTE */}
        {role === 'COORDINADORA' && solicitud.estado === 'PUBLICACION_PENDIENTE' && (
          <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl flex flex-col gap-4 shadow-sm">
            <h4 className="font-extrabold text-xs text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Revisión de Publicación
            </h4>
            <p className="text-xs text-emerald-950 font-semibold leading-relaxed">
              El Analista ya preparó la matriz de publicación y enlaces de Drive para este documento técnico.
            </p>
            
            <div className="bg-white border rounded-xl p-3 flex flex-col gap-1.5 text-xs text-gray-700">
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-gray-400">NOMENCLATURA</span>
                <span className="font-bold underline text-gray-800">
                  {solicitud.codigoDocumento || 'MGC'}-{solicitud.versionDocumento || 'V01'}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-gray-400 font-sans">LINK DE DIRECT CONEXIÓN</span>
                <span className="text-[10px] text-blue-600 truncate font-mono block select-all">{solicitud.linkGestionDocumental}</span>
              </div>
            </div>

            <button
              onClick={() => {
                const todayStr = new Date().toLocaleDateString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                });
                const updated: Solicitud = {
                  ...solicitud,
                  estado: 'PUBLICADO',
                  fechaModificacion: todayStr,
                  solicitudComentario: 'Cierre Formal - Publicado Exitosamente por Coordinadora.'
                };
                onUpdateSolicitud(updated);
                setShowToast(true);
                setTimeout(() => setShowToast(false), 3000);
              }}
              className="w-full bg-[#003A96] hover:bg-[#002D75] text-white font-extrabold text-xs py-2.5 px-3 rounded-lg transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              <Check className="w-4.5 h-4.5" />
              Dar Visto Bueno y Publicar
            </button>
          </div>
        )}

        {/* Analista control panel (Screenshot 6) */}
        {role === 'ANALISTA' && (
          <div className="bg-white p-5 rounded-2xl border border-[#E1E7EE] shadow-sm flex flex-col gap-5">
            <div className="flex items-center gap-2 border-b border-[#E1E7EE] pb-3">
              <span className="bg-[#003A96] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">1</span>
              <h3 className="font-bold text-xs text-[#003A96] uppercase tracking-wide">Acción del Analista</h3>
            </div>

            <button
              onClick={handleToggleEditing}
              className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs transition-colors shadow-sm select-none ${
                isEditing 
                  ? 'bg-amber-500 text-white hover:bg-amber-600' 
                  : 'bg-[#FF6B53] hover:bg-red-500 text-white'
              }`}
            >
              {isEditing ? "Detener Edición" : "Habilitar Edición"}
            </button>

            {/* Editing Form controls */}
            <div className={`${isEditing ? 'opacity-100' : 'opacity-60 pointer-events-none'} transition-all flex flex-col gap-4`}>
              
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#1A1C1E] uppercase tracking-wide">
                  * Estado de la Solicitud
                </label>
                <select
                  value={estadoSelect}
                  onChange={(e) => setEstadoSelect(e.target.value as RequestState)}
                  className="w-full bg-white border border-[#73777F] text-xs font-semibold rounded-lg p-2.5 focus:border-[#003A96]"
                >
                  {estadoSelect === 'ASIGNADO' && <option value="ASIGNADO">Asignado</option>}
                  <option value="EN_PROCESO">En proceso</option>
                  <option value="EN_REVISION">En revisión</option>
                  <option value="DETENIDO">Detenido</option>
                  <option value="FINALIZADO">Finalizado</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#1A1C1E] uppercase tracking-wide">
                  Comentario de Soporte Técnico
                </label>
                <textarea
                  rows={4}
                  value={comentarioAnalista}
                  onChange={(e) => setComentarioAnalista(e.target.value)}
                  className="w-full border border-emerald-600 text-xs rounded-lg p-2.5 focus:ring-0 focus:border-emerald-700 resize-none font-medium text-emerald-950"
                  placeholder="Se necesita revisar nuevas definiciones de acuerdo a políticas..."
                />
              </div>

            </div>

            <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-[#E1E7EE]">
              <div className="flex items-center gap-2">
                <span className="bg-[#003A96] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">2</span>
                <span className="text-[11px] font-bold text-gray-500 uppercase">Guardar Cierre</span>
              </div>
              <button
                disabled={!isEditing}
                onClick={handleSaveChanges}
                className="w-full bg-[#FF6B53] text-white hover:bg-red-500 disabled:bg-gray-300 disabled:cursor-not-allowed text-xs py-2.5 px-3 rounded-lg font-bold transition-all shadow-sm"
              >
                Cambiar Estado
              </button>
              <button
                disabled={!isEditing || estadoSelect !== 'FINALIZADO'}
                onClick={handleSaveChanges}
                className="w-full bg-[#003A96] text-white hover:bg-[#002D75] disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-xs py-2 px-3 rounded-lg font-bold transition-all shadow-sm"
              >
                Finalizar Solicitud
              </button>
            </div>
          </div>
        )}

        {/* Left column Solicitante info box (Screenshot 8) */}
        {role === 'SOLICITANTE' && (
          <div className="bg-[#003A96]/5 border border-[#003A96]/20 p-5 rounded-2xl flex flex-col gap-4">
            <h4 className="font-bold text-xs text-[#003A96] uppercase tracking-wide flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Seguimiento Activo
            </h4>
            <p className="text-xs text-[#43474E] leading-relaxed">
              Como <strong>Solicitante</strong> de Banco Integral, puede auditar las respuestas del revisor y los analistas técnicos asignados a su campaña de actualización documental.
            </p>
            {solicitud.estado === 'DETENIDO' ? (
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs flex flex-col gap-2 text-rose-900 bg-rose-50/50">
                <div className="flex items-center gap-1 font-bold text-rose-800 uppercase text-[10px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                  Solicitud Detenida
                </div>
                <p className="text-[11px] leading-snug font-medium">
                  La coordinadora ha indicado que requiere correcciones. Revise las observaciones del revisor a la derecha y realice las modificaciones necesarias.
                </p>
                {onEditSolicitud && (
                  <button
                    onClick={() => onEditSolicitud(solicitud)}
                    aria-label="Editar Solicitud Detenida"
                    className="w-full bg-[#FF6B53] hover:bg-red-500 hover:scale-[1.02] active:scale-95 text-white font-extrabold text-[11px] py-2 px-3 rounded-lg transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Editar Solicitud
                  </button>
                )}
              </div>
            ) : solicitud.analistaAsignado ? (
              <div className="bg-white border rounded-lg p-3 text-xs flex flex-col gap-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Analista Responsable:</span>
                <span className="font-bold text-gray-800">{solicitud.analistaAsignado}</span>
              </div>
            ) : (
              <div className="bg-white border border-amber-300 rounded-lg p-3 text-xs flex flex-col gap-1 text-amber-800 bg-amber-50">
                <span className="text-[10px] uppercase font-bold">Estado:</span>
                <span className="font-semibold">Esperando asignación de Coordinador</span>
              </div>
            )}
          </div>
        )}

      </aside>

      {/* RIGHT COLUMN: Read-only Data Canvas (Adaptable based on metadata schemas) */}
      <section className="flex-grow flex flex-col min-w-0">
        
        {/* Header Title block */}
        <div className="bg-[#003A96] text-white p-5 rounded-t-2xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold uppercase tracking-tight">
              Consulta de Detalles de la Solicitud
            </h2>
            <p className="text-xs text-white/70 mt-0.5">
              Certificación analítica de procesos bajo normas internas vigentes
            </p>
          </div>
          <div className="bg-[#002D75] text-xs font-mono px-3.5 py-1.5 rounded-lg border border-white/20 select-all font-bold">
            Ref: {solicitud.id}
          </div>
        </div>

        {/* Metadata grid canvas */}
        <div className="bg-white rounded-b-2xl border-x border-b border-[#E1E7EE] p-6 lg:p-8 flex flex-col gap-8 shadow-sm">
          
          {/* Status bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E1E7EE] pb-6">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#43474E] uppercase tracking-wider">
                Estado Actual:
              </span>
              <span className={`px-4 py-1.5 border rounded-full text-xs font-bold font-sans uppercase tracking-wide flex items-center gap-1.5 ${getBadgeStyle(solicitud.estado)}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                {STATE_LABELS[solicitud.estado] || solicitud.estado}
              </span>
            </div>
            
            <div className="text-xs text-gray-500 italic">
              Última actualización registrada: <strong className="text-gray-700">{solicitud.fechaModificacion}</strong>
            </div>
          </div>

          {/* Grid fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-[#E1E7EE]">
            
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">ID_Solicitud</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-800 border border-gray-100">
                {solicitud.id}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Fecha de Creación</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm text-gray-800 border border-gray-100">
                {solicitud.fechaCreacion}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Nombre del Solicitante</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-800 border border-gray-100">
                {solicitud.solicitante}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Correo Electrónico Solicitante</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm text-[#003A96] font-mono border border-gray-100">
                {solicitud.correoSolicitante}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Gerencia</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm text-gray-800 border border-gray-100">
                {solicitud.gerencia}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Área / Departamento</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm text-gray-800 border border-gray-100">
                {solicitud.area}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Clasificación de Solicitud</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm text-gray-800 font-medium border border-gray-100">
                {solicitud.clasificacion}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Detalle del Soporte</span>
              <div className="bg-[#f3f3fb] px-4 py-2.5 rounded-xl text-sm text-gray-800 border border-gray-100">
                {solicitud.detalle}
              </div>
            </div>

          </div>

          {/* Section 2: Core Documental Content */}
          <div className="flex flex-col gap-6">
            
            {solicitud.nombreIniciativa && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Nombre de la Iniciativa / Campaña</span>
                <div className="bg-white border border-[#E1E7EE] p-4 rounded-xl text-sm text-gray-800 font-bold">
                  {solicitud.nombreIniciativa}
                </div>
              </div>
            )}

            {solicitud.descripcionIniciativa && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Descripción o Justificación de la Iniciativa</span>
                <div className="bg-[#f3f3fb]/60 border border-[#E1E7EE] p-4 rounded-xl text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                  {solicitud.descripcionIniciativa}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tipo Documento</span>
                <div className="bg-gray-100 px-4 py-3 rounded-xl text-xs font-semibold text-gray-800">
                  {solicitud.tipoDocumento || 'No especificado (Se asignará por analista)'}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Nomenclatura o Categoría de Proceso</span>
                <div className="bg-gray-100 px-4 py-3 rounded-xl text-xs font-medium text-gray-800 font-sans">
                  {solicitud.codigoDocumento ? `${solicitud.codigoDocumento} - Gestión de Calidad` : 'Pendiente de codificación por analista'}
                </div>
              </div>

            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Título de Documento / Objeto de Análisis</span>
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-950 p-4 rounded-xl text-sm font-semibold leading-relaxed">
                {solicitud.nombreDocumento}
              </div>
            </div>

            {solicitud.comentariosAdicionales && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Comentarios del Solicitante o Justificación</span>
                <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl text-xs text-gray-600 leading-relaxed">
                  {solicitud.comentariosAdicionales}
                </div>
              </div>
            )}

            {/* Links and technical indicators (Rich Links - Screenshot 5) */}
            {(solicitud.linkGestionDocumental || solicitud.linkUPS) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                {solicitud.linkGestionDocumental && (
                  <div className="bg-[#E1E7EE]/30 rounded-xl p-4 border-l-4 border-l-[#003A96] flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-[#003A96] uppercase">Link de Gestión Documental</span>
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="text-xs text-[#003A96] hover:underline font-mono truncate"
                    >
                      {solicitud.linkGestionDocumental}
                    </a>
                  </div>
                )}

                {solicitud.linkUPS && (
                  <div className="bg-[#E1E7EE]/30 rounded-xl p-4 border-l-4 border-l-emerald-600 flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase">Link UPS (Workflow Interno)</span>
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="text-xs text-emerald-700 hover:underline font-mono truncate"
                    >
                      {solicitud.linkUPS}
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Analyst checklist status comments */}
            {(solicitud.estado === 'FINALIZADO' || solicitud.comentariosAnalista) && (
              <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-xl flex flex-col gap-2 mt-2">
                <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wide flex items-center gap-1.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-700" />
                  Certificación del Analista de Unidad de Procesos
                </h4>
                <p className="text-xs text-emerald-900 leading-relaxed">
                  {solicitud.comentariosAnalista || "La solicitud ha completado el ciclo de vida documental satisfactoriamente de acuerdo a políticas de Banco Integral."}
                </p>
              </div>
            )}

            {/* Reviewer / Coordinator feedback comment */}
            {solicitud.solicitudComentario && (
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex flex-col gap-1.5">
                <span className="text-[11px] font-bold text-[#003A96] uppercase tracking-wider">
                  Comentarios de Control de Calidad (Coordinador)
                </span>
                <p className="text-xs text-gray-700 leading-relaxed">
                  {solicitud.solicitudComentario}
                </p>
              </div>
            )}

          </div>

          {/* Section 4: Archivos Adjuntos */}
          <div className="border-t border-[#E1E7EE] pt-6 flex flex-col gap-4">
            <h3 className="font-extrabold text-sm text-[#003A96] uppercase tracking-wide">
              Documentación y Archivos Adjuntos
            </h3>
            
            {solicitud.adjuntos && solicitud.adjuntos.length > 0 ? (
              <ul className="flex flex-col gap-2.5">
                {solicitud.adjuntos.map((file, idx) => (
                  <li
                    key={idx}
                    className="flex justify-between items-center p-3 bg-gray-50 border border-gray-200 hover:border-[#003A96]/30 rounded-xl transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-[#FF6B53] group-hover:scale-105 transition-transform" />
                      <span className="text-xs font-bold text-gray-800">{file}</span>
                    </div>
                    <button
                      onClick={() => alert(`Simulando descarga de: ${file}`)}
                      className="text-gray-400 group-hover:text-[#003A96] hover:bg-white p-1 rounded transition-colors"
                      title="Descargar archivo"
                    >
                      <Download className="w-4.5 h-4.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-6 border-2 border-dashed border-[#c4c6d4] rounded-xl flex items-center justify-center bg-gray-50 text-xs text-gray-500 font-medium">
                No hay archivos adjuntos para este requerimiento.
              </div>
            )}
          </div>

          {/* Footer view-only banner */}
          <div className="mt-4 flex justify-between text-[11px] text-gray-400 border-t border-gray-100 pt-4 font-mono select-none">
            <span>Vista autorizada - Banco Integral El Salvador</span>
            <span>ID interno: {solicitud.id}</span>
          </div>

        </div>

      </section>

    </div>
  );
}
