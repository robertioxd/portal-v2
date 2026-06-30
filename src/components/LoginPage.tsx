import React, { useState } from 'react';
import { Shield, Lock, Landmark, Check, AlertCircle, Sparkles, Building2, Chrome, Loader2, Download, FileText } from 'lucide-react';
import { api, setGoogleToken, setUseRealSheets, setSpreadsheetId, isServerSheetsConfigured, getSpreadsheetId } from '../services/api';

interface LoginPageProps {
  onLoginSuccess: (email: string, name: string) => void;
  defaultEmail?: string;
}

export default function LoginPage({ onLoginSuccess, defaultEmail = 'j.robertosanabria29@gmail.com' }: LoginPageProps) {
  const [showSimulatedPopup, setShowSimulatedPopup] = useState(false);
  const [typedEmail, setTypedEmail] = useState(defaultEmail);
  const [typedName, setTypedName] = useState('Roberto Sanabria');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [customAccountMode, setCustomAccountMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Google Sheets configuration panel states (V2 Spec)
  const [useRealSheets, setUseRealSheetsState] = useState(() => {
    return localStorage.getItem('bi_use_real_sheets') === 'true';
  });
  const [sheetsToken, setSheetsTokenState] = useState(() => {
    return localStorage.getItem('bi_google_token') || '';
  });
  const [spreadsheetId, setSpreadsheetIdState] = useState(() => {
    return localStorage.getItem('bi_spreadsheet_id') || '1Tm8h7Ws5jR3MiAdhVxtp0tgYupQP8DvHQRpEIGHvKrk';
  });
  const [showTokenHelp, setShowTokenHelp] = useState(false);

  const handleSelectAccount = async (email: string, name: string) => {
    setIsAuthenticating(true);
    setErrorMessage(null);

    // Save configuration states
    setUseRealSheets(useRealSheets);
    setGoogleToken(useRealSheets ? sheetsToken : null);
    setSpreadsheetId(spreadsheetId);

    try {
      if (useRealSheets) {
        if (!sheetsToken.trim()) {
          setErrorMessage('Por favor ingrese un Google Access Token válido para activar la base de datos real.');
          setIsAuthenticating(false);
          return;
        }
        // Verify user exists inside DimUsuarios spreadsheet tab in backend
        await api.verifyAuth(email, name);
      }

      // Successful verification
      setTimeout(() => {
        setIsAuthenticating(false);
        setShowSimulatedPopup(false);
        onLoginSuccess(email, name);
      }, 1000);

    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error de conexión de red con Google Sheets API.');
      setIsAuthenticating(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedEmail.trim()) return;
    const nameFromEmail = typedEmail.split('@')[0]
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    handleSelectAccount(typedEmail, nameFromEmail);
  };

  const handleDownloadManual = () => {
    const mdContent = `# Guía de Flujo de Trabajo - Portal de Unidad de Procesos
## Banco Integral, El Salvador

Esta guía técnica y operativa documenta el ciclo de vida completo de las solicitudes de documentación dentro de la plataforma del **Portal de Unidad de Procesos** de Banco Integral. El sistema actúa como el canal centralizado para la creación, verificación, estructuración técnica, aprobación y publicación de la base documental institucional (Políticas, Manuales, Manuales de Procedimientos, Guías, Glosarios y otros recursos regulatorios).

---

## 1. Roles del Sistema e Interacción Operativa

El portal opera bajo una estructura de gobernanza segregada en tres roles clave:

### A. Solicitante (Dueño de Iniciativa / Líder de Área)
* **Propósito:** Iniciar y dar seguimiento a las necesidades documentales de su gerencia u oficina.
* **Funciones principales:**
  1. **Crear Solicitudes:** Completar el formulario de requisición especificando la clasificación (por ejemplo: Plan de Continuidad, Gestión de Riesgos, etc.), el tipo de documento (Manual, Política, Glosario, Reglamento, Instructivo), el nombre del documento, los objetivos de la iniciativa y comentarios adicionales. Además, debe suministrar enlaces externos como el **Link de Gestión Documental** (plataforma colaborativa donde redactan el borrador) y el **Link UPS** (para vinculación al workflow de la Unidad de Procesos).
  2. **Monitorear Historial:** Visualizar todas sus solicitudes en tiempo real, agrupadas por estado clínico del trámite.
  3. **Corregir Solicitudes "Detenidas":** Si la Coordinadora dictamina que el trámite tiene inconsistencias o requiere modificaciones (estado **DETENIDO**), el Solicitante puede reeditar los campos de la solicitud, ajustar los enlaces externos, aclarar los alcances y re-enviar la solicitud. Al guardar las correcciones, el estado regresa automáticamente a **PENDIENTE**, reiniciando el flujo de evaluación sin perder el historial ni el ID de referencia.

### B. Coordinadora (Supervisora y Distribuidora)
* **Propósito:** Administrar el embudo de entrada, asignar la carga laboral de forma equilibrada y realizar el control de calidad final antes de la publicación oficial.
* **Funciones principales:**
  1. **Asignación de Analistas (Subpestaña "Solicitudes a Asignar"):** Evaluar las nuevas solicitudes en estado **PENDIENTE** creadas por cualquier área del banco. Elige un Analista técnico idóneo del staff de la Unidad de Procesos para que asuma la responsabilidad del análisis y desarrollo de la solicitud. Al asignar, la solicitud transiciona al estado **ASIGNADO**.
  2. **Aprobación / Validación Final (Subpestaña "Solicitudes de Documentos Publicados" - Vista Dividida):** Una vez que un analista ha completado la estructuración del documento y lo envía a publicación, este entra en estado **PUBLICACION_PENDIENTE**. La Coordinadora revisa el resultado mediante un panel de pantalla dividida (Split Screen Layout):
     * **Aprobación ("SI"):** El documento cumple los requerimientos de calidad. Pasa a estado **PUBLICADO**, quedando el proceso oficialmente cerrado e instituido.
     * **Rechazo con Observaciones ("NO"):** Si existen fallas normativas u omisiones de fondo, determina que la solicitud es incorrecta, ingresa las observaciones correspondientes en el campo "Comentarios del Revisor" y guarda el veredicto. Esto modifica el estado de la solicitud a **DETENIDO**, devolviendo el control al Solicitante original.

### C. Analista (Especialista en Procesos y Calidad Documental)
* **Propósito:** Efectuar el análisis técnico, validar el cumplimiento formal con el marco regulatorio salvadoreño y certificar la factibilidad procedimental.
* **Funciones principales:**
  1. **Tablero de Operaciones:** Recibe alertas y visualiza las solicitudes asignadas a su nombre (estado **ASIGNADO**).
  2. **Documentación y Transición:** Sigue los enlaces colaborativos para estructurar técnicamente la política o manual. Cuando finaliza el análisis técnico, redacta sus comentarios de ejecución en la app, registra el dictamen de finalización y solicita la publicación. Esta acción transiciona automáticamente la solicitud de **ASIGNADO** a **PUBLICACION_PENDIENTE**.

---

## 2. Tipos de Solicitud Admitidos

La Unidad de Procesos clasifica y canaliza la documentación a través de directrices específicas que configuran el alcance regulatorio:

1. **ACTUALIZACIÓN DE PLAN ANUAL:** Modificación planificada de manuales vigentes que requieren revisión recurrente ordinaria por calendario normativo.
2. **PLAN DE TRABAJO EXTRAORDINARIO:** Creación o reforma imprevista motivada por lanzamientos de nuevos productos, auditorías externas o dictámenes de superintendencia.
3. **POLÍTICA CREDITICIA:** Controles y lineamientos de colocación de cartera, análisis de riesgo de crédito y regulaciones de tasas/garantías.
4. **REQUERIMIENTO AUDITORÍA / ENTE REGULADOR:** Trámites de alta prioridad impulsados por observaciones de la Superintendencia del Sistema Financiero (SSF) o auditores internos/externos.
5. **GESTIÓN DE RIESGO OPERATIVO Y TI:** Definición de procesos, mitigadores, mapas de calor, matrices de riesgo y planes de contingencia para resguardar la continuidad de negocio.

---

## 3. Matriz de Estados de la Solicitud y Transiciones de Flujo

El transcurso de vida de cada solicitud se rige por un autómata de estados finito:

\`\`\`
[ SOLICITANTE ]             [ COORDINADORA ]              [ ANALISTA ]                [ COORDINADORA ]
 Crear Solicitud  =======>    PENDIENTE    ===========>    ASIGNADO    ===========>  PUBLICACION_PENDIENTE
                                 ||  (Asigna Analista)        ||                            ||
                                 ||                           || (Análisis Técnico)         || (Control Calidad)
                                 ||                           \\/                            ||
                                 ||                      [Editar Campos]                    ||
                                 ||                           ||                           /  \\
                                 ||<==========================|| (Si el Solicitante      Si    No
                                 ||                        re-edita la solicitud)       /        \\
                                 ||                                                    /          \\
                                 ||<==================================================/            \\====> [ DETENIDO ]
                             PENDIENTE (Nueva evaluación)                                                    ||
                                                                                                             || (Soluciona)
                                                                                                             \\/
                                                                                                       [Editar y Guardar]
                                                                                                             ||
                                                                                                             \\/
                                                                                                       REGRESA A PENDIENTE
\`\`\`

### Estados y su Comportamiento Detallado:

1. **PENDIENTE (Pendiente de Asignación)**
   * **Significado:** La solicitud ha sido creada con éxito por el Solicitante y espera atención de la Coordinadora.
   * **Visibilidad:** Aparece en el tablero de la Coordinadora listada para asignación de recursos y en el menú del Solicitante como "Borrador/Creado".
   * **Acciones:** La Coordinadora debe vincular un analista del equipo a este ID.

2. **ASIGNADO (En Análisis Técnico)**
   * **Significado:** Un analista ha sido seleccionado para la tarea. El expediente está formalmente en taller técnico.
   * **Visibilidad:** Se muestra en la pantalla del Analista asignado como su bandeja de trabajo activa.
   * **Acciones:** El analista entra en los links técnicos de UPS y Gestión Documental para corregir sintaxis, metodologías e implicaciones operativas. Cuando concluye, da clic en "Solicitar Publicación".

3. **PUBLICACION_PENDIENTE (En Revisión por Dirección)**
   * **Significado:** El analista ha finalizado su labor. El documento modificado está listo para ser promulgado en el sistema del banco, necesitando la firma digital de calidad de la Coordinadora.
   * **Visibilidad:** Aparece en la pestaña "Solicitudes de Documentos Publicados" de la Coordinadora.
   * **Acciones:** La Coordinadora valida y da un dictamen definitivo (Sí o No).

4. **PUBLICADO (Terminado e Implementado)**
   * **Significado:** La solicitud se ha cerrado de manera satisfactoria. La política o manual es oficial y de uso mandatorio en Banco Integral.
   * **Visibilidad:** Estado final no-editable. Figura en los historiales generales con un indicador verde resplandeciente.

5. **DETENIDO (Requiere Acción Correctiva / Devuelto por Calidad)**
   * **Significado:** Se encontraron fallas en el borrador, falta de anexos o discrepancia conceptual grave con la normativa.
   * **Visibilidad:** Resalta en color rojo/rosado en el panel del Solicitante.
   * **Cómo interactúa el Solicitante con la App:** El Solicitante abre el expediente detenido, visualiza de forma directa el bloque de "Comentarios del Revisor" que dejó la Coordinadora, corrige los campos del formulario de la solicitud (por ejemplo, actualizando el Link de Gestión Documental con la nueva versión del archivo o redefinición del alcance) y oprime "Guardar Cambios".
   * **Retorno al Flujo:** Al guardar las correcciones, el software limpia el veredicto anterior de rechazo y cambia automáticamente el estado de la solicitud a **PENDIENTE**, con el objeto de que la Coordinadora lo reciba de nuevo como un trámite listo para re-evaluación.
`;

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'guia_flujo_procesos_banco_integral.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#1A1C1E] flex flex-col font-sans transition-all relative overflow-hidden">
      
      {/* Background Graphic Elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#003A96]/5 rounded-full filter blur-3xl -z-10 -translate-y-12 translate-x-12"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#FF6B53]/5 rounded-full filter blur-3xl -z-10 translate-y-24 -translate-x-24"></div>

      {/* Main Container */}
      <div className="flex-grow flex flex-col justify-center items-center px-4 py-12 z-10">
        
        {/* Upper Bank Logo Header */}
        <div className="flex flex-col items-center gap-3 mb-8 text-center animate-fade-in">
          <div className="bg-white p-3 rounded-2xl shadow-md border border-[#E1E7EE] inline-flex items-center gap-2">
            <Landmark className="w-8 h-8 text-[#003A96]" />
            <div className="text-left leading-none">
              <span className="text-xs text-gray-400 font-extrabold tracking-wider block">BANCO</span>
              <span className="text-[#003A96] font-black text-lg tracking-tight">INTEGRAL</span>
            </div>
          </div>
          <div className="flex flex-col gap-1 mt-2">
            <h1 className="text-2xl font-black text-[#003A96] uppercase tracking-tight">
              Portal de Unidad de Procesos
            </h1>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Plataforma oficial para la gestión, control de calidad y publicación de manuales, políticas y documentación técnica regulada. El Salvador.
            </p>
          </div>
        </div>

        {/* Central Login Card */}
        <div className="bg-white rounded-2xl border border-[#E1E7EE] shadow-xl p-8 max-w-md w-full flex flex-col gap-6 animate-scale-up">
          
          <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="p-2 bg-[#003A96]/5 rounded-lg">
              <Shield className="w-5 h-5 text-[#003A96]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">Acceso Seguro Unificado</h2>
              <p className="text-[11px] text-gray-400">Autenticación digital obligatoria para colaboradores de Banco Integral</p>
            </div>
          </div>

          <p className="text-xs text-gray-650 leading-relaxed">
            Para ingresar al sistema, debe autenticar su identidad con su cuenta de Google institucional autorizada (<span className="font-mono text-gray-500">@integral.com.sv</span> o registrada).
          </p>

          {/* GOOGLE SHEETS CONNECTOR SETTINGS PANEL (V2 Spec) */}
          {isServerSheetsConfigured() ? (
            <div className="border border-emerald-200 bg-emerald-50/40 rounded-xl p-4 flex flex-col gap-2 animate-fade-in text-xs">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
                <span className="text-xs font-bold text-emerald-800 uppercase flex items-center gap-1.5">
                  <Chrome className="w-4 h-4 text-emerald-600" />
                  Base de Datos en la Nube Activa
                </span>
              </div>
              <p className="text-[11px] text-emerald-700 leading-relaxed">
                Este portal está vinculado directamente a Google Sheets por defecto. Las solicitudes y validaciones de accesos se sincronizan de forma transparente.
              </p>
              <a
                href={`https://docs.google.com/spreadsheets/d/${getSpreadsheetId()}/edit`}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-[#003A96] hover:underline font-bold mt-1 inline-flex items-center gap-1 select-none"
              >
                Abrir Libro de Control de Procesos (Drive) ↗
              </a>
            </div>
          ) : (
            <div className="border border-slate-200 bg-slate-50/75 rounded-xl p-4 flex flex-col gap-3 animate-fade-in text-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                  <Chrome className="w-4 h-4 text-slate-500" />
                  Conexión Google Sheets
                </span>
                <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase">
                  Desconectado
                </span>
              </div>
              
              <p className="text-[11px] text-slate-600 leading-normal">
                Modo demostración local activo. Los cambios se guardarán de manera temporal en su navegador.
              </p>

              <details className="group mt-1">
                <summary className="text-[10px] font-bold text-[#003A96] hover:underline cursor-pointer select-none">
                  ¿Cómo conectar con Google Sheets en la nube?
                </summary>
                <div className="mt-3 pl-2 border-l border-slate-300 flex flex-col gap-3 text-[11px] text-slate-600 animate-scale-up">
                  <p className="leading-relaxed">
                    Para conectar la base de datos de forma permanente y "por defecto" para todos los usuarios sin pedirles ningún token ni ID, agregue las siguientes variables de entorno en su servidor (archivo <code className="bg-slate-200 px-1 rounded font-mono text-[10px] text-gray-800">.env</code> o gestor de variables del hosting):
                  </p>
                  <div className="bg-slate-100 p-2.5 rounded-lg border border-slate-200 font-mono text-[10px] space-y-1 text-slate-700">
                    <div>GOOGLE_SPREADSHEET_ID=1Tm...</div>
                    <div>GOOGLE_OAUTH_TOKEN=ya29...</div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-2 border-t border-slate-150 mt-1">
                    <span className="text-[10px] font-bold text-slate-700 uppercase">Usar token temporal (Local)</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useRealSheets}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setUseRealSheetsState(checked);
                          localStorage.setItem('bi_use_real_sheets', checked ? 'true' : 'false');
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-[#003A96]"></div>
                    </label>
                  </div>

                  {useRealSheets && (
                    <div className="flex flex-col gap-2 mt-2 border-t border-slate-100 pt-2 animate-scale-up">
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase">
                          <span>ID del Libro de Sheets</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSpreadsheetIdState('1Tm8h7Ws5jR3MiAdhVxtp0tgYupQP8DvHQRpEIGHvKrk');
                              localStorage.setItem('bi_spreadsheet_id', '1Tm8h7Ws5jR3MiAdhVxtp0tgYupQP8DvHQRpEIGHvKrk');
                            }}
                            className="text-[#003A96] hover:underline hover:text-[#002D75]"
                          >
                            Resetear
                          </button>
                        </div>
                        <input
                          type="text"
                          value={spreadsheetId}
                          onChange={(e) => {
                            setSpreadsheetIdState(e.target.value);
                            localStorage.setItem('bi_spreadsheet_id', e.target.value);
                          }}
                          placeholder="Spreadsheet ID"
                          className="border border-slate-350 bg-white rounded-lg p-2 font-mono text-[10px] outline-none focus:border-[#003A96]"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase">
                          <span>Google OAuth Access Token</span>
                          <button
                            type="button"
                            onClick={() => setShowTokenHelp(!showTokenHelp)}
                            className="text-[#003A96] hover:underline flex items-center gap-0.5"
                          >
                            ¿Cómo obtenerlo?
                          </button>
                        </div>
                        <input
                          type="password"
                          value={sheetsToken}
                          onChange={(e) => {
                            setSheetsTokenState(e.target.value);
                            localStorage.setItem('bi_google_token', e.target.value);
                          }}
                          placeholder="Token de acceso OAuth..."
                          className="border border-slate-350 bg-white rounded-lg p-2 font-mono text-[10px] outline-none focus:border-[#003A96]"
                        />
                      </div>

                      {showTokenHelp && (
                        <div className="bg-[#003A96]/5 border border-[#003A96]/20 rounded-lg p-2.5 text-[10px] leading-relaxed text-slate-705 animate-scale-up">
                          <p className="font-bold mb-1">Para obtener su Google Access Token temporal:</p>
                          <ol className="list-decimal list-inside space-y-1">
                            <li>Abra <a href="https://developers.google.com/oauthplayground/" target="_blank" rel="noreferrer" className="text-[#003A96] underline font-bold">OAuth 2.0 Playground</a></li>
                            <li>Inyecte Scopes: <code className="bg-slate-200 px-1 rounded font-mono">drive, drive.file, spreadsheets</code></li>
                            <li>Autorice con su cuenta <code className="bg-slate-200 px-1 rounded font-mono">@integral.com.sv</code> o personal.</li>
                            <li>Copie el token e ingréselo arriba.</li>
                          </ol>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </details>
            </div>
          )}

          {/* GOOGLE SIGN IN BUTTON */}
          <button
            onClick={() => {
              setErrorMessage(null);
              setShowSimulatedPopup(true);
            }}
            className="w-full bg-[#1A1C1E] hover:bg-black text-white rounded-xl py-3.5 px-4 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-3 border border-white/10 group cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.81 14.93 1 12 1 7.35 1 3.42 3.68 1.48 7.57l3.77 2.92c.88-2.65 3.38-4.45 6.75-4.45z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.48c-.28 1.48-1.12 2.73-2.38 3.58l3.77 2.92c2.2-2.03 3.62-5.02 3.62-8.66z"
              />
              <path
                fill="#FBBC05"
                d="M5.25 10.49c-.23-.68-.36-1.42-.36-2.19v-1.6L1.48 3.78C.54 5.67 0 7.78 0 10c0 2.22.54 4.33 1.48 6.22l3.77-2.92c-.23-.68-.36-1.42-.36-2.19 0-.25.02-.5.06-.73l.3-1.89z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.77-2.92c-1.12.75-2.54 1.21-4.19 1.21-3.38 0-5.88-1.8-6.75-4.45l-3.77 2.92C3.42 20.32 7.35 23 12 23z"
              />
            </svg>
            <span className="group-hover:translate-x-0.5 transition-transform">
              Iniciar Sesión con Google
            </span>
          </button>

          <button
            onClick={() => onLoginSuccess('tester@integral.com.sv', 'Tester User')}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl py-2 px-4 text-[10px] font-bold transition-all shadow-sm border border-gray-200 mt-2"
          >
            Testing (Bypass Login)
          </button>

          {/* ERROR MESSAGE DISPLAY BANNER */}
          {errorMessage && (
            <div className="bg-rose-50 border border-rose-350 rounded-xl p-3.5 flex items-start gap-2.5 animate-scale-up text-rose-800">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-black uppercase tracking-wide">Error en Autenticación</span>
                <p className="text-[11px] leading-relaxed text-rose-700">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Secure connection badges */}
          <div className="bg-[#f0f4f8] rounded-xl p-3 flex items-start gap-2.5 border border-[#E1E7EE]">
            <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-700 uppercase">Conexión Segura de Sistema</span>
              <p className="text-[10px] text-gray-500 leading-normal">
                Este portal cuenta con cifrado TLS de extremo a extremo y cumple con los protocolos de seguridad de Banco Integral.
              </p>
            </div>
          </div>

        </div>

        {/* Security / ISO Compliance Notices Footer */}
        <div className="mt-8 max-w-md w-full grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in text-xs">
          
          <div className="bg-white border border-[#E1E7EE] p-4 rounded-xl shadow-sm flex flex-col gap-1.5">
            <span className="font-extrabold text-[9px] text-[#003A96] uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-[#FF6B53]" />
              Cumplimiento ISO 27001
            </span>
            <p className="text-[10px] text-gray-500 leading-normal">
              Todas las asignaciones, comentarios y aprobaciones efectuadas en el portal de Unidad de Procesos serán registradas bajo su correo verificado de Google.
            </p>
          </div>

          <div className="bg-white border border-[#E1E7EE] p-4 rounded-xl shadow-sm flex flex-col gap-1.5">
            <span className="font-extrabold text-[9px] text-[#003A96] uppercase tracking-wider flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-[#003A96]" />
              Restricciones del Portal
            </span>
            <p className="text-[10px] text-gray-500 leading-normal">
              Uso privado e intransferible. Cualquier intento de acceso no autorizado será documentado e informado a la administración general de seguridad tecnológica.
            </p>
          </div>

        </div>

        {/* Guía de Procesos / Manual de descarga */}
        <div className="mt-4 max-w-md w-full bg-white border border-[#E1E7EE] p-5 rounded-2xl shadow-md flex items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-[#003A96]/5 rounded-xl shrink-0">
              <FileText className="w-5.5 h-5.5 text-[#003A96]" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h3 className="text-xs font-extrabold text-gray-900 uppercase tracking-wide">Manual Escrito del Portal</h3>
              <p className="text-[10px] text-gray-400 font-medium leading-relaxed">
                Descargue la especificación detallada de flujos, roles, estados y contingencias en formato Markdown (.md).
              </p>
            </div>
          </div>
          <button
            onClick={handleDownloadManual}
            className="bg-[#003A96] hover:bg-[#002D75] text-white py-2.5 px-3 rounded-xl transition-all shadow-md group cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-bold shrink-0"
            title="Descargar Guía de Procesos"
          >
            <Download className="w-4 h-4 text-white group-hover:-translate-y-0.5 transition-transform" />
            Descargar
          </button>
        </div>

      </div>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#E1E7EE] py-4 text-center text-[11px] text-[#73777F] mt-auto select-none">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>© 2026 Banco Integral, S.A. Portal Oficial de Unidad de Procesos. Todos los derechos reservados.</span>
          <div className="flex gap-4">
            <span className="hover:text-[#003A96] cursor-pointer">Seguridad</span>
            <span className="hover:text-[#003A96] cursor-pointer">Mesa de Ayuda</span>
          </div>
        </div>
      </footer>

      {/* SIMULATED GOOGLE AUTHENTICATION OVERLAY POPUP */}
      {showSimulatedPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[200] animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 border border-gray-200 flex flex-col gap-5 text-left relative overflow-hidden animate-scale-up">
            
            {/* Popup Header with Google Identity look */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-1">
                {/* Custom Colorful Google logo badge */}
                <svg className="w-5 h-5 mr-1" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.81 14.93 1 12 1 7.35 1 3.42 3.68 1.48 7.57l3.77 2.92c.88-2.65 3.38-4.45 6.75-4.45z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.48c-.28 1.48-1.12 2.73-2.38 3.58l3.77 2.92c2.2-2.03 3.62-5.02 3.62-8.66z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.25 10.49c-.23-.68-.36-1.42-.36-2.19v-1.6L1.48 3.78C.54 5.67 0 7.78 0 10c0 2.22.54 4.33 1.48 6.22l3.77-2.92c-.23-.68-.36-1.42-.36-2.19 0-.25.02-.5.06-.73l.3-1.89z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.77-2.92c-1.12.75-2.54 1.21-4.19 1.21-3.38 0-5.88-1.8-6.75-4.45l-3.77 2.92C3.42 20.32 7.35 23 12 23z"
                  />
                </svg>
                <span className="font-semibold text-gray-700 text-sm">Iniciar sesión con Google</span>
              </div>
              <button 
                onClick={() => { if (!isAuthenticating) setShowSimulatedPopup(false); }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100 transition-colors"
                disabled={isAuthenticating}
              >
                ✕
              </button>
            </div>

            {isAuthenticating ? (
              /* Authenticating Loading State */
              <div className="py-12 flex flex-col items-center justify-center gap-4 text-center">
                <Loader2 className="w-10 h-10 text-[#003A96] animate-spin" />
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-bold text-gray-900">Autenticando credenciales...</p>
                  <p className="text-[10px] text-gray-400 max-w-[250px]">
                    Estableciendo conexión segura con Google Workspace Banco Integral.
                  </p>
                </div>
              </div>
            ) : (
              /* Account Chooser Dialog */
              <div className="flex flex-col gap-4">
                
                <div>
                  <h3 className="text-sm font-bold text-gray-900 leading-tight">Elija una cuenta</h3>
                  <p className="text-[10px] text-gray-400">para continuar en <span className="font-semibold text-[#003A96]">Portal de Unidad de Procesos</span></p>
                </div>

                {errorMessage && (
                  <div className="bg-rose-50 border border-rose-250 p-2.5 rounded-lg text-rose-700 text-[11px] leading-relaxed flex gap-1.5 items-start">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {!customAccountMode ? (
                  /* Standard Suggested Account list */
                  <div className="flex flex-col gap-2">
                    
                    {/* Roberto Sanabria */}
                    <button
                      onClick={() => handleSelectAccount('j.robertosanabria29@gmail.com', 'Roberto Sanabria')}
                      className="w-full border border-gray-200 hover:border-[#003A96]/50 hover:bg-[#003A96]/5 p-3 rounded-lg flex items-center justify-between text-left transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#003A96]/10 text-[#003A96] flex items-center justify-center font-bold text-xs shrink-0 uppercase">
                          RS
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-gray-800">Roberto Sanabria (Admin)</span>
                          <span className="text-[10px] text-gray-400 font-mono">j.robertosanabria29@gmail.com</span>
                        </div>
                      </div>
                      <span className="text-[9px] bg-emerald-100 text-[#003A96] font-bold px-1.5 py-0.5 rounded uppercase font-sans">
                        Autorizado
                      </span>
                    </button>

                    {/* Charly Garcia */}
                    <button
                      onClick={() => handleSelectAccount('n.d.c.calculo3@gmail.com', 'Charly Garcia')}
                      className="w-full border border-gray-200 hover:border-[#003A96]/50 hover:bg-[#003A96]/5 p-3 rounded-lg flex items-center gap-3 text-left transition-all cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs shrink-0">
                        CG
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-gray-800">Charly Garcia (Coordinadora)</span>
                        <span className="text-[10px] text-gray-400 font-mono">n.d.c.calculo3@gmail.com</span>
                      </div>
                    </button>

                    {/* Luis Spinetta */}
                    <button
                      onClick={() => handleSelectAccount('tutoriasingenieria02@gmail.com', 'Luis Spinetta')}
                      className="w-full border border-gray-200 hover:border-[#003A96]/50 hover:bg-[#003A96]/5 p-3 rounded-lg flex items-center gap-3 text-left transition-all cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                        LS
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-gray-800">Luis Spinetta (Analista)</span>
                        <span className="text-[10px] text-gray-400 font-mono">tutoriasingenieria02@gmail.com</span>
                      </div>
                    </button>

                    {/* Fito Paez */}
                    <button
                      onClick={() => handleSelectAccount('j.robertosanabria28@gmail.com', 'Fito Paez')}
                      className="w-full border border-gray-200 hover:border-[#003A96]/50 hover:bg-[#003A96]/5 p-3 rounded-lg flex items-center gap-3 text-left transition-all cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-700 flex items-center justify-center font-bold text-xs shrink-0">
                        FP
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-gray-800">Fito Paez (Solicitante)</span>
                        <span className="text-[10px] text-gray-400 font-mono">j.robertosanabria28@gmail.com</span>
                      </div>
                    </button>

                    {/* Use Another Account Link */}
                    <button
                      onClick={() => setCustomAccountMode(true)}
                      className="text-xs text-[#003A96] hover:underline hover:text-[#002D75] font-semibold text-center mt-2 cursor-pointer"
                    >
                      Usar otra cuenta diferente
                    </button>

                  </div>
                ) : (
                  /* Custom Account Entry Form representing classic Google Textbox input style */
                  <form onSubmit={handleCustomSubmit} className="flex flex-col gap-3">
                    
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Nombre</label>
                      <input
                        type="text"
                        placeholder="Nombre completo"
                        value={typedName}
                        onChange={(e) => setTypedName(e.target.value)}
                        className="border border-gray-300 rounded-lg p-2 text-xs focus:border-[#003A96] outline-none font-medium"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Correo de Google corporativo</label>
                      <input
                        type="email"
                        placeholder="ejemplo@integral.com.sv"
                        value={typedEmail}
                        onChange={(e) => setTypedEmail(e.target.value)}
                        className="border border-gray-300 rounded-lg p-2 text-xs focus:border-[#003A96] outline-none font-mono"
                        required
                      />
                    </div>

                    <div className="flex gap-2 justify-between items-center mt-2 pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => setCustomAccountMode(false)}
                        className="text-gray-500 hover:text-gray-700 text-xs font-bold"
                      >
                        Atrás
                      </button>

                      <button
                        type="submit"
                        className="bg-[#003A96] hover:bg-[#002D75] text-white rounded-lg px-4 py-2 text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        Siguiente
                      </button>
                    </div>

                  </form>
                )}

                {/* Google Terms Footer */}
                <p className="text-[9px] text-gray-400 text-center leading-normal mt-2">
                  Para continuar, Google compartirá tu nombre, dirección de correo electrónico, foto de perfil y preferencia de idioma con Banco Integral. Consulta la Política de Privacidad de tu organización.
                </p>

              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
