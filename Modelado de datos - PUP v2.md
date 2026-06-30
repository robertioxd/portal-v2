### **Catálogo Maestro de Tablas de Base de Datos - Modelado de datos - PUP v2**

Este documento detalla el modelado de datos relacional para el **Portal de la Unidad de Procesos (PUP) v2** de Banco Integral. El esquema ha sido estructurado siguiendo buenas prácticas de normalización, permitiendo la trazabilidad completa de los flujos de gestión documental sin redundancia de datos.

---

### **Nomenclatura de Páginas de la Aplicación**

* **P1**: Seguimiento de Solicitudes - Solicitante ("Mis Solicitudes (Seguimiento)")
* **P2**: Ingreso de Solicitud - Solicitante ("Ingreso de Solicitud Interna" - Formulario inicial)
* **P3**: Detalles de la Solicitud - Solicitante
* **P4**: Solicitudes a Asignar - Coordinadora
* **P5**: Consulta de Detalles de Solicitud - Coordinadora ("Habilitar Edición / Asignar")
* **P6**: Solicitudes de Documentos Publicados - Coordinadora ("Validación a la izquierda")
* **P7**: Estado de Solicitudes - Analista ("Vista general de analistas")
* **P8**: Solicitudes Finalizadas - Analista ("Listado histórico")
* **P9**: Edición de la Solicitud - Analista ("Habilitar Edición / Cambiar Estado")
* **P10**: Ingreso de Solicitud Interna - Analista ("Gestión y preparación de documentos")
* **P11**: Inicio - Portal de Roles
* **P12**: Login page

---

#### **Pestaña 1: DimGerencias**

Almacena la estructura organizativa de las Gerencias Generales de Banco Integral.

| Nombre del campo/columna | Tipo de dato | Clave | Descripción |
| :--- | :--- | :--- | :--- |
| **ID_Gerencia** | INT | PK | Identificador único incremental y correlativo de la gerencia. |
| **NombreGerencia** | VARCHAR(100) | - | Nombre oficial de la división (Ej: `'GERENCIA DE TRANSFORMACION'`). En la UI, se visualiza en el campo inhabilitado **Gerencia Solicitante** de **P2**, en el campo **Gerencia** de **P3**, en el campo **Gerencia** de **P5**, y en **P10** como filtro y dato informativo de la solicitud seleccionada en el encabezado. |
| **CorreoGerente** | VARCHAR(120) | - | Dirección de correo electrónico institucional del gerente general. No se muestra directamente en las páginas de la UI, sino que se utiliza en el backend para el envío de notificaciones automáticas y flujos de aprobación. |

---

#### **Pestaña 2: DimAreas**

Almacena la estructura interna de los Departamentos o Áreas y su dependencia directa de una Gerencia.

| Nombre del campo/columna | Tipo de dato | Clave | Descripción |
| :--- | :--- | :--- | :--- |
| **ID_Area** | INT | PK | Identificador único incremental y correlativo del departamento o área. |
| **NombreArea** | VARCHAR(100) | - | Nombre oficial de la unidad (Ej: `'UNIDAD DE PROCESOS'`). En la UI, se visualiza en el campo inhabilitado **Área Solicitante** de **P2**, en el campo **Área / Departamento** de **P3**, en el campo **Área / Departamento** de **P5**, y se emplea en la sección superior de filtros en **P10**. |
| **fk_ID_Gerencia** | INT | FK | Relación con la llave primaria de la tabla **DimGerencias.ID_Gerencia**. Define a qué gerencia reporta jerárquicamente esta área para poblar los campos del usuario en el frontend. |

---

#### **Pestaña 3: DimUsuarios**

Registra los colaboradores autorizados para interactuar con el sistema de la Unidad de Procesos y administra el Control de Acceso Basado en Roles (RBAC).

