/**
 * PORTAL DE LA UNIDAD DE PROCESOS - BANCO INTEGRAL
 * Enrutador de Entrada WebApp Serverless
 * Archivo: WebApp.gs
 * 
 * Este módulo gestiona el despacho del cliente monolítico index.html empaquetado.
 * Define la configuración del viewport adaptable para móviles y libera las
 * restricciones de iFrames para el correcto renderizado dentro de la intranet.
 */

/**
 * Punto de entrada HTTP GET obligatorio para desplegar la WebApp en Google Workspace.
 * 
 * @param {Object} e Objeto de evento con parámetros de query string.
 * @return {HtmlOutput} Interfaz de usuario empaquetada renderizada.
 */
function doGet(e) {
  // Cargar plantilla index.html compilada
  var template = HtmlService.createTemplateFromFile('index');
  
  // Evaluar plantilla (soporta inyecciones dinámicas de Apps Script si fuesen requeridas)
  var output = template.evaluate();
  
  // Configurar metadatos, viewport responsivo y omitir restricciones restrictivas de iFrame
  output.setTitle("Portal de Procesos | Banco Integral")
        .addMetaTag("viewport", "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no")
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
        
  return output;
}
