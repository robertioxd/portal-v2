/**
 * PORTAL DE LA UNIDAD DE PROCESOS - BANCO INTEGRAL
 * Sistema de Notificaciones Directas (Serverless Email Dispatcher)
 * Archivo: Notifications.gs
 * 
 * Este módulo gestiona el despacho inmediato de correos corporativos utilizando
 * la API nativa MailApp de Google Workspace, prescindiendo del almacenamiento
 * redundante en Sheets para evitar desperdicio de almacenamiento.
 */

/**
 * Despacha alertas electrónicas de forma directa e inmediata basadas en transiciones de estado.
 * Hereda exactamente las plantillas de asunto, cuerpo y lógica de destinatarios corporativos.
 * 
 * @param {string} tipo Tipo de transición ('REGISTRO' | 'ASIGNACION' | 'RECHAZO_DETENIDO' | 'PUBLICACION')
 * @param {string} idNegocio Identificador de negocio de la solicitud (ej. UP-1234)
 * @param {string} uniqueId Identificador compuesto de la iteración (ej. UP-1234-1)
 * @param {Object} data Datos adicionales de la solicitud (prioridad, solicitanteId, analistaId, nombreDocumento, comentario, jdDocumento, dadaDeBaja)
 * @return {Object} Resultado del despacho con destinatarios y estado del envío.
 */