| Nombre del campo/columna | Tipo de dato | Clave | Descripción |
| :--- | :--- | :--- | :--- |
| **ID_Usuario** | INT | PK | Identificador numérico único del colaborador. Se utiliza internamente para la trazabilidad y la relación de hechos. |
| **NombreUsuario** | VARCHAR(150) | - | Nombre completo del colaborador. En la UI, se muestra en la cabecera superior del portal en todas las páginas indicando el usuario con sesión activa, y en los campos **Nombre del Solicitante** o en la asignación de **Analista Responsable** en **P3**, **P5** y **P9**. |
| **CorreoUsuario** | VARCHAR(120) | UK | Dirección de correo institucional única del colaborador. En la UI, se utiliza en el input de **Correo Electrónico** en **P12** para autenticar al usuario y cargar su rol autorizado, y se muestra de forma informativa en **P3**, **P5** y **P9** en el campo **Correo Electrónico Solicitante**. |
| **Rol** | ENUM('SOLICITANTE', 'ANALISTA', 'COORDINADORA', 'ADMIN') | - | Tipo de permisos de control de acceso. Determina qué dashboard se renderiza en el portal y controla los botones de cambio de vista en **P11**. |
| **fk_ID_Area** | INT | FK | Relación con la llave primaria de la tabla **DimAreas.ID_Area**. Al iniciar sesión, se utiliza esta relación para derivar el área y gerencia correspondientes al usuario para pre-poblar los campos de procedencia en las nuevas solicitudes. |

---

#### **Pestaña 4: FactSolicitudes**

Representa la tabla de hechos relacional que concentra todos los requerimientos internos, estados y controles de calidad de la Unidad de Procesos.

