/**
 * PORTAL DE LA UNIDAD DE PROCESOS - BANCO INTEGRAL
 * backend de Control de Acceso y Roles (RBAC) en Google Apps Script (GAS)
 * Archivo: Auth.gs
 * 
 * Este archivo contiene la lógica de verificación de identidad corporativa
 * y resolución de roles utilizando la sesión activa de Google Workspace.
 */

/**
 * Verifica la identidad del usuario actual mediante la sesión activa de Google,
 * consulta sus permisos en DimUsuarios y resuelve su área y gerencia.
 * 
 * @return {Object} Objeto de perfil completo del usuario autenticado.
 */
function verifyAuthGAS() {
  var activeUserEmail = "";
  try {
    activeUserEmail = Session.getActiveUser().getEmail();
  } catch (e) {
    throw new Error("Error de seguridad: No se pudo verificar la sesión activa de Google. Asegúrese de otorgar los permisos requeridos.");
  }

  if (!activeUserEmail) {
    throw new Error("Acceso Denegado: Sesión no identificada. Debe iniciar sesión en su cuenta institucional de Banco Integral.");
  }

  // Cargar catálogos estáticos optimizados con caché
  var catalogs;
  try {
    catalogs = getCachedCatalogs();
  } catch (e) {
    // Caída segura en caso de que falle getCachedCatalogs() o no esté definida
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var shGerencias = ss.getSheetByName("DimGerencias");
    var shAreas = ss.getSheetByName("DimAreas");
    var shUsuarios = ss.getSheetByName("DimUsuarios");
    
    if (!shGerencias || !shAreas || !shUsuarios) {
      throw new Error("Error de Integridad: No se encontraron las hojas maestras de usuarios en el Google Sheet.");
    }
    
    catalogs = {
      gerencias: mapRowsToObjects(shGerencias.getDataRange().getValues()),
      areas: mapRowsToObjects(shAreas.getDataRange().getValues()),
      usuarios: mapRowsToObjects(shUsuarios.getDataRange().getValues())
    };
  }

  // Buscar coincidencia de correo (ignorando mayúsculas/minúsculas)
  var matchedUser = catalogs.usuarios.find(function(u) {
    return u.CorreoUsuario && u.CorreoUsuario.toLowerCase() === activeUserEmail.toLowerCase();
  });

  if (!matchedUser) {
    throw new Error("Acceso Denegado: '" + activeUserEmail + "' no figura como usuario institucional en la pestaña DimUsuarios. Comuníquese con la Unidad de Procesos o TI para registrar su acceso.");
  }

  // Verificar si el usuario está activo (en caso de que exista una columna de Estado de usuario o similar)
  // Si existe la columna 'Estado' y está como 'INACTIVO' o similar
  if (matchedUser.Estado && (matchedUser.Estado.toUpperCase() === 'INACTIVO' || matchedUser.Estado.toUpperCase() === 'BAJA')) {
    throw new Error("Acceso Denegado: El usuario institucional '" + activeUserEmail + "' se encuentra inactivo. Comuníquese con el administrador del sistema.");
  }

  // Resolver Jerarquía: Área y Gerencia
  var userArea = catalogs.areas.find(function(a) {
    return String(a.ID_Area) === String(matchedUser.fk_ID_Area);
  });

  var areaName = "UNIDAD DE PROCESOS";
  var gerenciaName = "GERENCIA DE TRANSFORMACION";

  if (userArea) {
    areaName = userArea.NombreArea;
    var userGerencia = catalogs.gerencias.find(function(g) {
      return String(g.ID_Gerencia) === String(userArea.fk_ID_Gerencia);
    });
    if (userGerencia) {
      gerenciaName = userGerencia.NombreGerencia;
    }
  }

  // Retornar estructura idéntica de sesión que el cliente React de Banco Integral espera
  return {
    id: String(matchedUser.ID_Usuario),
    name: matchedUser.NombreUsuario,
    email: matchedUser.CorreoUsuario,
    role: matchedUser.Rol, // 'SOLICITANTE', 'COORDINADORA', 'ANALISTA'
    areaId: String(matchedUser.fk_ID_Area),
    area: areaName,
    gerencia: gerenciaName
  };
}
