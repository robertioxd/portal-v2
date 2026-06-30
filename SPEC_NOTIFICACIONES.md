# Especificación Técnica: Sistema de Notificaciones por Correo

Este documento define la especificación técnica, el diseño de arquitectura y las reglas de negocio implementadas para el sistema simulado de notificaciones por correo de la **Unidad de Procesos de Banco Integral**.

---

## 1. Objetivo

Implementar un flujo de alertas electrónicas automatizado que notifique a los actores correctos en cada fase del ciclo de vida de una solicitud técnica, evitando la sobrecarga de correos no deseados y cumpliendo estrictamente con los roles de seguridad y responsabilidades institucionales.

### Historias de Usuario / Flujo de Notificaciones

1. **Fase de Registro o Reingreso de Solicitud:**
   - **Evento:** Un solicitante registra una nueva solicitud técnica o corrige una solicitud detenida y la vuelve a enviar.
   - **Destinatario:** **Únicamente a la Coordinación**.
   - **Propósito:** Alertar al equipo coordinador para que realice la revisión inicial y asigne un analista técnico de forma ágil.

2. **Fase de Asignación de Analista:**
   - **Evento:** La Coordinación asigna un analista técnico a la solicitud.
   - **Destinatarios:** **Tanto al Solicitante como al Analista Asignado** de forma conjunta.
   - **Propósito:** Informar al solicitante quién gestionará su iniciativa y alertar al analista técnico asignado sobre su nueva asignación de trabajo.

3. **Fase de Detención (Revisión No Conforme):**
   - **Evento:** La Coordinación marca una solicitud como "Detenido" debido a no conformidades observadas.
   - **Destinatario:** **Únicamente al Solicitante**.
   - **Propósito:** Informar al dueño de la iniciativa sobre las observaciones de calidad preliminares para que aplique correcciones inmediatas.

4. **Fase de Publicación Oficial (Cierre Exitoso):**
   - **Evento:** La Coordinación aprueba y publica el documento oficial de procesos (estado "Publicado").
   - **Destinatario:** **Únicamente al Solicitante**.
   - **Propósito:** Enviar la confirmación de cierre exitoso con los detalles del acuerdo de Junta Directiva y bajas de versiones previas.

---

## 2. Pila Tecnológica

- **Frontend:** React 18+, Vite, TypeScript, Tailwind CSS, Lucide React (Iconografía).
- **Backend (Full-stack):** Express, Google Sheets API v4 (Integración persistente), multer (Carga de adjuntos).
- **Persistencia Local / Fallback offline:** LocalStorage en frontend (`bi_notifications_log` y `bi_solicitudes_log`).

---

## 3. Comandos de Ejecución

- **Modo de Desarrollo (Dev):** `npm run dev`
- **Construcción para Producción (Build):** `npm run build`
- **Verificación de Tipos y Linting:** `npm run lint`

---

## 4. Estructura del Proyecto Afectada

```text
/
├── server.ts                       # Backend Express: lógica central, orquestación y envío de notificaciones por API.
├── src/
│   ├── App.tsx                     # Componente raíz: sincronización de notificaciones y renderizado de interfaces.
│   ├── types.ts                    # Declaraciones de tipos compartidos (Solicitud, Usuario, Roles).
│   ├── services/
│   │   └── api.ts                  # Capa de API: llamadas a endpoints de backend y simulaciones offline de despacho de alertas.
│   └── components/
│       ├── Header.tsx              # Encabezado principal con botón dinámico de "Campana" de notificaciones.
│       └── NotificationsPanel.tsx  # Modal de visualización del historial de correos enviados con filtros detallados.
```

---

## 5. Estilo de Código y Patrón de Notificaciones

Las notificaciones utilizan un sistema unificado con una interfaz estricta en TypeScript. Cada alerta se despacha registrando los destinatarios específicos y formateando un cuerpo de correo electrónico con un diseño estructurado.

### Declaración de Interfaces (`src/types.ts` & `server.ts`)