| Nombre del campo/columna | Tipo de dato | Clave | Descripción |
| :--- | :--- | :--- | :--- |
| **UniqueID** | VARCHAR(50) | PK | Código único compuesto para identificar de forma unívoca la iteración específica de la solicitud (Ej: `UP-B9372-1` para la versión inicial, `UP-B9372-2` para un reingreso corregido). Se muestra en el pie de página de datos como **ID interno** en **P3**, **P5** y **P9**. |
| **ID_Solicitud** | VARCHAR(30) | UK | Identificador de negocio aleatorio corto que agrupa todas las versiones de una solicitud (Ej: `UP-B9372`). Se muestra en la bandeja de seguimiento de solicitudes en **P1**, **P4**, **P6**, **P7**, **P8**, **P10** y en la cabecera de las páginas de detalles (**P3**, **P5**, **P9**) como **Ref: ID_Solicitud**. |
| **fk_ID_UsuarioSolicitante** | INT | FK | Relación con la llave primaria **DimUsuarios.ID_Usuario** para identificar al creador de la solicitud. Permite desplegar dinámicamente los datos de contacto y pertenencia del solicitante. |
| **Prioridad** | ENUM('BAJA', 'MEDIA', 'ALTA') | - | Grado de urgencia operacional del requerimiento. Se selecciona mediante el menú desplegable obligatorio **\* Prioridad de la Solicitud** (con opciones: `'BAJA'`, `'MEDIA'` y `'ALTA'`) en **P2** y se muestra en las páginas de detalles (**P3**, **P5**, **P9**). |
| **ClasificacionSolicitud** | ENUM('ACTUALIZACIÓN DE DOCUMENTO', 'ACTUALIZACIÓN DE PLAN ANUAL', 'APOYO A INICIATIVA', 'CREACIÓN DE NUEVO DOCUMENTO', 'DOCUMENTOS PARA REGULADORES') | - | Clasificación seleccionada por el usuario que controla dinámicamente las variaciones de campos en la interfaz. Se edita en el dropdown **\* Clasificación de Solicitud** en **P2**, se muestra en el campo homónimo en **P3**, **P5** y **P9**, y actúa como criterio de filtro en las bandejas (**P1**, **P4**, **P7**, **P8**, **P10**). |
| **DetalleSolicitud** | VARCHAR(100) | - | Sub-detalle técnico condicionado a la clasificación. Se edita en el desplegable dinámico **Detalle Específico** en **P2**, y se muestra en **Detalle del Soporte** en **P3**, **P5** y **P9**. |
| **NombreDocumento** | VARCHAR(255) | - | Título descriptivo oficial del documento regulatorio. Se edita en el campo de texto **\* Nombre del Documento...** (no visible para iniciativas) en **P2**, se muestra en **Título de Documento / Objeto de Análisis** en **P3**, **P5** y **P9**, y se muestra como dato de la solicitud seleccionada en la tabla superior en **P10**. |
| **NombreIniciativa** | VARCHAR(255) | - | Nombre de la iniciativa institucional que impulsa el cambio. Se ingresa en el campo **\* Nombre de su Iniciativa Institucional** (solo visible si clasificación es `'APOYO A INICIATIVA'`) en **P2** y se muestra en **Nombre de la Iniciativa / Campaña** en **P3**, **P5** y **P9**. |
| **ReferenciaExterna** | VARCHAR(50) | - | Identificador de expediente u oficio generado por entes reguladores externos. Se edita en el campo **\* Referencia de Solicitud Externa** (solo visible si clasificación es `'DOCUMENTOS PARA REGULADORES'`) en **P2**. |
| **DescripcionIniciativa** | TEXT | - | Texto detallado que describe el alcance, los objetivos o justificación del requerimiento. Se edita en el área de texto **\* Descripción detallada del alcance...** (no visible para reguladores) en **P2**, y se muestra en **Descripción o Justificación de la Iniciativa** en **P3**, **P5** y **P9**. |
| **TipoDocumento** | ENUM('01-CARACTERIZACION DE MACROPROCESO', '02-CODIGO', '03-REGLAMENTO', '04-NORMA', '05-POLITICA', '06-MANUAL', '07-PROCEDIMIENTO', '08-GUIA', '09-ORGANIGRAMAS') | - | Formato regulatorio del documento técnico. Se selecciona en el desplegable obligatorio **\* Tipo de documento** en **P2**, se muestra en **Tipo Documento** en **P3**, **P5** y **P9**, y en **P10** como dato informativo precargado de la solicitud técnica seleccionada. |
| **CodigoDocumento** | VARCHAR(20) | - | Código de calidad del documento regulatorio (Ej: `'MGC'`, `'SOP'`). Se ingresa en el campo **Código Documento** en **P10**, y se visualiza en **Nomenclatura o Categoría de Proceso** en **P3**, **P5** y **P9**. |
| **VersionDocumento** | VARCHAR(10) | - | Versión del documento que se está publicando (Ej: `'V01'`, `'V02'`). Se ingresa en el campo **Versión Documento** en **P10**, y se visualiza en la sección de nomenclatura en **P3**, **P5** y **P9**. |
| **EstadoSolicitud** | ENUM('PENDIENTE', 'ASIGNADO', 'EN_PROCESO', 'EN_REVISION', 'FINALIZADO', 'PUBLICACION_PENDIENTE', 'PUBLICADO', 'DETENIDO') | - | Estado en el flujo de trabajo. Se muestra en las bandejas del Solicitante (**P1**), Coordinadora (**P4**, **P6**) y Analista (**P7**, **P8**, **P10**). Se modifica por el Analista en el dropdown **Estado de la Solicitud** del panel lateral en **P9** o de forma implícita según transiciones de negocio. |
| **fk_ID_AnalistaAsignado** | INT | FK | Relación con la llave primaria **DimUsuarios.ID_Usuario** para asociar el analista encargado. Se modifica por la Coordinadora en el desplegable **\* Asignar Analista** en **P5**. |
| **PublicacionCorrecta** | ENUM('SI', 'NO') | - | Indica el veredicto de conformidad de la Coordinadora. Se ingresa por la Coordinadora en el desplegable **\* ¿Solicitud Correcta?** del panel lateral de revisión en **P5**. |
| **ComentarioSolicitante** | TEXT | - | Comentarios adicionales o justificación cargados por el solicitante. Se ingresa en **Información o Comentarios adicionales...** en **P2**, y se visualiza en **Comentarios del Solicitante o Justificación** en **P3**, **P5** y **P9**. |
| **ComentarioAnalista** | TEXT | - | Bitácora técnica cargada por el analista responsable. Se ingresa en **Comentario de Soporte Técnico** en **P9** (o en **P10** al preparar la publicación), y se muestra en **Certificación del Analista de Unidad de Procesos** en **P3**, **P5** y **P9**. |
| **ComentarioCoordinador** | TEXT | - | Bitácora o causales de rechazo de la coordinadora. Se ingresa en el panel de la Coordinadora -> **Comentarios del Revisor** en **P5** y en **P6**. Si el estado es `'DETENIDO'`, se despliega en una caja informativa rosa con icono de advertencia en la parte superior de **P2** para guiar la corrección del solicitante. |
| **LinkGestionDocumental** | VARCHAR(1000) | - | Enlace permanente al PDF maestro en el repositorio central de documentos. Se ingresa en **Link de Gestión Documental** en **P10**, y se muestra en **Link de Gestión Documental** como enlace rico interactivo en **P3**, **P5** y **P9**. |
| **LinkUPS** | VARCHAR(1000) | - | Enlace de auditoría al caso en el gestor de workflow interno. Se ingresa en **Link UPS** en **P10**, y se muestra en **Link UPS (Workflow Interno)** en **P3**, **P5** y **P9**. |
| **JD_Documento** | ENUM('SI', 'NO', 'N/A') | - | Indica si cuenta con visto bueno del Comité de Junta Directiva. Se edita en el dropdown **JD Documento** (Default `'N/A'`) en **P10**. |
| **DadaDeBaja** | ENUM('SI', 'NO', 'N/A') | - | Tratamiento aplicado a la versión anterior del archivo en el repositorio. Se edita en el dropdown **Dada de Baja** (opciones: `'Sí'`, `'No'`, `'No aplica'`) en **P10**. |
| **FechaCreacion** | DATE en formato dd/mm/yy | - | Fecha y hora en la que la solicitud fue registrada por primera vez. Se muestra en las bandejas del portal (**P1**, **P4**, **P7**, **P8**) y en las páginas de detalles (**P3**, **P5**, **P9**) en el campo **Fecha de Creación**. |
| **FechaModificacion** | DATE en formato dd/mm/yy | - | Fecha de última alteración de estado o campos. Se visualiza en las tablas del dashboard (**P1**, **P4**, **P7**, **P8**) en la columna de **Fechas** (Modif:) y en las páginas de detalles (**P3**, **P5**, **P9**) en el banner de estado (**Última actualización registrada**). |
| **FechaAutorizacion** | DATE en formato dd/mm/yy | - | Fecha de visto bueno técnico por parte del analista de soporte. Se ingresa en el input **Fecha Autorización** en **P10**. |
| **FechaPublicacion** | DATE en formato dd/mm/yy | - | Fecha de incorporación oficial al portal corporativo. Se ingresa en el input **Fecha Publicación** en **P10**. |

