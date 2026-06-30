import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  AlertCircle, 
  Calendar, 
  Layers, 
  Save, 
  FileText, 
  CheckSquare, 
  PlusCircle, 
  ArrowLeft, 
  Check, 
  Folder, 
  RotateCcw, 
  Info 
} from 'lucide-react';
import { Solicitud, STATE_LABELS, STATE_BADGE_CLASSES, RequestState } from '../types';
import { CLASIFICACIONES, GERENCIAS, AREAS, TIPOS_DOCUMENTO, ANALISTAS } from '../data';

interface CoordinadoraDashboardProps {
  solicitudes: Solicitud[];
  onSelectSolicitud: (solicitud: Solicitud) => void;
  defaultSubTab?: 'asignar' | 'revisar';
  onUpdateSolicitud?: (updated: Solicitud) => void;
}

export default function CoordinadoraDashboard({
  solicitudes,
  onSelectSolicitud,
  defaultSubTab = 'asignar',
  onUpdateSolicitud
}: CoordinadoraDashboardProps) {
  // Subtabs within the Coordinator role
  const [subTab, setSubTab] = useState<'asignar' | 'revisar'>(defaultSubTab);

  // Filter states
  const [gerencia, setGerencia] = useState('');
  const [area, setArea] = useState('');
  const [clasificacion, setClasificacion] = useState('');
  const [detalle, setDetalle] = useState('');
  const [tipoDoc, setTipoDoc] = useState('');
  const [analista, setAnalista] = useState('');
  const [antiguedad, setAntiguedad] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 5;

  // Selected item specifically for the 'revisar' split details view
  const [selectedReviewSolicitud, setSelectedReviewSolicitud] = useState<Solicitud | null>(null);

  // Validation states for split panel
  const [solicitudCorrecta, setSolicitudCorrecta] = useState<'SI' | 'NO' | ''>('');
  const [solicitudComentario, setSolicitudComentario] = useState('');

  // Tab switching modifies default listing
  const filteredTabSolicitudes = useMemo(() => {
    return solicitudes.filter(item => {
      if (subTab === 'asignar') {
        // Coordinator sees PENDIENTE items first
        return item.estado === 'PENDIENTE';
      } else {
        // Coordinator reviews solicitudes that the analyst has put in state 'PUBLICACION_PENDIENTE'
        // Let's also keep others like DETENIDO and PUBLICADO for full transparency
        return item.estado === 'PUBLICACION_PENDIENTE' || item.estado === 'DETENIDO' || item.estado === 'PUBLICADO';
      }
    });
  }, [solicitudes, subTab]);

  // Apply custom filters
  const filteredAndSearched = useMemo(() => {
    let result = filteredTabSolicitudes.filter(item => {
      // Gerencia
      if (gerencia && item.gerencia !== gerencia && !item.gerencia.toLowerCase().includes(gerencia.toLowerCase())) return false;
      // Area
      if (area && item.area !== area && !item.area.toLowerCase().includes(area.toLowerCase())) return false;
      // Clasificación
      if (clasificacion && item.clasificacion !== clasificacion && !item.clasificacion.toLowerCase().includes(clasificacion.toLowerCase())) return false;
      // Detalle
      if (detalle && !item.detalle.toLowerCase().includes(detalle.toLowerCase())) return false;
      // Tipo Doc
      if (tipoDoc && !item.tipoDocumento.toLowerCase().includes(tipoDoc.toLowerCase())) return false;
      // Analista
      if (analista && !item.analistaAsignado?.toLowerCase().includes(analista.toLowerCase())) return false;
      
      return true;
    });

    // Antigüedad sorting
    if (antiguedad) {
      if (antiguedad === 'Más recientes') {
        result = [...result].sort((a, b) => b.id.localeCompare(a.id));
      } else if (antiguedad === 'Más antiguos') {
        result = [...result].sort((a, b) => a.id.localeCompare(b.id));
      }
    }
    return result;
  }, [filteredTabSolicitudes, gerencia, area, clasificacion, detalle, tipoDoc, analista, antiguedad]);

  // Paginated List
  const totalRows = filteredAndSearched.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredAndSearched.slice(start, start + rowsPerPage);
  }, [filteredAndSearched, currentPage]);

  // Auto-select the first reviewable item if none is selected inside revisar
  useEffect(() => {
    if (subTab === 'revisar' && filteredAndSearched.length > 0) {
      if (!selectedReviewSolicitud || !filteredAndSearched.some(item => item.id === selectedReviewSolicitud.id)) {
        setSelectedReviewSolicitud(filteredAndSearched[0]);
      }
    } else if (subTab === 'asignar') {
      setSelectedReviewSolicitud(null);
    }
  }, [subTab, filteredAndSearched]);

  // Fetch feedback and comments when request changes
  useEffect(() => {
    if (selectedReviewSolicitud) {
      setSolicitudCorrecta(selectedReviewSolicitud.solicitudCorrecta as 'SI' | 'NO' | '' || '');
      setSolicitudComentario(selectedReviewSolicitud.solicitudComentario || '');
    }
  }, [selectedReviewSolicitud]);

  const handlePageChange = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      setCurrentPage(p);
    }
  };

  const getSubTabTitle = () => {
    return subTab === 'asignar' ? "Solicitudes Pendientes de Asignación" : "SOLICITUDES DE DOCUMENTOS PUBLICADOS";
  };

  // Switch Subtabs Handler
  function setTabSubtab(tabName: 'asignar' | 'revisar') {
    setSubTab(tabName);
    setCurrentPage(1);
    // Reset filters inside tab
    setGerencia('');
    setArea('');
    setClasificacion('');
    setDetalle('');
    setTipoDoc('');
    setAnalista('');
    setAntiguedad('');
  }

  // Handle validator form submission
  const handleSaveValidation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReviewSolicitud) return;

    if (!solicitudCorrecta) {
      alert('Por favor, determine si la solicitud de publicación es correcta o no.');
      return;
    }

    // Determine target state
    const targetState: RequestState = solicitudCorrecta === 'SI' ? 'PUBLICADO' : 'DETENIDO';

    const updated: Solicitud = {
      ...selectedReviewSolicitud,
      solicitudCorrecta: solicitudCorrecta,
      solicitudComentario: solicitudComentario,
      estado: targetState,
      fechaModificacion: new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    };

    if (onUpdateSolicitud) {
      onUpdateSolicitud(updated);
      setSelectedReviewSolicitud(updated);
      alert(`La solicitud ha sido registrada con éxito con el estado: ${targetState === 'PUBLICADO' ? 'PUBLICADO' : 'DETENIDO'}`);
    }
  };

  const handleClearValidation = () => {
    setSolicitudCorrecta('');
    setSolicitudComentario('');
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-6 px-4 flex flex-col gap-6 animate-fade-in pb-16">
      
      {/* Back to selector option inside portal header block */}
      <button
        onClick={() => window.location.reload()}
        className="text-xs font-bold text-gray-500 hover:text-[#003A96] transition-colors flex items-center gap-1.5 self-start cursor-pointer group"
      >
        <ChevronLeft className="w-4.5 h-4.5 text-gray-400 group-hover:text-[#003A96] transition-colors" />
        Regresar a Inicio
      </button>

      {/* Sub-header Navigation Roles Subtabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#E1E7EE] p-1.5 rounded-xl">
        <div className="flex flex-wrap w-full gap-2">
          <button
            onClick={() => { setTabSubtab('asignar'); }}
            className={`flex-1 min-w-[140px] text-center font-bold text-xs py-3 px-4 rounded-lg transition-all cursor-pointer ${
              subTab === 'asignar'
                ? 'bg-[#003A96] text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Solicitudes a Asignar
          </button>
          <button
            onClick={() => { setTabSubtab('revisar'); }}
            className={`flex-1 min-w-[140px] text-center font-bold text-xs py-3 px-4 rounded-lg transition-all cursor-pointer ${
              subTab === 'revisar'
                ? 'bg-[#003A96] text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Solicitudes de Documentos Publicados
          </button>
        </div>
      </div>

      {/* Main Title Section */}
      <div className="flex flex-col gap-1 mt-1">
        <h2 className="text-xl font-extrabold text-[#003A96] uppercase tracking-tight flex items-center gap-2">
          <Layers className="w-5.5 h-5.5 text-[#FF6B53]" />
          {getSubTabTitle()}
        </h2>
        <p className="text-xs text-gray-500">
          Supervise lógicamente el flujo de trabajo de Banco Integral, verifique idoneidad y determine asignaciones.
        </p>
      </div>

      {/* FILTERS FOR TAB: ASIGNAR (Original basic design) */}
      {subTab === 'asignar' && (
        <div className="bg-white border border-[#E1E7EE] p-5 rounded-2xl flex flex-wrap gap-4 items-end shadow-sm">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase ml-1">Gerencia</label>
            <select
              value={gerencia}
              onChange={(e) => { setGerencia(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-medium px-3 py-2.5 focus:border-[#003A96] focus:ring-1 outline-none"
            >
              <option value="">Todas las Gerencias</option>
              {GERENCIAS.map((g, i) => (
                <option key={i} value={g}>{g.replace('GERENCIA DE ', '')}</option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase ml-1">Área / Depto</label>
            <select
              value={area}
              onChange={(e) => { setArea(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-medium px-3 py-2.5 focus:border-[#003A96] focus:ring-1 outline-none"
            >
              <option value="">Todas las Áreas</option>
              {AREAS.map((a, i) => (
                <option key={i} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase ml-1">Clasificación</label>
            <select
              value={clasificacion}
              onChange={(e) => { setClasificacion(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-medium px-3 py-2.5 focus:border-[#003A96] focus:ring-1 outline-none"
            >
              <option value="">Todas las Clasificaciones</option>
              {CLASIFICACIONES.map((c, i) => (
                <option key={i} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setGerencia('');
              setArea('');
              setClasificacion('');
              setAntiguedad('');
              setCurrentPage(1);
            }}
            className="bg-gray-100 hover:bg-[#E1E7EE] border border-gray-300 text-[#43474E] px-4 py-2.5 rounded-lg text-xs font-bold transition-all h-[42px] cursor-pointer"
          >
            Limpiar
          </button>
        </div>
      )}

      {/* FILTERS FOR TAB: REVISAR / "SOLICITUDES DE DOCUMENTOS PUBLICADOS" (Replicating exact 2-row layout of Historial view) */}
      {subTab === 'revisar' && (
        <div className="bg-white border border-[#E1E7EE] p-5 rounded-2xl flex flex-col gap-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Clasificación</label>
              <select
                value={clasificacion}
                onChange={(e) => { setClasificacion(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold text-gray-700"
              >
                <option value="">Todas</option>
                {CLASIFICACIONES.map((c, i) => (
                  <option key={i} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Gerencia</label>
              <select
                value={gerencia}
                onChange={(e) => { setGerencia(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold text-gray-700"
              >
                <option value="">Todas</option>
                {GERENCIAS.map((g, i) => (
                  <option key={i} value={g}>{g.replace('GERENCIA DE ', '')}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Área</label>
              <select
                value={area}
                onChange={(e) => { setArea(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold text-gray-700"
              >
                <option value="">Todas</option>
                {AREAS.map((a, i) => (
                  <option key={i} value={a}>{a}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setClasificacion('');
                setGerencia('');
                setArea('');
                setDetalle('');
                setTipoDoc('');
                setAnalista('');
                setAntiguedad('');
                setCurrentPage(1);
              }}
              className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 font-bold py-2.5 px-3 rounded-lg text-xs h-[42px] transition-all cursor-pointer"
            >
              Limpiar Filtros
            </button>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Detalle</label>
              <input
                type="text"
                placeholder="Buscar detalle..."
                value={detalle}
                onChange={(e) => { setDetalle(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Tipo Doc</label>
              <select
                value={tipoDoc}
                onChange={(e) => { setTipoDoc(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold text-gray-700"
              >
                <option value="">Todos</option>
                {TIPOS_DOCUMENTO.map((t, i) => (
                  <option key={i} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Analista</label>
              <select
                value={analista}
                onChange={(e) => { setAnalista(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold text-gray-700"
              >
                <option value="">Todos</option>
                {ANALISTAS.map((an, i) => (
                  <option key={i} value={an}>{an}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase">Antigüedad</label>
              <select
                value={antiguedad}
                onChange={(e) => { setAntiguedad(e.target.value); setCurrentPage(1); }}
                className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold text-gray-700"
              >
                <option value="">Cualquiera</option>
                <option value="Más recientes">Más recientes</option>
                <option value="Más antiguos">Más antiguos</option>
              </select>
            </div>

          </div>
        </div>
      )}

      {/* DATA TABLE AREA */}
      <div className="bg-white border border-[#E1E7EE] rounded-2xl overflow-hidden shadow-sm flex flex-col">
        
        <div className="overflow-x-auto w-full">
          {subTab === 'asignar' ? (
            /* ASIGNAR TAB TABLE (original table format) */
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="bg-[#003A96] text-white">
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">ID Ref</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Prioridad</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Solicitante</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Gerencia Solicitante</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Área</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Clasificación</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Detalles Adicionales</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider whitespace-nowrap text-center">F. Creación</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider w-[120px]"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E7EE] text-gray-700 bg-white">
                {paginatedList.length > 0 ? (
                  paginatedList.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[#f3f3fb]/60 transition-colors">
                      <td className="px-5 py-4 text-xs font-bold text-gray-500 whitespace-nowrap select-all font-mono">
                        {item.id}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                          item.prioridad === 'ALTA'
                            ? 'bg-rose-100 text-rose-800 border-rose-300 shadow-sm'
                            : item.prioridad === 'BAJA'
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}>
                          {item.prioridad || 'MEDIA'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-bold text-gray-900 whitespace-nowrap">
                        {item.solicitante}
                      </td>
                      <td className="px-5 py-4 text-xs font-medium">
                        {item.gerencia.replace('GERENCIA DE ', '')}
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {item.area}
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-xs font-bold text-gray-800 uppercase block">
                          {item.clasificacion}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs max-w-[150px] truncate">
                        {item.nombreDocumento}
                      </td>
                      <td className="px-5 py-4 text-xs text-center text-gray-500 whitespace-nowrap">
                        {item.fechaCreacion}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => onSelectSolicitud(item)}
                          className="bg-[#003A96] hover:bg-[#002D75] text-white text-[11px] font-bold py-2 px-3 rounded-lg transition-colors inline-flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          Evaluar y Asignar
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
                        <AlertCircle className="w-8 h-8 text-gray-300" />
                        <p className="text-sm font-semibold">No hay solicitudes pendientes en este momento</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            /* REVISAR TAB TABLE (Layout & design requested by user from the image) */
            <table className="w-full text-left border-collapse min-w-[950px]">
              <thead>
                <tr className="bg-[#003A96] text-white text-xs">
                  <th className="px-5 py-4 font-bold uppercase tracking-wider w-[120px]">ID</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider">Nombre del documento</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider">Tipo Doc</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider">Clasificación / Detalle</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider">Origen</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider">Analista</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider">Fechas</th>
                  <th className="px-5 py-4 font-bold uppercase tracking-wider text-center">Estado</th>
                  <th className="px-5 py-4 text-right pr-6 w-[140px]">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E7EE] text-gray-700 bg-white">
                {paginatedList.length > 0 ? (
                  paginatedList.map((item, idx) => {
                    const isSelected = selectedReviewSolicitud?.id === item.id;
                    return (
                      <tr 
                        key={idx} 
                        className={`transition-colors cursor-pointer ${
                          isSelected 
                            ? 'bg-[#003A96]/5 border-l-4 border-l-[#003A96]' 
                            : 'hover:bg-[#f3f3fb]/60'
                        }`}
                        onClick={() => setSelectedReviewSolicitud(item)}
                      >
                        {/* ID */}
                        <td className="px-5 py-4 text-xs font-bold text-gray-800 font-mono select-all">
                          {item.id}
                        </td>

                        {/* Nombre del Documento */}
                        <td className="px-5 py-4 text-xs font-medium text-gray-900 max-w-[200px] truncate" title={item.nombreDocumento}>
                          {item.nombreDocumento}
                        </td>

                        {/* Tipo Doc */}
                        <td className="px-5 py-4 text-xs font-bold text-gray-900">
                          {item.tipoDocumento?.replace(/^\d+-/, '') || 'MANUAL'}
                        </td>

                        {/* Clasificación / Detalle */}
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-extrabold text-gray-900 uppercase">
                              {item.clasificacion}
                            </span>
                            <span className="text-[10px] text-gray-400 font-bold">
                              {item.detalle}
                            </span>
                          </div>
                        </td>

                        {/* Origen (Gerencia) */}
                        <td className="px-5 py-4 text-xs font-medium text-gray-650">
                          {item.gerencia.replace('GERENCIA DE ', '')}
                        </td>

                        {/* Analista */}
                        <td className="px-5 py-4 text-xs font-bold text-gray-800">
                          {item.analistaAsignado || (
                            <span className="text-amber-600 font-semibold italic">No asignado</span>
                          )}
                        </td>

                        {/* Fechas */}
                        <td className="px-5 py-4 text-[10px] text-gray-500 font-semibold leading-normal">
                          <div className="flex flex-col">
                            <span className="flex items-center gap-1 font-mono">
                              <span className="text-emerald-500 font-extrabold">⊕</span> {item.fechaCreacion.split(' ')[0]}
                            </span>
                            <span className="flex items-center gap-1 font-mono">
                              <span className="text-blue-500 font-bold">🖊</span> {item.fechaModificacion}
                            </span>
                          </div>
                        </td>

                        {/* Estado */}
                        <td className="px-5 py-4 text-center whitespace-nowrap">
                          <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-bold uppercase border ${STATE_BADGE_CLASSES[item.estado] || 'bg-gray-100 border-[#c4c6d4]'}`}>
                            {STATE_LABELS[item.estado] || item.estado}
                          </span>
                        </td>

                        {/* Action - Ver Detalles */}
                        <td className="px-5 py-4 text-right pr-6" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedReviewSolicitud(item)}
                            className="border border-[#003A96] text-[#003A96] hover:bg-[#003A96]/5 text-[11px] font-bold py-1.5 px-3 rounded-lg transition-colors inline-flex items-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Folder className="w-3.5 h-3.5" />
                            Ver Detalles
                          </button>
                        </td>

                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={9} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
                        <AlertCircle className="w-8 h-8 text-gray-300" />
                        <p className="text-sm font-semibold">No se encontraron solicitudes que coincidan con sus filtros</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* PAGINATION PANEL */}
        <div className="bg-[#f3f3fb] py-3.5 px-5 border-t border-[#E1E7EE] flex justify-between items-center text-xs text-[#43474E]">
          <span>
            Mostrando registros de <strong className="text-gray-900">{(currentPage - 1) * rowsPerPage + 1}</strong> a{' '}
            <strong className="text-gray-900">{Math.min(currentPage * rowsPerPage, totalRows)}</strong> de{' '}
            <strong className="text-gray-900">{totalRows}</strong> solicitudes filtradas
          </span>

          <div className="flex gap-1.5">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1 px-2 rounded border border-[#c4c6d4] bg-white text-gray-600 disabled:opacity-40 hover:bg-gray-100 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs font-bold px-1.5">
              <span>{currentPage}</span> / <span>{totalPages}</span>
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1 px-2 rounded border border-[#c4c6d4] bg-white text-gray-600 disabled:opacity-40 hover:bg-gray-100 transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* TWO COLUMN DETAILS & VALIDATION PANEL (Screenshot 3 Split Layout) */}
      {subTab === 'revisar' && selectedReviewSolicitud && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
          
          {/* COLUMN 1: Validación de la Solicitud (Left card, 1/3) */}
          <div className="bg-white border border-[#E1E7EE] rounded-2xl overflow-hidden shadow-sm flex flex-col">
            <div className="bg-[#003A96] text-white px-5 py-4 flex items-center gap-2.5">
              <CheckSquare className="w-5 h-5 text-white animate-pulse" />
              <h3 className="font-extrabold text-xs uppercase tracking-wider">Validación de la Solicitud</h3>
            </div>
            
            <form onSubmit={handleSaveValidation} className="p-5 flex flex-col flex-grow gap-5">
              
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1 uppercase">
                  <span className="text-red-500">*</span> ¿Solicitud Correcta?
                </label>
                <select
                  value={solicitudCorrecta}
                  onChange={(e) => setSolicitudCorrecta(e.target.value as 'SI' | 'NO' | '')}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold px-3 py-3 outline-none focus:border-[#003A96] focus:ring-1"
                >
                  <option value="">Seleccione una opción</option>
                  <option value="SI">Sí</option>
                  <option value="NO">No, requiere correcciones</option>
                </select>
                <span className="text-[10px] text-gray-400 font-semibold italic">
                  Al marcar "No", la solicitud pasará a estado "Detenido" y se le notificará al solicitante.
                </span>
              </div>

              <div className="flex flex-col gap-1.5 flex-grow">
                <label className="text-xs font-bold text-gray-700 uppercase">
                  Comentarios Revisor
                </label>
                <textarea
                  placeholder="Ingrese observaciones, motivos de rechazo o notas de aprobación que podrá visualizar el solicitante..."
                  value={solicitudComentario}
                  onChange={(e) => setSolicitudComentario(e.target.value)}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs p-3.5 outline-none focus:border-[#003A96] focus:ring-1 h-44 resize-none leading-relaxed font-semibold text-gray-700"
                />
              </div>

              <div className="flex flex-col gap-2 pt-4 border-t border-gray-100 mt-2">
                <button
                  type="submit"
                  className="w-full bg-[#003A96] hover:bg-[#002D75] text-white rounded-xl py-3.5 px-4 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Guardar Solicitud
                </button>

                <button
                  type="button"
                  onClick={handleClearValidation}
                  className="w-full bg-white hover:bg-gray-50 border border-[#c4c6d4] text-[#003A96] rounded-xl py-3.5 px-4 text-xs font-bold transition-all cursor-pointer"
                >
                  Limpiar Campos
                </button>
              </div>

            </form>
          </div>

          {/* COLUMN 2: Detalles de la Solicitud (Right card, 2/3) */}
          <div className="bg-white border border-[#E1E7EE] rounded-2xl overflow-hidden shadow-sm flex flex-col lg:col-span-2">
            <div className="bg-white border-b border-[#E1E7EE] px-5 py-4 flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#003A96]" />
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#003A96]">Detalles de la Solicitud</h3>
            </div>

            <div className="p-6 flex flex-col gap-5">
              
              {/* Bento Grid layout */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* ID Solicitud */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">ID Solicitud</span>
                  <span className="text-xs font-extrabold text-[#1E293B] font-mono select-all">{selectedReviewSolicitud.id}</span>
                </div>

                {/* Prioridad */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Prioridad</span>
                  <div>
                    <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                      selectedReviewSolicitud.prioridad === 'ALTA'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : selectedReviewSolicitud.prioridad === 'BAJA'
                          ? 'bg-slate-100 text-slate-755 border-slate-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}>
                      {selectedReviewSolicitud.prioridad || 'MEDIA'}
                    </span>
                  </div>
                </div>

                {/* Fecha Solicitud */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Fecha Solicitud</span>
                  <span className="text-xs font-bold text-[#1E293B]">{selectedReviewSolicitud.fechaCreacion}</span>
                </div>

                {/* Estado de Solicitud */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider font-sans">Estado de Solicitud</span>
                  <div>
                    <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-extrabold uppercase border ${STATE_BADGE_CLASSES[selectedReviewSolicitud.estado] || 'bg-gray-100 text-[#43474E]'}`}>
                      {STATE_LABELS[selectedReviewSolicitud.estado] || selectedReviewSolicitud.estado}
                    </span>
                  </div>
                </div>

                {/* Nombre Solicitante */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Nombre Solicitante</span>
                  <span className="text-xs font-extrabold text-[#1E293B]">{selectedReviewSolicitud.solicitante}</span>
                </div>

                {/* Correo Solicitante */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm md:col-span-2">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Correo Solicitante</span>
                  <span className="text-xs font-bold text-gray-700 font-mono select-all">
                    {selectedReviewSolicitud.correoSolicitante || `${selectedReviewSolicitud.solicitante.toLowerCase().split(' ').join('.')}@integral.com.sv`}
                  </span>
                </div>

                {/* Gerencia */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Gerencia</span>
                  <span className="text-xs font-bold text-[#1E293B]">{selectedReviewSolicitud.gerencia.replace('GERENCIA DE ', '')}</span>
                </div>

                {/* Área */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Área</span>
                  <span className="text-xs font-bold text-[#1E293B]">{selectedReviewSolicitud.area}</span>
                </div>

                {/* Clasificación / Detalle */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Clasificación / Detalle</span>
                  <span className="text-xs font-bold text-[#1E293B] flex-wrap leading-tight block">
                    {selectedReviewSolicitud.clasificacion} / {selectedReviewSolicitud.detalle}
                  </span>
                </div>

                {/* Nombre de la Iniciativa */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm md:col-span-3">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Nombre de la Iniciativa</span>
                  <span className="text-xs font-bold text-gray-805 leading-relaxed">
                    {selectedReviewSolicitud.nombreIniciativa || selectedReviewSolicitud.descripcionIniciativa || 'Actualización Anual Marco Regulatorio'}
                  </span>
                </div>

                {/* Tipo Documento */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Tipo Documento</span>
                  <span className="text-xs font-bold text-[#1E293B]">{selectedReviewSolicitud.tipoDocumento}</span>
                </div>

                {/* Nombre del Documento */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col gap-1 shadow-sm md:col-span-2">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Nombre del Documento</span>
                  <span className="text-xs font-extrabold text-[#003A96]">{selectedReviewSolicitud.nombreDocumento}</span>
                </div>

                {/* Comentarios Adicionales */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-1 shadow-sm md:col-span-3">
                  <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Comentarios Adicionales (Solicitante)</span>
                  <p className="text-xs text-gray-600 leading-relaxed font-medium">
                    {selectedReviewSolicitud.comentariosAdicionales || 'Sin observaciones o especificaciones adicionales adjuntadas.'}
                  </p>
                </div>

              </div>

              {/* Bottom active links */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                
                {/* Link Gestión Documental */}
                <div className="bg-[#003A96]/5 border-l-4 border-[#003A96] rounded-r-xl p-4 flex flex-col gap-1 text-xs">
                  <span className="font-extrabold text-[#003A96] flex items-center gap-1.5 uppercase text-[9px] tracking-wider">
                    <FileText className="w-3.5 h-3.5 text-[#003A96]" />
                    Link de Gestión Documental
                  </span>
                  <a
                    href={selectedReviewSolicitud.linkGestionDocumental || `https://docshare.bancointegral.internal/req/${selectedReviewSolicitud.id.split('-').join('')}/docs`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#003A96] hover:underline font-bold text-xs break-all select-all flex items-center gap-1 mt-1"
                  >
                    {selectedReviewSolicitud.linkGestionDocumental || `https://docshare.bancointegral.internal/req/${selectedReviewSolicitud.id.split('-').join('')}/docs`}
                  </a>
                </div>

                {/* Link UPS */}
                <div className="bg-rose-50 border-l-4 border-rose-600 rounded-r-xl p-4 flex flex-col gap-1 text-xs">
                  <span className="font-extrabold text-rose-800 flex items-center gap-1.5 uppercase text-[9px] tracking-wider">
                    <PlusCircle className="w-3.5 h-3.5 text-rose-600" />
                    Link UPS (Unidad de Procesos)
                  </span>
                  <a
                    href={selectedReviewSolicitud.linkUPS || `https://ups-portal.internal/workflow/view/${selectedReviewSolicitud.id.split('-').join('')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-rose-800 hover:underline font-bold text-xs break-all select-all flex items-center gap-1 mt-1"
                  >
                    {selectedReviewSolicitud.linkUPS || `https://ups-portal.internal/workflow/view/${selectedReviewSolicitud.id.split('-').join('')}`}
                  </a>
                </div>

              </div>

            </div>
          </div>

        </div>
      )}

    </div>
  );
}
