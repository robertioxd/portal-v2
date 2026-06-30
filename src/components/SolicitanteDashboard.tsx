import React, { useState, useMemo } from 'react';
import { PlusCircle, Search, Filter, Eye, ChevronLeft, ChevronRight, AlertCircle, FileText, CheckCircle2, UserCheck, Bookmark } from 'lucide-react';
import { Solicitud, RequestState, STATE_LABELS, STATE_BADGE_CLASSES } from '../types';

interface SolicitanteDashboardProps {
  solicitudes: Solicitud[];
  onSelectSolicitud: (solicitud: Solicitud) => void;
  onNewSolicitud: () => void;
}

export default function SolicitanteDashboard({
  solicitudes,
  onSelectSolicitud,
  onNewSolicitud
}: SolicitanteDashboardProps) {
  // States of filters
  const [filterEstado, setFilterEstado] = useState<string>('Todos los estados');
  const [filterAnalista, setFilterAnalista] = useState<string>('Todos los analistas');
  const [searchId, setSearchId] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const rowsPerPage = 5;

  // Filter logic
  const filteredSolicitudes = useMemo(() => {
    return solicitudes.filter(item => {
      // Filter by Estado
      if (filterEstado !== 'Todos los estados') {
        if (item.estado !== filterEstado) return false;
      }

      // Filter by Analista
      if (filterAnalista !== 'Todos los analistas') {
        if (filterAnalista === 'Sin asignar' && item.analistaAsignado !== null) return false;
        if (filterAnalista !== 'Sin asignar' && item.analistaAsignado !== filterAnalista) return false;
      }

      // Filter by ID
      if (searchId) {
        if (!item.id.toLowerCase().includes(searchId.toLowerCase())) return false;
      }

      return true;
    });
  }, [solicitudes, filterEstado, filterAnalista, searchId]);

  // Pagination logic
  const totalRows = filteredSolicitudes.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const paginatedSolicitudes = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredSolicitudes.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredSolicitudes, currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getBadgeStyle = (state: RequestState) => {
    return STATE_BADGE_CLASSES[state] || 'bg-gray-105 text-gray-800 border-gray-300';
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 px-4 flex flex-col gap-6 animate-fade-in pb-16">
      
      {/* Dashboard Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#003A96] tracking-tight">
            Mis Solicitudes (Seguimiento)
          </h2>
          <p className="text-[#43474E] text-sm mt-1 sm:text-base">
            Monitorea, audita y gestiona tus requerimientos de procesos e iniciativas en tiempo real.
          </p>
        </div>
        
        <button
          onClick={onNewSolicitud}
          className="bg-[#003A96] text-white hover:bg-[#002D75] px-5 py-3 rounded-xl flex items-center gap-2 font-bold text-sm transition-all active:scale-95 shadow-md"
        >
          <PlusCircle className="w-4.5 h-4.5" />
          Ingresar Nueva Solicitud
        </button>
      </div>

      {/* Filter Bar Container */}
      <div className="bg-white border border-[#E1E7EE] p-5 rounded-2xl flex flex-wrap gap-4 items-end shadow-sm">
        
        {/* Filter: Estado */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase ml-1">
            Estado de Solicitud
          </label>
          <select
            value={filterEstado}
            onChange={(e) => { setFilterEstado(e.target.value); setCurrentPage(1); }}
            className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold px-3 py-2.5 focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] transition-all outline-none"
          >
            <option value="Todos los estados">Todos los estados</option>
            {Object.entries(STATE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        {/* Filter: Analista */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase ml-1">
            Analista Tecnólogo
          </label>
          <select
            value={filterAnalista}
            onChange={(e) => { setFilterAnalista(e.target.value); setCurrentPage(1); }}
            className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs font-semibold px-3 py-2.5 focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] transition-all outline-none"
          >
            <option>Todos los analistas</option>
            <option>Carlos Martínez</option>
            <option>Elena Rodríguez</option>
            <option>Daniel Murillo</option>
            <option>Cindy Guzman</option>
            <option>Blanca Trabanino</option>
            <option>Sin asignar</option>
          </select>
        </div>

        {/* Filter: ID search */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase ml-1">
            Buscador por Código ID
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Ej: 2606"
              value={searchId}
              onChange={(e) => { setSearchId(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[#f3f3fb] border border-[#c4c6d4] rounded-lg text-xs px-3 py-2.5 pl-10 focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] transition-all outline-none"
            />
          </div>
        </div>

        {/* Filter Reset Button */}
        <button
          onClick={() => {
            setFilterEstado('Todos los estados');
            setFilterAnalista('Todos los analistas');
            setSearchId('');
            setCurrentPage(1);
          }}
          className="bg-gray-100 hover:bg-[#E1E7EE] text-[#43474E] px-4 py-2.5 border border-gray-300 rounded-lg text-xs font-semibold transition-all h-[42px] flex items-center gap-1.5"
          title="Limpiar todos los filtros"
        >
          <Filter className="w-4 h-4" />
          Restablecer
        </button>

      </div>

      {/* Requests table card container */}
      <div className="bg-white border border-[#E1E7EE] rounded-2xl overflow-hidden shadow-sm">
        
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-[#003A96] text-white">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">ID Ref</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Clasificación Básica</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Nombre del Documento / Detalle</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Analista de Calidad</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-center">Estado</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-center">Fechas</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E7EE] bg-white">
              {paginatedSolicitudes.length > 0 ? (
                paginatedSolicitudes.map((item, idx) => (
                  <tr key={idx} className="hover:bg-[#f3f3fb]/60 transition-colors">
                    
                    {/* ID */}
                    <td className="px-6 py-4 text-sm font-bold text-[#003A96] whitespace-nowrap">
                      {item.id}
                    </td>

                    {/* Clasificación */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-gray-800 uppercase leading-none">
                          {item.clasificacion}
                        </span>
                        <span className="text-[10px] text-gray-400 font-semibold tracking-wide">
                          Gestión Interna Bancaria
                        </span>
                      </div>
                    </td>

                    {/* Nombre documental */}
                    <td className="px-6 py-4">
                      <p className="text-xs text-gray-700 font-bold max-w-[280px] line-clamp-2">
                        {item.nombreDocumento}
                      </p>
                    </td>

                    {/* Analista Asignado */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {item.analistaAsignado ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#003A96]/15 text-[#003A96] flex items-center justify-center text-[10px] font-bold">
                            {item.analistaAsignado.split(' ').map(n=>n[0]).join('')}
                          </div>
                          <span className="text-xs font-semibold text-gray-700">
                            {item.analistaAsignado}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs italic text-gray-400">Sin analista asignado</span>
                      )}
                    </td>

                    {/* Estado */}
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <span className={`px-3 py-1 text-[10px] font-bold uppercase rounded-full border ${getBadgeStyle(item.estado)}`}>
                        {STATE_LABELS[item.estado] || item.estado}
                      </span>
                    </td>

                    {/* Fechas */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-[10px] text-gray-400">Creado: {item.fechaCreacion}</span>
                        <span className="text-[10px] text-[#003A96] font-semibold">Modif: {item.fechaModificacion}</span>
                      </div>
                    </td>

                    {/* Acción */}
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => onSelectSolicitud(item)}
                        className="text-xs font-bold text-[#003A96] bg-[#003A96]/5 hover:bg-[#003A96] hover:text-white px-3 py-1.5 rounded-lg border border-[#003A96]/15 transition-all"
                      >
                        Ver Detalles
                      </button>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
                      <AlertCircle className="w-8 h-8 text-gray-300" />
                      <p className="text-sm font-semibold">No se encontraron solicitudes con estos filtros</p>
                      <button
                        onClick={() => {
                          setFilterEstado('Todos los estados');
                          setFilterAnalista('Todos los analistas');
                          setSearchId('');
                        }}
                        className="text-xs font-bold text-[#003A96] underline mt-1"
                      >
                        Limpiar todos los filtros
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Footer */}
        <div className="bg-[#f3f3fb] py-3.5 px-6 flex justify-between items-center border-t border-[#E1E7EE] text-xs text-[#43474E]">
          <span>
            Mostrando registros de <strong className="text-gray-900">{(currentPage - 1) * rowsPerPage + 1}</strong> a{' '}
            <strong className="text-gray-900">{Math.min(currentPage * rowsPerPage, totalRows)}</strong> de{' '}
            <strong className="text-gray-900">{totalRows}</strong> solicitudes filtradas
          </span>
          
          <div className="flex gap-1.5">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1 px-2 rounded-lg border border-[#c4c6d4] bg-white text-gray-600 disabled:opacity-40 hover:bg-gray-100 disabled:hover:bg-white transition-all flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs font-bold px-2.5">
              <span>{currentPage}</span> / <span>{totalPages}</span>
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1 px-2 rounded-lg border border-[#c4c6d4] bg-white text-gray-600 disabled:opacity-40 hover:bg-gray-100 disabled:hover:bg-white transition-all flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