---

### **Asociación y Mapeo Bidireccional de Campos UI vs. Base de Datos**

Esta tabla define la correspondencia bidireccional para los campos del modelo de datos que no se almacenan como texto directo en la base de datos (por ejemplo, identificadores o claves foráneas), sino que se traducen en la UI a nombres o etiquetas legibles para el usuario, o viceversa (traducción de una selección a un ID de base de datos).

| Pagina | Campo_UI | Tabla_BD | Campo_BD |
| :--- | :--- | :--- | :--- |
| **P1** | Analista de Calidad (Nombre del Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P1** | Mis Solicitudes (Filtro por solicitante activo) | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P2** | Gerencia Solicitante (Nombre de la Gerencia) | DimAreas | fk_ID_Gerencia |
| **P2** | Área Solicitante (Nombre del Área) | DimUsuarios | fk_ID_Area |
| **P3** | Nombre del Solicitante | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P3** | Correo Electrónico Solicitante | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P3** | Gerencia (Nombre de la Gerencia) | DimAreas | fk_ID_Gerencia |
| **P3** | Área / Departamento (Nombre del Área) | DimUsuarios | fk_ID_Area |
| **P3** | Analista Responsable (Nombre del Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P4** | Analista (Nombre del Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P5** | Nombre del Solicitante | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P5** | Correo Electrónico Solicitante | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P5** | Gerencia (Nombre de la Gerencia) | DimAreas | fk_ID_Gerencia |
| **P5** | Área / Departamento (Nombre del Área) | DimUsuarios | fk_ID_Area |
| **P5** | \* Asignar Analista (Dropdown de selección de analistas) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P7** | Analista (Nombre del Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P8** | Analista (Nombre del Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P9** | Nombre del Solicitante | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P9** | Correo Electrónico Solicitante | FactSolicitudes | fk_ID_UsuarioSolicitante |
| **P9** | Gerencia (Nombre de la Gerencia) | DimAreas | fk_ID_Gerencia |
| **P9** | Área / Departamento (Nombre del Área) | DimUsuarios | fk_ID_Area |
| **P9** | Analista Responsable (Nombre del Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P10** | Gerencia (Filtro / Celda de Gerencia) | DimAreas | fk_ID_Gerencia |
| **P10** | Área (Filtro / Celda de Área) | DimUsuarios | fk_ID_Area |
| **P10** | Analista (Filtro / Celda de Analista) | FactSolicitudes | fk_ID_AnalistaAsignado |
| **P12** | Correo Electrónico (Input de Login / Autenticación) | DimUsuarios | CorreoUsuario |

