import React, { useState, useMemo } from 'react';
import { Search, Filter, Archive, CheckCircle, BarChart2, PlusCircle, AlertCircle, ChevronLeft, ChevronRight, Calendar, User, FileText } from 'lucide-react';
import { Solicitud, RequestState, STATE_LABELS, STATE_BADGE_CLASSES } from '../types';
import SolicitudForm from './SolicitudForm';
import { CLASIFICACIONES } from '../data';

interface AnalistaDashboardProps {
  solicitudes: Solicitud[];
  onSelectSolicitud: (solicitud: Solicitud) => void;
  onSaveNewDocument: (payload: Partial<Solicitud>) => void;
  defaultSubTab?: 'estado' | 'finalizadas' | 'ingresar';
}

export default function AnalistaDashboard({
  solicitudes,
  onSelectSolicitud,
  onSaveNewDocument,
  defaultSubTab = 'estado'
}: AnalistaDashboardProps) {
  // Subtabs within Analista role
  const [subTab, setSubTab] = useState<'estado' | 'finalizadas' | 'ingresar'>(defaultSubTab);

  // Filter States
  const [clasificacion, setClasificacion] = useState('Todas');
  const [gerenciaInput, setGerenciaInput] = useState('');
  const [areaSelect, setAreaSelect] = useState('Todas');
  const [estadoSelect, setEstadoSelect] = useState('Todos');
  const [analistaSelect, setAnalistaSelect] = useState('Todos');
  const [antiguedad, setAntiguedad] = useState('Cualquiera');

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 5;

  const handleSubTabChange = (tab: 'estado' | 'finalizadas' | 'ingresar') => {
    setSubTab(tab);
    setCurrentPage(1);
    // Reset filters
    setClasificacion('Todas');
    setGerenciaInput('');
    setAreaSelect('Todas');
    setEstadoSelect('Todos');
    setAnalistaSelect('Todos');
    setAntiguedad('Cualquiera');
  };

  // Filter requests based on Tab
  const tabFiltereds = useMemo(() => {
    return solicitudes.filter(item => {
      if (subTab === 'finalizadas') {
        return item.estado === 'FINALIZADO' || item.estado === 'PUBLICADO';
      }
      if (subTab === 'estado') {
        return item.estado !== 'FINALIZADO' && item.estado !== 'PUBLICADO';
      }
      return true;
    });
  }, [solicitudes, subTab]);

  // Apply other advanced filters
  const filteredList = useMemo(() => {
    return tabFiltereds.filter(item => {
      // Clasificación
      if (clasificacion !== 'Todas') {
        if (item.clasificacion !== clasificacion) return false;
      }

      // Gerencia input
      if (gerenciaInput && !item.gerencia.toLowerCase().includes(gerenciaInput.toLowerCase())) {
        return false;
      }

      // Area select
      if (areaSelect !== 'Todas') {
        const shortArea = areaSelect.toUpperCase();
        if (!item.area.toUpperCase().includes(shortArea)) return false;
      }

      // Estado select
      if (estadoSelect !== 'Todos' && subTab !== 'finalizadas') {
        if (item.estado !== estadoSelect) return false;
      }

      // Analista select
      if (analistaSelect !== 'Todos') {
        if (item.analistaAsignado !== analistaSelect) return false;
      }

      return true;
    });
  }, [tabFiltereds, clasificacion, gerenciaInput, areaSelect, estadoSelect, analistaSelect, subTab]);

  // Pagination
  const totalRows = filteredList.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredList.slice(start, start + rowsPerPage);
  }, [filteredList, currentPage]);

  const handlePageChange = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      setCurrentPage(p);
    }
  };

  const getBadgeStyle = (state: RequestState) => {
    return STATE_BADGE_CLASSES[state] || 'bg-gray-100 text-gray-850 border-gray-300';
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 px-4 flex flex-col gap-6 animate-fade-in pb-16">
      
      {/* Tab Navigation header */}
      <div className="flex flex-wrap w-full gap-2 p-1.5 bg-white border border-[#E1E7EE] rounded-xl">
        <button
          onClick={() => handleSubTabChange('estado')}
          className={`flex-1 min-w-[140px] text-center font-bold text-xs py-3 px-4 rounded-lg transition-all ${
            subTab === 'estado' ? 'bg-[#003A96] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <BarChart2 className="w-4 h-4 inline-block mr-1.5 align-text-bottom" />
          Estado de Solicitudes
        </button>
        <button
          onClick={() => handleSubTabChange('finalizadas')}
          className={`flex-1 min-w-[140px] text-center font-bold text-xs py-3 px-4 rounded-lg transition-all ${
            subTab === 'finalizadas' ? 'bg-[#003A96] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Archive className="w-4 h-4 inline-block mr-1.5 align-text-bottom" />
          Solicitudes Finalizadas
        </button>
        <button
          onClick={() => handleSubTabChange('ingresar')}
          className={`flex-1 min-w-[140px] text-center font-bold text-xs py-3 px-4 rounded-lg transition-all ${
            subTab === 'ingresar' ? 'bg-[#003A96] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <PlusCircle className="w-4 h-4 inline-block mr-1.5 align-text-bottom" />
          Ingresar Solicitudes Internas
        </button>
      </div>

      {subTab === 'ingresar' ? (
        <SolicitudForm
          currentRole="ANALISTA"
          isAnalistaInsert={true}
          solicitudes={solicitudes}
          onCancel={() => handleSubTabChange('estado')}
          onSave={(payload) => {
            onSaveNewDocument(payload);
            handleSubTabChange('estado');
          }}
        />
      ) : (
        <>
          {/* Headline info */}
          <div className="flex flex-col gap-1 mt-2">
            <h2 className="text-2xl font-extrabold text-[#003A96] uppercase tracking-tight">
              {subTab === 'finalizadas' ? "Historial de Documentos Publicados" : "Seguimiento General de Gestión Documental"}
            </h2>
            <p className="text-gray-500 text-sm">
              {subTab === 'finalizadas' 
                ? "Listado histórico de documentos publicados, autorizados y cerrados formalmente para Banco Integral." 
                : "Vista general de analistas y gestión de flujos de control interno."}
            </p>
          </div>

          {/* Filter Panel */}
          <div className="bg-white border border-[#E1E7EE] p-5 rounded-xl shadow-sm flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-[#43474E] uppercase select-none">Clasificación</label>
                <select
                  value={clasificacion}
                  onChange={(e) => { setClasificacion(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold p-2.5 outline-none focus:border-[#003A96]"
                >
                  <option value="Todas">Todas</option>
                  {CLASIFICACIONES.map((c, i) => (
                    <option key={i} value={c}>
                      {c.charAt(0) + c.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-[#43474E] uppercase select-none">Gerencia</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar gerencia..."
                    value={gerenciaInput}
                    onChange={(e) => { setGerenciaInput(e.target.value); setCurrentPage(1); }}
                    className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs p-2.5 pr-8 outline-none focus:border-[#003A96]"
                  />
                  <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-[#43474E] uppercase select-none">Área</label>
                <select
                  value={areaSelect}
                  onChange={(e) => { setAreaSelect(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold p-2.5 outline-none focus:border-[#003A96]"
                >
                  <option value="Todas">Todas</option>
                  <option value="Operaciones">Operaciones</option>
                  <option value="Finanzas">Finanzas</option>
                  <option value="Productos">Productos</option>
                  <option value="Riesgos">Riesgos</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setClasificacion('Todas');
                  setGerenciaInput('');
                  setAreaSelect('Todas');
                  setEstadoSelect('Todos');
                  setAnalistaSelect('Todos');
                  setAntiguedad('Cualquiera');
                  setCurrentPage(1);
                }}
                className="bg-gray-100 hover:bg-[#E1E7EE] border border-gray-300 text-gray-700 py-3 rounded-lg font-bold text-xs select-none text-center"
              >
                Limpiar Filtros
              </button>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Detalle</label>
                <select className="w-full bg-gray-150 border border-gray-300 rounded-lg p-2.5 text-xs text-gray-600 outline-none cursor-not-allowed" disabled>
                  <option value="">Todos</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Estado</label>
                <select
                  value={estadoSelect}
                  onChange={(e) => { setEstadoSelect(e.target.value); setCurrentPage(1); }}
                  disabled={subTab === 'finalizadas'}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold p-2.5 outline-none focus:border-[#003A96] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="Todos">Todos</option>
                  {Object.entries(STATE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Analista</label>
                <select
                  value={analistaSelect}
                  onChange={(e) => { setAnalistaSelect(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold p-2.5 outline-none focus:border-[#003A96]"
                >
                  <option value="Todos">Todos</option>
                  <option value="Daniel Murillo">Daniel Murillo</option>
                  <option value="Cindy Guzman">Cindy Guzman</option>
                  <option value="Blanca Trabanino">Blanca Trabanino</option>
                  <option value="Elena Rodríguez">Elena Rodríguez</option>
                  <option value="Carlos Martínez">Carlos Martínez</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Antigüedad</label>
                <select
                  value={antiguedad}
                  onChange={(e) => setAntiguedad(e.target.value)}
                  className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold p-2.5 outline-none focus:border-[#003A96]"
                >
                  <option value="Cualquiera">Cualquiera</option>
                  <option value="Recientes">Recientes</option>
                  <option value="> 30 días">&gt; 30 días</option>
                </select>
              </div>

            </div>
          </div>

          {/* Data Table */}
          <div className="bg-white border border-[#E1E7EE] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[900px]">
                
                {/* Table Header */}
                <thead className="bg-[#003A96] text-white">
                  <tr>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider whitespace-nowrap">ID Ref</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Prioridad</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider min-w-[200px]">Nombre del Documento</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Clasificación-Detalle</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Analista Autor</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider">Origen Solicitante</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-center">Fechas</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-center">Estado</th>
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-right">Acciones</th>
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody className="divide-y divide-[#E1E7EE] text-gray-700 bg-white">
                  {paginatedList.length > 0 ? (
                    paginatedList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#E1E7EE]/30 transition-colors">
                        
                        {/* ID */}
                        <td className="px-5 py-4 text-xs font-extrabold text-[#003A96] whitespace-nowrap">
                          {item.id}
                        </td>

                        {/* Prioridad */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                            item.prioridad === 'ALTA'
                              ? 'bg-rose-100 text-rose-800 border-rose-300 shadow-sm animate-pulse'
                              : item.prioridad === 'BAJA'
                                ? 'bg-slate-100 text-slate-700 border-slate-300'
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}>
                            {item.prioridad || 'MEDIA'}
                          </span>
                        </td>

                        {/* Document Name */}
                        <td className="px-5 py-4 text-xs font-bold text-gray-800 line-clamp-2 max-w-[220px]" title={item.nombreDocumento}>
                          {item.nombreDocumento}
                        </td>

                        {/* Clasificacion-Detalle */}
                        <td className="px-5 py-4 text-[10px]">
                          <span className="inline-block bg-[#E1E7EE] text-gray-800 px-2.5 py-1 rounded font-bold tracking-wide uppercase select-none leading-tight border border-gray-200">
                            {item.clasificacion}
                          </span>
                        </td>

                        {/* Analyst */}
                        <td className="px-5 py-4 text-xs whitespace-nowrap">
                          {item.analistaAsignado || (
                            <span className="italic text-gray-400">Sin asignar</span>
                          )}
                        </td>

                        {/* Origin */}
                        <td className="px-5 py-4 text-[11px] text-gray-600 max-w-[150px] truncate" title={item.gerencia}>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-bold text-gray-800 shrink-0">{item.gerencia.replace('GERENCIA DE ', '')}</span>
                            <span className="text-[10px] text-gray-500">{item.area}</span>
                          </div>
                        </td>

                        {/* Dates */}
                        <td className="px-5 py-4">
                          <div className="flex flex-col gap-1 text-[10px] text-gray-500 whitespace-nowrap justify-center">
                            <div className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block"></span>
                              <span>Auto: {item.fechaCreacion}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block"></span>
                              <span>Mod: {item.fechaModificacion}</span>
                            </div>
                          </div>
                        </td>

                        {/* Status badge */}
                        <td className="px-5 py-4 text-center whitespace-nowrap">
                          <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-bold uppercase select-none border ${getBadgeStyle(item.estado)}`}>
                            {STATE_LABELS[item.estado] || item.estado}
                          </span>
                        </td>

                        {/* Action buttons */}
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => onSelectSolicitud(item)}
                            className="text-xs font-bold text-[#003A96] bg-white hover:bg-[#003A96]/10 px-3 py-1.5 rounded-lg border border-[#003A96]/20 transition-all shadow-sm"
                          >
                            Ver detalles
                          </button>
                        </td>

                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-gray-400">
                        <AlertCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm font-semibold">No se encontraron solicitudes con estos filtros</p>
                      </td>
                    </tr>
                  )}
                </tbody>

              </table>
            </div>

            {/* Pagination Footer */}
            <div className="p-4 bg-[#f3f3fb] border-t border-[#E1E7EE] flex justify-between items-center text-xs text-[#43474E]">
              <div className="flex items-center gap-2">
                <span>Filas por página:</span>
                <select className="bg-transparent border-none text-[#003A96] font-bold py-1 cursor-pointer pr-5">
                  <option>5</option>
                  <option>10</option>
                  <option>20</option>
                </select>
              </div>

              <div className="flex items-center gap-4">
                <span>1-{paginatedList.length} de {totalRows}</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-1 px-2 rounded-md bg-white border border-[#c4c6d4] text-[#003A96] disabled:opacity-40 hover:bg-gray-100 disabled:hover:bg-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-1 px-2 rounded-md bg-white border border-[#c4c6d4] text-[#003A96] disabled:opacity-40 hover:bg-gray-100 disabled:hover:bg-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </>
      )}

    </div>
  );

  // Helper strings 
  function subDocType(isAnalista: boolean, tabName: string) {
    return tabName;
  }
  function subTabHelper(p: any) {
    return p;
  }
  function subTabValue(p: any) {
    return p;
  }
  function subtextByTab(p: any) {
    return subTab === 'finalizadas' 
      ? "Listado histórico de documentos publicados, autorizados y cerrados formalmente para Banco Integral." 
      : "Vista general de analistas y gestión de flujos de control interno.";
  }
}
