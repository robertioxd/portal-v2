/**
 * Types representing the business models of Banco Integral - Portal de Unidad de Procesos
 */

export type RequestState = 'PENDIENTE' | 'ASIGNADO' | 'EN_PROCESO' | 'EN_REVISION' | 'FINALIZADO' | 'PUBLICACION_PENDIENTE' | 'PUBLICADO' | 'DETENIDO';

export const STATE_LABELS: Record<RequestState, string> = {
  PENDIENTE: 'Pendiente (Por Asignar)',
  ASIGNADO: 'Asignado',
  EN_PROCESO: 'En proceso',
  EN_REVISION: 'En revisión',
  FINALIZADO: 'Finalizado (Listo para Publicar)',
  PUBLICACION_PENDIENTE: 'Publicación pendiente',
  PUBLICADO: 'Publicado (Cierre Formal)',
  DETENIDO: 'Detenido (Requiere Correcciones)'
};

export const STATE_BADGE_CLASSES: Record<RequestState, string> = {
  PENDIENTE: 'bg-amber-100 text-amber-800 border-amber-300',
  ASIGNADO: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  EN_PROCESO: 'bg-purple-100 text-purple-800 border-purple-300',
  EN_REVISION: 'bg-blue-100 text-blue-800 border-blue-300',
  FINALIZADO: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  PUBLICACION_PENDIENTE: 'bg-orange-100 text-orange-850 border-orange-300',
  PUBLICADO: 'bg-teal-100 text-teal-800 border-teal-400',
  DETENIDO: 'bg-rose-100 text-rose-800 border-rose-350'
};

export interface Solicitud {
  id: string;
  _rowIndex?: number;
  idNegocio?: string;
  prioridad?: 'BAJA' | 'MEDIA' | 'ALTA';
  nombreDocumento: string;
  nombreIniciativa?: string;
  descripcionIniciativa?: string;
  solicitante: string;
  correoSolicitante: string;
  gerencia: string;
  area: string;
  clasificacion: string;
  detalle: string;
  tipoDocumento: string;
  versionDocumento: string;
  codigoDocumento: string;
  fechaCreacion: string;
  fechaModificacion: string;
  fechaAutorizacion?: string;
  fechaPublicacion?: string;
  analistaAsignado: string | null;
  estado: RequestState;
  comentariosAdicionales: string;
  comentariosAnalista: string;
  solicitudCorrecta: 'SI' | 'NO' | '';
  solicitudComentario: string;
  linkGestionDocumental: string;
  linkUPS: string;
  adjuntos: string[];
  jdDocumento?: string;
  dadaDeBaja?: string;
  historial?: any[];
  adjuntosDetallados?: any[];
}

export type Role = 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA' | 'GUEST';