function sendEmailNotificationGAS(tipo, idNegocio, uniqueId, data) {
  try {
    // 1. Obtener listado de usuarios cargados de manera eficiente (con caché)
    var catalogs;
    try {
      catalogs = getCachedCatalogs();
    } catch (e) {
      // Caída segura en caso de que falle getCachedCatalogs o estemos corriendo de forma aislada
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var shUsuarios = ss.getSheetByName("DimUsuarios");
      if (!shUsuarios) {
        throw new Error("No se pudo cargar la pestaña DimUsuarios para resolver destinatarios de correo.");
      }
      catalogs = {
        usuarios: mapRowsToObjects(shUsuarios.getDataRange().getValues())
      };
    }
    
    var usuarios = catalogs.usuarios || [];
    
    // Funciones de resolución de datos basados en ID de usuario
    var getEmail = function(userId) {
      var u = usuarios.find(function(x) { return String(x.ID_Usuario) === String(userId); });
      return u ? u.CorreoUsuario : '';
    };

    var getName = function(userId) {
      var u = usuarios.find(function(x) { return String(x.ID_Usuario) === String(userId); });
      return u ? u.NombreUsuario : '';
    };

    var destinatarios = [];
    var asunto = '';
    var contenido = '';

    // Lógica condicional de plantillas según la transición de estado solicitada
    if (tipo === 'REGISTRO') {
      // Notificar únicamente a los coordinadores registrados
      var coordinadoras = usuarios.filter(function(u) { return u.Rol === 'COORDINADORA'; });
      destinatarios = coordinadoras.map(function(u) { return u.CorreoUsuario; }).filter(Boolean);
      
      asunto = "[Portal Procesos] Nueva Solicitud PENDIENTE - " + idNegocio;
      contenido = "Estimado/a Coordinador/a,\n\n" +
        "Se ha registrado una nueva solicitud en el portal de Unidad de Procesos de Banco Integral:\n\n" +
        "- ID de Negocio: " + idNegocio + "\n" +
        "- ID Único: " + uniqueId + "\n" +
        "- Documento: " + (data.nombreDocumento || 'No especificado') + "\n" +
        "- Prioridad: " + (data.prioridad || 'MEDIA') + "\n" +
        "- Solicitante: " + (getName(data.solicitanteId) || 'Solicitante') + "\n\n" +
        "Este correo es una notificación dirigida exclusivamente a las Coordinadoras para proceder con la asignación correspondiente del analista.";
    } 
    else if (tipo === 'ASIGNACION') {
      // Notificar al Solicitante y al Analista Asignado de forma conjunta
      var solicitanteEmail = getEmail(data.solicitanteId);
      var analistaEmail = getEmail(data.analistaId);
      
      if (solicitanteEmail) destinatarios.push(solicitanteEmail);
      if (analistaEmail) destinatarios.push(analistaEmail);

      var analistaName = getName(data.analistaId) || 'Analista Asignado';
      asunto = "[Portal Procesos] Analista Técnico Asignado - " + idNegocio;
      contenido = "Estimado/a,\n\n" +
        "Se ha completado la asignación de analista para la solicitud de procesos:\n\n" +
        "- ID de Negocio: " + idNegocio + "\n" +
        "- Documento: " + (data.nombreDocumento || 'No especificado') + "\n" +
        "- Analista Designado: " + analistaName + " (" + (analistaEmail || 'No especificado') + ")\n" +
        "- Solicitante: " + (getName(data.solicitanteId) || 'Solicitante') + "\n\n" +
        "Esta notificación se envía de manera conjunta al solicitante y al analista asignado para dar inicio al análisis de calidad procedimental.";
    } 
    else if (tipo === 'RECHAZO_DETENIDO') {
      // Notificar únicamente al Solicitante
      var solicitanteEmail = getEmail(data.solicitanteId);
      if (solicitanteEmail) destinatarios.push(solicitanteEmail);

      asunto = "[Portal Procesos] Solicitud DETENIDA (No Conformidad) - " + idNegocio;
      contenido = "Estimado/a " + (getName(data.solicitanteId) || 'Solicitante') + ",\n\n" +
        "Le informamos que su solicitud ha sido revisada por la Coordinación y ha sido DETENIDA debido a no conformidades observadas en el control de calidad preliminar.\n\n" +
        "- ID de Negocio: " + idNegocio + "\n" +
        "- Documento: " + (data.nombreDocumento || 'No especificado') + "\n" +
        "- Comentario de Revisión/Observaciones:\n\"" + (data.comentario || 'Ver comentarios de conformidad en el portal.') + "\"\n\n" +
        "Por favor ingrese al portal, consulte las observaciones y guarde las correcciones para que el proceso regrese automáticamente a evaluación. Esta notificación ha sido enviada únicamente a usted como Solicitante.";
    } 
    else if (tipo === 'PUBLICACION') {
      // Notificar únicamente al Solicitante
      var solicitanteEmail = getEmail(data.solicitanteId);
      if (solicitanteEmail) destinatarios.push(solicitanteEmail);

      asunto = "[Portal Procesos] ¡PUBLICACIÓN EXITOSA! Documento Oficializado - " + idNegocio;
      contenido = "Estimado/a " + (getName(data.solicitanteId) || 'Solicitante') + ",\n\n" +
        "¡Nos complace informarle que el documento asociado a su solicitud ha sido formalizado y publicado oficialmente!\n\n" +
        "- ID de Negocio: " + idNegocio + "\n" +
        "- Documento: " + (data.nombreDocumento || 'No especificado') + "\n" +
        "- Acuerdo / Acta de Junta Directiva: " + (data.jdDocumento || 'N/A') + "\n" +
        "- Bajas / Derogaciones de versión previa: " + (data.dadaDeBaja || 'N/A') + "\n\n" +
        "El documento ya se encuentra activo en el sistema institucional. Esta notificación de cierre exitoso se dirige únicamente a usted como Solicitante dueño del trámite.";
    }

    // Remoción de correos vacíos o duplicados para optimizar llamadas
    destinatarios = destinatarios.filter(function(email, index, self) {
      return email && self.indexOf(email) === index;
    });

    if (destinatarios.length > 0) {
      // Despacho de correo directo utilizando MailApp
      MailApp.sendEmail({
        to: destinatarios.join(","),
        subject: asunto,
        body: contenido
      });
      
      Logger.log("Notificación '" + tipo + "' enviada exitosamente a: " + destinatarios.join(", "));
      return {
        success: true,
        tipo: tipo,
        recipients: destinatarios,
        timestamp: new Date().toISOString()
      };
    } else {
      Logger.log("Notificación '" + tipo + "' omitida: No se encontraron destinatarios válidos.");
      return {
        success: false,
        error: "Sin destinatarios válidos."
      };
    }
  } catch (err) {
    Logger.log("Error al despachar notificación: " + err.toString());
    return {
      success: false,
      error: err.toString()
    };
  }
}