```typescript
export interface NotificationEntry {
  id: string;          // Identificador único (NOTIF-XXXXXXXX)
  idNegocio: string;   // ID del trámite de Banco Integral (ej: INI-2026-005)
  uniqueId: string;    // ID de fila o registro físico
  tipo: 'REGISTRO' | 'ASIGNACION' | 'RECHAZO_DETENIDO' | 'PUBLICACION';
  destinatarios: string[]; // Correos destino correspondientes
  asunto: string;      // Asunto del correo electrónico
  contenido: string;   // Cuerpo estructurado del mensaje en texto plano
  fecha: string;       // Timestamp ISO de envío
}
```

### Ejemplo de Lógica de Despacho Centralizado (`server.ts`)

```typescript
async function sendNotification(
  token: string,
  idNegocio: string,
  uniqueId: string,
  tipo: 'REGISTRO' | 'ASIGNACION' | 'RECHAZO_DETENIDO' | 'PUBLICACION',
  data: {
    prioridad?: string;
    solicitanteId?: string;
    analistaId?: string;
    nombreDocumento?: string;
    comentario?: string;
    jdDocumento?: string;
    dadaDeBaja?: string;
  }
) {
  // 1. Obtener lista de usuarios desde DimUsuarios en Google Sheets o Fallback.
  // 2. Resolver destinatarios basados en el Tipo de Notificación:
  //    - 'REGISTRO': Filtra coordinadores únicamente.
  //    - 'ASIGNACION': Solicitante + Analista asignado.
  //    - 'RECHAZO_DETENIDO': Solicitante únicamente.
  //    - 'PUBLICACION': Solicitante únicamente.
  // 3. Formatear Asunto y Contenido del correo de manera legible y formal.
  // 4. Registrar en el log en memoria para auditoría en tiempo real.
}
```

---

## 6. Estrategia de Pruebas

- **Prueba Unitaria y Manual de Despacho:** Realizar una solicitud como "Solicitante". Verificar mediante el **Panel de Notificaciones** que únicamente el correo de los Coordinadores haya sido registrado en el log.
- **Prueba de Asignación:** Como Coordinadora, asignar un analista a una solicitud pendiente. Verificar que se genere un correo conjunto dirigido al Solicitante y al Analista.
- **Prueba de Calidad / Observaciones:** Como Coordinadora, rechazar un documento marcándolo como "No conforme" y agregando un comentario. Verificar que se envíe un correo detallando la no conformidad únicamente al correo del Solicitante.
- **Prueba de Publicación:** Completar el flujo de aprobación y publicar el documento. Confirmar la notificación única de oficialización al Solicitante.

---

## 7. Límites y Fronteras de Seguridad

- **Siempre hacer:**
  - Validar que los correos electrónicos tengan una estructura válida antes de agregarlos como destinatarios.
  - Asegurar que la prioridad y el identificador de negocio estén debidamente asociados en cada correo.
  - Mantener sincronizadas las alertas tanto en modo online (servidor con Google Sheets) como en modo offline (simulación en localStorage).

- **Consultar primero:**
  - Agregar nuevos roles que requieran recibir copias de las alertas (ej. Auditores, Gerencia de Procesos).
  - Cambiar el diseño del formato de correos corporativos.

- **Nunca hacer:**
  - Enviar correos masivos a todos los usuarios del sistema sin importar su rol.
  - Exponer contraseñas, secretos de API o tokens de OAuth en el cuerpo o logs de las notificaciones públicas.

---

## 8. Criterios de Aceptación (Éxito)

- **Criterio 1:** Al registrar una nueva solicitud, se genera un registro en el log de correos dirigido **exclusivamente** a los correos con rol `COORDINADORA`.
- **Criterio 2:** Al realizar la asignación de analista en la pantalla de revisión de Coordinador/a, se genera un registro dirigido **exclusivamente** al `solicitante` y al `analista` asignado.
- **Criterio 3:** Al marcar la solicitud como "Detenido" o al publicarla con estado "Publicado", el sistema genera un registro de correo dirigido **exclusivamente** al `solicitante` (dueño de la iniciativa).
- **Criterio 4:** El usuario puede visualizar de manera interactiva el correo enviado en tiempo real presionando la campana en el Header, permitiéndole filtrar por tipo de alerta para auditar el cumplimiento de la regla de negocio.
