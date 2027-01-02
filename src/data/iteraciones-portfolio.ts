// ─────────────────────────────────────────────────────────────────────────────
// Iteraciones - Portfolio (codebymike.net / dev-portfolio)
// Tablero XP derivado del historial REAL de GitHub (mikerb95/dev-portfolio).
// Mismo formato que src/data/iteraciones.ts (DobleYo); se inyecta como props
// en <IteracionesBoard> para reutilizar el mismo motor de render sin duplicar
// lógica (ver docs/plan-documentacion.md).
//
// El "par" refleja la programación en pareja humano–IA: Mike (@mikerb95)
// conduce las decisiones de diseño y un agente de IA actúa como navegador.
// ─────────────────────────────────────────────────────────────────────────────

import type { Par, Columna, Iteracion } from './iteraciones'

export const REPO = 'https://github.com/mikerb95/dev-portfolio'

export const PARES: Record<string, Par> = {
  MR: { nombre: 'Mike Rodríguez', rol: 'Conductor (humano)', color: '#3a2618' },
  FB: { nombre: 'Claude Fable 5', rol: 'Navegador (IA)', color: '#00838f' },
  OP: { nombre: 'Claude Opus', rol: 'Navegador (IA)', color: '#5319e7' },
  SN: { nombre: 'Claude Sonnet', rol: 'Navegador (IA)', color: '#1f6feb' },
}

export const COLUMNAS: Columna[] = [
  { id: 'cola', nombre: 'Cola (pendiente)', color: '#9aa0a6' },
  { id: 'iteracion', nombre: 'Planeada', color: '#5319e7' },
  { id: 'desarrollo', nombre: 'En desarrollo', color: '#2a6f97' },
  { id: 'aceptacion', nombre: 'En aceptación', color: '#c9893d' },
  { id: 'aceptada', nombre: 'Aceptada', color: '#2e7d5b' },
]

const ok = (texto: string) => ({ texto, estado: 'pass' as const })
const pend = (texto: string) => ({ texto, estado: 'pend' as const })

export const ITERACIONES: Iteracion[] = [
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-fundacion',
    fase: 'Fase 1 · Fundación',
    nombre: 'Bootstrap del portfolio: Astro, auth y CRM base',
    rango: '26 abr 2026',
    ghSince: '2026-04-26',
    ghUntil: '2026-04-27',
    commits: 80,
    resumen:
      'Scaffold inicial en un único sprint intensivo: proyecto Astro con Tailwind, esquema Drizzle/SQLite, autenticación y control de acceso a /admin, y las primeras páginas del CRM (proyectos, clientes, mensajes, finanzas).',
    historias: [
      {
        id: 'PF-F-01', titulo: 'Como visitante, quiero ver el portfolio público con proyectos reales para evaluar el trabajo de Mike',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-04-26', tags: ['astro', 'público', 'fase-1'],
        dod: [
          ok('BaseLayout, Navbar, Footer y la página principal con hero, proyectos y proceso quedan operativos.'),
          ok('ProjectCard consume datos reales de GitHub vía API de repos.'),
          ok('Tailwind CSS v4 configurado con paleta y tipografía del sitio.'),
        ],
      },
      {
        id: 'PF-F-02', titulo: 'Como administrador, quiero autenticarme y que solo yo pueda entrar a /admin',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-04-26', tags: ['auth', 'seguridad', 'fase-1'],
        dod: [
          ok('Middleware de Astro protege todas las rutas /admin y /api/admin.'),
          ok('Auth.js con proveedor GitHub y allowlist de logins permitidos.'),
          ok('Base de datos Drizzle + libSQL con el esquema inicial de clients/projects/messages/finances.'),
        ],
      },
      {
        id: 'PF-F-03', titulo: 'Como administrador, quiero un dashboard con KPIs y gestión de proyectos, clientes y finanzas',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-04-26', tags: ['crm', 'dashboard', 'fase-1'],
        dod: [
          ok('Dashboard admin con KPIs de proyectos, mensajes, clientes y finanzas.'),
          ok('Sidebar de navegación agrupada y FinanceTable/MessagesList funcionales.'),
          ok('Formulario de contacto público con validación y persistencia de mensajes.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-crm-auth',
    fase: 'Fase 2 · CRM y auth',
    nombre: 'Backups, GitHub OAuth y rediseño del CRM',
    rango: '20 may 2026',
    ghSince: '2026-05-20',
    ghUntil: '2026-05-21',
    commits: 21,
    resumen:
      'Se reemplaza el login por credenciales con GitHub OAuth, se añade respaldo automático a Blob storage vía cron de Vercel, y se rediseñan a fondo dashboard, sidebar, contacto y certificaciones. Primer borrador de requerimientos funcionales y user stories.',
    historias: [
      {
        id: 'PF-CA-01', titulo: 'Como administrador, quiero backups automáticos de la base de datos para no perder información',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-05-20', tags: ['backups', 'cron', 'fase-2'],
        dod: [
          ok('API de backups sube snapshots a Vercel Blob mediante cron programado.'),
          ok('Página /admin/backup lista y permite crear backups manualmente.'),
        ],
      },
      {
        id: 'PF-CA-02', titulo: 'Como administrador, quiero iniciar sesión con GitHub en vez de usuario/contraseña',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-05-20', tags: ['auth', 'oauth', 'fase-2'],
        dod: [ok('Proveedor Credentials reemplazado por GitHub Provider en Auth.js.')],
      },
      {
        id: 'PF-CA-03', titulo: 'Como administrador, quiero un dashboard, sidebar y páginas de certificaciones con mejor UX',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-05-20', tags: ['ui', 'certificaciones', 'fase-2'],
        dod: [
          ok('Dashboard, Sidebar, AdminLayout y contacto rediseñados con mejor jerarquía visual.'),
          ok('CertCard y la página de certificaciones muestran estado (vigente/expirada) correctamente.'),
        ],
      },
      {
        id: 'PF-CA-04', titulo: 'Como stakeholder académico, quiero documentación de requerimientos funcionales y user stories',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-05-20', tags: ['documentación', 'fase-2'],
        dod: [
          ok('Documento de requerimientos funcionales para gestión de proyectos y clientes.'),
          ok('User stories de visitantes públicos y funcionalidades de administrador.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-observabilidad',
    fase: 'Fase 3 · Observabilidad',
    nombre: 'Monitoreo, encriptación de variables, dominios y presentaciones',
    rango: '8 – 30 jun 2026',
    ghSince: '2026-06-08',
    ghUntil: '2026-06-30',
    commits: 104,
    resumen:
      'Sprint de infraestructura interna: monitoreo activo de servicios con checks periódicos, cifrado de variables de entorno sensibles por proyecto, gestión de dominios/DNS, seguimiento CRM (pipeline de oportunidades), briefings de cliente y un módulo de presentaciones (slides) con control remoto.',
    historias: [
      {
        id: 'PF-OB-01', titulo: 'Como administrador, quiero monitorear la salud de mis servicios en producción',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-06-20', tags: ['monitoreo', 'fase-3'],
        dod: [
          ok('Esquema monitors/monitor_checks/monitor_incidents con checks HTTP periódicos.'),
          ok('Página /admin/monitors con estado, latencia e incidentes por monitor.'),
          ok('13 commits dedicados a monitoreo durante la iteración.'),
        ],
      },
      {
        id: 'PF-OB-02', titulo: 'Como administrador, quiero que las variables de entorno de mis proyectos estén cifradas',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-06-15', tags: ['seguridad', 'cripto', 'fase-3'],
        dod: [
          ok('Utilidades de cifrado/descifrado (crypto.ts) para project_env_vars.'),
          ok('Revelado de secretos on-demand vía fetch, sin exponerlos en el HTML inicial.'),
        ],
      },
      {
        id: 'PF-OB-03', titulo: 'Como administrador, quiero gestionar dominios y ver su estado DNS/SSL',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-06-25', tags: ['dominios', 'fase-3'],
        dod: [ok('Página /admin/domains con verificación de dominios (8 commits del periodo).')],
      },
      {
        id: 'PF-OB-04', titulo: 'Como administrador, quiero un pipeline de seguimiento comercial (leads → propuesta → cierre) y briefings de cliente',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-06-22', tags: ['crm', 'seguimiento', 'fase-3'],
        dod: [
          ok('Página /admin/seguimiento con tablero de interacciones por proyecto.'),
          ok('Módulo de briefings con formulario e ítems asociados.'),
        ],
      },
      {
        id: 'PF-OB-05', titulo: 'Como administrador, quiero presentar slides a clientes con control remoto',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-06-28', tags: ['slides', 'fase-3'],
        dod: [
          ok('presentations/presentation_slides con reveal.js.'),
          ok('Vistas /admin/slides/[id]/present y /control sincronizadas (8 commits).'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-vitrina-seo',
    fase: 'Fase 4 · Vitrina y SEO',
    nombre: 'Vitrina pública, status page, EKG y capa técnica de SEO',
    rango: '1 – 5 jul 2026',
    ghSince: '2026-07-01',
    ghUntil: '2026-07-06',
    commits: 126,
    resumen:
      'Se abre el portfolio hacia afuera: página pública de estado (/status) con latencia en tiempo real y animación EKG, sección de notas técnicas, mock de herramientas, y una capa SEO completa (JSON-LD, breadcrumbs, RSS, IndexNow, manifest, OG images).',
    historias: [
      {
        id: 'PF-VS-01', titulo: 'Como visitante, quiero ver el estado en vivo de los servicios (uptime, incidentes, latencia)',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-05', tags: ['status', 'público', 'fase-4'],
        dod: [
          ok('/status muestra uptime global de 30 días e incidentes activos.'),
          ok('Animación EKG con latencia p95 en tiempo real por monitor (13 commits de status).'),
          ok('API de latencia expone último estado y hora de chequeo por monitor.'),
        ],
      },
      {
        id: 'PF-VS-02', titulo: 'Como visitante, quiero que el sitio sea indexable y compartible (SEO técnico completo)',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-05', tags: ['seo', 'fase-4'],
        dod: [
          ok('JSON-LD y breadcrumbs estructurados en páginas de proyecto.'),
          ok('Feed RSS y notificación IndexNow a buscadores en cada publicación (8 commits de IndexNow).'),
          ok('Web app manifest y apple-touch-icon para instalación como PWA.'),
        ],
      },
      {
        id: 'PF-VS-03', titulo: 'Como visitante, quiero una vitrina pública de herramientas y notas técnicas del stack',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-04', tags: ['vitrina', 'notas', 'fase-4'],
        dod: [
          ok('Secciones /tools y /notes publicadas con 5 artículos técnicos iniciales.'),
          ok('OG images generadas dinámicamente para cada nota/proyecto.'),
        ],
      },
      {
        id: 'PF-VS-04', titulo: 'Como administrador, quiero una demo read-only del panel admin para mostrar a reclutadores',
        tipo: 'spike', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['demo', 'fase-10'],
        dod: [ok('Entregada en Fase 10 - ver PF-LD-02.')],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-seguridad',
    fase: 'Fase 5 · Seguridad',
    nombre: 'Micro-SIEM, rate limiting durable y blocklist',
    rango: '6 – 9 jul 2026',
    ghSince: '2026-07-06',
    ghUntil: '2026-07-10',
    commits: 117,
    resumen:
      'Endurecimiento de la capa de seguridad del middleware: sensor de requests hostiles (clasificación por firmas), enforcement con blocklist de IPs, rate limiting durable respaldado en base de datos (sobrevive reinicios/deploys) y tests de la blocklist.',
    historias: [
      {
        id: 'PF-SG-01', titulo: 'Como administrador, quiero un sensor que observe y clasifique requests hostiles sin bloquear tráfico legítimo',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-08', tags: ['seguridad', 'siem', 'fase-5'],
        dod: [
          ok('classify.ts clasifica requests por firmas conocidas de ataque.'),
          ok('sensor.ts observa cada request de forma síncrona y no bloqueante (fire-and-forget).'),
          ok('security_events y security_rollups agregan eventos para el panel.'),
        ],
      },
      {
        id: 'PF-SG-02', titulo: 'Como administrador, quiero bloquear IPs maliciosas y aplicar rate limiting que sobreviva a un redeploy',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-09', tags: ['blocklist', 'rate-limit', 'fase-5'],
        dod: [
          ok('blocklist.ts responde 403 seco a IPs bloqueadas, con lectura cacheada 30s.'),
          ok('rate_limit_buckets: ratelimit-durable.ts reemplaza el rate limiting en memoria (9 commits).'),
          ok('Todo el bloque de enforcement es fail-open: un fallo nunca tumba el sitio.'),
          ok('Tests de blocklist y clasificación de seguridad en tests/.'),
        ],
      },
      {
        id: 'PF-SG-03', titulo: 'Como administrador, quiero anomalías de seguridad agregadas en un panel para revisión periódica',
        tipo: 'historia', valor: 'medio', col: 'desarrollo', par: 'MR', agente: 'Claude',
        tags: ['anomalías', 'fase-5'],
        dod: [
          ok('security_anomalies almacena desviaciones detectadas sobre los rollups.'),
          pend('Panel /admin/security con vista consolidada de anomalías y acciones de respuesta.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-ingenieria',
    fase: 'Fase 6 · Panel de ingeniería',
    nombre: 'Página pública de ingeniería con métricas verificables y prueba de vida',
    rango: '9 – 11 jul 2026',
    ghSince: '2026-07-09',
    ghUntil: '2026-07-11',
    commits: 20,
    resumen:
      'Panel público /engineering que reúne solo señales verificables de producción: Core Web Vitals p75 de usuarios reales (RUM), resultado del pipeline CI (tests, cobertura, duración) y disponibilidad agregada del monitoreo. Cada card explica al hover de dónde sale el número y contra qué umbral se compara -nada de badges decorativos. Se le suma una prueba de vida que consulta datos frescos desde el navegador para demostrar que nada está hardcodeado.',
    historias: [
      {
        id: 'PF-EN-01', titulo: 'Como visitante técnico, quiero un panel público con métricas de ingeniería reales (Web Vitals, CI, disponibilidad)',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-09', tags: ['engineering', 'observabilidad', 'público', 'fase-6'],
        dod: [
          ok('/engineering muestra Core Web Vitals p75 de usuarios reales (RUM) con p50/p95, distribución de rating, tendencia 7d y peor ruta por métrica.'),
          ok('Cards de pipeline CI (tests, cobertura, duración) y disponibilidad agregada, alimentadas de ci_runs y monitor_checks.'),
          ok('CardPopover en cada métrica explica el origen del dato y el umbral contra el que se evalúa; página server-rendered con datos de producción.'),
        ],
      },
      {
        id: 'PF-EN-02', titulo: 'Como visitante técnico, quiero comprobar que las métricas de /engineering están vivas y no hardcodeadas',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-07-11', tags: ['engineering', 'verificación', 'fase-6'],
        dod: [
          ok('Endpoint /api/engineering/live devuelve marcas de tiempo frescas (última muestra RUM, último sondeo, último run CI) más el reloj del servidor.'),
          ok('Las cards consultan la prueba de vida al abrirse e indican en vivo la frescura; solo expone metadatos, nunca URLs internas ni configuración.'),
          pend('Merge del PR #2 a main y despliegue a producción de la verificación en vivo.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-lab-fingerprint',
    fase: 'Fase 7 · Lab educativo',
    nombre: 'Laboratorio de fingerprinting en vivo (Sala de espejos)',
    rango: '11 jul 2026',
    ghSince: '2026-07-11',
    ghUntil: '2026-07-11',
    commits: 21,
    resumen:
      'Demo educativa de device fingerprinting: varios dispositivos entran a una sala por QR y un tablero en vivo los reconoce por las señales que expone el navegador (sin cookies ni login) demostrando que el incógnito no evade la re-identificación. Recolector propio contrastado con FingerprintJS, capa de comportamiento y cierre pedagógico sobre defensas. Entregado en la rama lab-fingerprinting (PR #2).',
    historias: [
      {
        id: 'PF-FP-01', titulo: 'Como visitante, quiero escanear un QR y ver cómo un tablero reconoce mi dispositivo en vivo sin cookies',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-07-11', tags: ['fingerprint', 'público', 'fase-7'],
        dod: [
          ok('Landing con consentimiento crea sala + QR; el tablero (/board) refleja los dispositivos por polling corto (Vercel no soporta WebSocket).'),
          ok('Al reentrar en incógnito o borrar cookies, el contador de "revisitas" sube: mismo dispositivo re-identificado (validado por smoke test de API).'),
          pend('Prueba end-to-end en navegador real del ciclo crear → escanear → revisita (canvas/WebGL/audio solo producen valores en un browser).'),
        ],
      },
      {
        id: 'PF-FP-02', titulo: 'Como visitante, quiero entender qué me delata: recolector propio contrastado con una librería y una capa de comportamiento',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-07-11', tags: ['fingerprint', 'híbrido', 'fase-7'],
        dod: [
          ok('Recolector propio: canvas, WebGL, AudioContext, fuentes, pantalla, zona horaria, CPU/memoria, idiomas, touch y UA.'),
          ok('Segunda opinión con FingerprintJS (open source): su visitorId se muestra junto al hash propio en el tablero.'),
          ok('Entropía dinámica: cada señal bloqueada/vacía suma 0 bits; se declara como estimación educativa (EFF Panopticlick / AmIUnique), no medición poblacional.'),
          ok('Capa de comportamiento: cadencia de tecleo, velocidad de mouse y giroscopio (con permiso iOS 13+).'),
        ],
      },
      {
        id: 'PF-FP-03', titulo: 'Como responsable del sitio, quiero que la demo sea ética y segura: efímera, consentida y con defensas anti-abuso',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-07-11', tags: ['fingerprint', 'privacidad', 'seguridad', 'fase-7'],
        dod: [
          ok('Salas efímeras: TTL de 2h purgadas por el cron (sweepFpRooms), sin PII persistente; consentimiento explícito antes de recolectar.'),
          ok('Rate limiting durable por endpoint (beat reescopado por dispositivo para eventos con muchos móviles tras una NAT).'),
          ok('entropyBits acotado a 0–64 en servidor y valores escapados en el DOM (el UA es controlable).'),
          ok('Cierre pedagógico: por qué el incógnito no protege y cómo defenderse (Tor, resistFingerprinting).'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-passwordless',
    fase: 'Fase 8 · Login passwordless',
    nombre: 'Login sin contraseña con llaves de seguridad (WebAuthn/FIDO2)',
    rango: '11 – 12 jul 2026',
    ghSince: '2026-07-11',
    ghUntil: '2026-07-12',
    commits: 20,
    resumen:
      'Segunda puerta de entrada a /admin, independiente de GitHub OAuth: llaves FIDO2 (YubiKey) como credenciales discoverable/resident. Registro de llaves gestionado desde /admin/passkeys (alta, nickname, revocación) y login usernameless que identifica la cuenta a partir de la llave tocada, con proof firmado de vida corta para que Auth.js emita la sesión.',
    historias: [
      {
        id: 'PF-PL-01', titulo: 'Como administrador, quiero registrar y gestionar mis llaves de seguridad desde el panel',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-11', tags: ['webauthn', 'passkey', 'fase-8'],
        dod: [
          ok('Tabla webauthnCredentials (credentialID, publicKey, counter, transports, nickname) con índice por login.'),
          ok('/admin/passkeys lista, añade (con nickname) y revoca llaves; excludeCredentials evita re-registrar la misma llave física.'),
          ok('API /api/admin/webauthn/{registration,credentials} protegida por el gate de sesión+allowlist existente.'),
        ],
      },
      {
        id: 'PF-PL-02', titulo: 'Como administrador, quiero entrar a /admin tocando mi llave, sin pasar por GitHub',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-12', tags: ['webauthn', 'passkey', 'auth', 'fase-8'],
        dod: [
          ok('Flujo usernameless (sin allowCredentials): el navegador ofrece las llaves discoverable del rpID y el login se descubre por el credentialID devuelto.'),
          ok('Proof HMAC de 30s (signPasskeyProof/verifyPasskeyProof) conecta la ceremonia FIDO2 con el provider "passkey" de Auth.js, sin repetir la criptografía ahí.'),
          ok('rpID/origin derivados del Host de cada request (prod, previews de Vercel y dev en cualquier puerto), no hardcodeados.'),
        ],
      },
      {
        id: 'PF-PL-03', titulo: 'Como administrador, quiero que el selector de llaves del navegador distinga cada YubiKey por su nombre',
        tipo: 'bug', valor: 'medio', col: 'cola', par: 'MR', agente: 'Claude',
        tags: ['webauthn', 'passkey', 'ux', 'pendiente'],
        dod: [
          pend('Detectado en uso real (2026-07-12): con 2+ llaves registradas, el diálogo nativo "Choose a passkey" de Chrome muestra "mikerb95 / USB security key" repetido para cada una, en vez del nickname (YubiKey 1, YubiKey 2) - porque userDisplayName se fija en generateRegistrationOptions con el login, no con un nombre por llave, y queda grabado en el hardware al registrar.'),
          pend('Fix: pasar un userDisplayName distinto por llave (ej. incluir el nickname) en buildRegistrationOptions, y re-registrar las llaves existentes para que tomen el nuevo nombre - el cambio no aplica retroactivo a credenciales ya grabadas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-docs-publicas',
    fase: 'Fase 9 · Documentación pública',
    nombre: 'Docs académicas fuera de /admin, trazabilidad de requisitos y deck de presentación',
    rango: '13 – 14 jul 2026',
    ghSince: '2026-07-13',
    ghUntil: '2026-07-14',
    commits: 45,
    resumen:
      'La documentación académica (casos de uso, diagramas UML, historias de usuario, requisitos, kanban) se mueve de /admin/docs a /docs para que sea accesible sin sesión, con DocsNav propio. Los requisitos ganan trazabilidad completa (verificación, notas, ítems relacionados) con modal de detalle. Se agrega un deck de presentación (reveal-like) que resume todo el proyecto para sustentación.',
    historias: [
      {
        id: 'PF-DP-01', titulo: 'Como stakeholder académico, quiero navegar la documentación del proyecto sin necesitar sesión de administrador',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-14', tags: ['documentación', 'público', 'fase-9'],
        dod: [
          ok('Páginas de casos de uso, diagramas, historias de usuario, requisitos y kanban migradas de /admin/docs a /docs.'),
          ok('DocsNav como componente de navegación propio, reemplazando AdminLayout en todas las vistas de documentación.'),
          ok('Redirect catch-all de /admin/docs a /docs para no romper enlaces existentes.'),
        ],
      },
      {
        id: 'PF-DP-02', titulo: 'Como stakeholder académico, quiero ver cada requisito con su verificación, notas y requisitos relacionados',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-14', tags: ['requisitos', 'trazabilidad', 'fase-9'],
        dod: [
          ok('Interfaz Requisito ampliada con campos de verificación, notas técnicas e ítems relacionados.'),
          ok('Modal de detalle por ítem en RequisitosView con atributos de datos para accesibilidad.'),
          ok('Diagramas Mermaid (casos de uso, secuencia, clases, componentes) con tema propio y mejor contraste.'),
        ],
      },
      {
        id: 'PF-DP-03', titulo: 'Como stakeholder académico, quiero un deck de presentación que resuma el proyecto para la sustentación',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['presentación', 'fase-9'],
        dod: [
          ok('/docs/presentacion.astro consolida arquitectura, fases y decisiones clave del proyecto.'),
          ok('Enlace al deck desde DocsNav y desde la documentación principal.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-lab-demo',
    fase: 'Fase 10 · Lab de experimentos y demo pública',
    nombre: 'Laboratorio de experimentos CI/CD y demo read-only del admin',
    rango: '15 jul 2026',
    ghSince: '2026-07-15',
    ghUntil: '2026-07-15',
    commits: 15,
    resumen:
      'Cierra la deuda de la Fase 4 (demo pública del admin, PF-VS-04): /demo entrega una sesión de solo lectura firmada, respaldada por una base de datos sembrada con datos ficticios (seed-demo.mjs), sin tocar producción. En paralelo, /lab expone en vivo los experimentos de CI/CD (runs, cobertura, conteos) enlazado desde tools y el footer.',
    historias: [
      {
        id: 'PF-LD-01', titulo: 'Como visitante técnico, quiero ver un laboratorio con los experimentos de CI/CD y su resultado más reciente',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['lab', 'ci', 'público', 'fase-10'],
        dod: [
          ok('/lab lista experimentos con conteo de runs y fecha del último, alimentado por ci_runs.'),
          ok('Enlace "Laboratorio" en footer y navbar, y desde el caso de estudio de tools.'),
          ok('Ruta /lab añadida a STATIC_PATHS del sitemap.'),
        ],
      },
      {
        id: 'PF-LD-02', titulo: 'Como administrador, quiero una demo read-only del panel admin para mostrar a reclutadores sin exponer datos reales',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['demo', 'seguridad', 'fase-10'],
        dod: [
          ok('/demo firma un token de sesión de solo lectura y lo valida en middleware sin tocar Auth.js.'),
          ok('Middleware bloquea cualquier método no-GET en modo demo y marca el flag demo en locals.'),
          ok('scripts/seed-demo.mjs siembra clientes, proyectos, finanzas, monitores y CI runs ficticios en una base aislada.'),
          ok('Tests de verificación de token demo y restricción de métodos.'),
        ],
      },
      {
        id: 'PF-LD-03', titulo: 'Como administrador, quiero que la presentación privada del deck no sea accesible desde la demo pública',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['seguridad', 'demo', 'fase-10'],
        dod: [
          ok('Middleware distingue isPrivate de isAdmin para aplicar headers de seguridad correctos.'),
          ok('Acceso al deck de presentación restringido a sesión de administrador real, excluyendo la sesión demo.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-portal-clientes',
    fase: 'Fase 11 · Portal de clientes',
    nombre: 'Portal autenticado de clientes: facturación, cobros por WhatsApp y comunicación',
    rango: '15 jul 2026',
    ghSince: '2026-07-15',
    ghUntil: '2026-07-15',
    commits: 80,
    resumen:
      'Producto nuevo dentro del mismo proyecto: cada cliente entra a /portal con su propia sesión (separada de admin y de la demo) y ve el estado de sus proyectos, factura, paga y se comunica. Autenticación con invitación + contraseña (scrypt) y aislamiento de tenant por clientId derivado de sesión, nunca de la URL. Se suma un flujo de cobro conversacional: el admin genera un cobro desde /cobrar, se envía un enlace corto por WhatsApp, y el cliente paga sin cuenta. Cron diario de facturas vencidas con notificación automática. Documentado en docs/plan-portal-clientes.md.',
    historias: [
      {
        id: 'PF-PC-01', titulo: 'Como cliente, quiero iniciar sesión en mi propio portal con invitación previa y recuperar mi contraseña si la olvido',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['portal', 'auth', 'fase-11'],
        dod: [
          ok('client_users, client_invitations y portal_sessions con hashing scrypt y sesiones opacas revocables (cookie portal_session, distinta de admin).'),
          ok('APIs de login, logout, aceptar invitación y reset de contraseña, con rate limiting y logging al micro-SIEM.'),
          ok('PortalAuthLayout para las pantallas de login, invitación y reset; requirePortalSession() como única puerta de entrada al tenant.'),
          ok('Tests de hashing de contraseña, clasificación de rutas del portal y aislamiento entre tenants.'),
        ],
      },
      {
        id: 'PF-PC-02', titulo: 'Como cliente, quiero ver el estado de mis proyectos, salud del servicio y mis facturas en un panel propio',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['portal', 'dashboard', 'fase-11'],
        dod: [
          ok('Página de overview del proyecto con HealthCard (salud de monitores) y MilestoneTimeline (hitos con estado).'),
          ok('Selector de proyecto (tabs) cuando el cliente tiene más de uno, resuelto por ?p= solo contra la lista de proyectos de su propia sesión - un id ajeno cae al primero propio.'),
          ok('Módulo invoices/invoice_items con CRUD completo, numeración correlativa y estados (draft/sent/paid/overdue/void).'),
          ok('Centro de notificaciones in-app e hilos de mensajería (portal_threads/portal_messages) con conteo de no leídos.'),
        ],
      },
      {
        id: 'PF-PC-03', titulo: 'Como administrador, quiero cobrarle a un cliente por WhatsApp con un enlace de pago corto, sin que necesite cuenta',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['cobros', 'whatsapp', 'pagos', 'fase-11'],
        dod: [
          ok('Página /cobrar genera un cobro con código corto (alfabeto/crypto propios) y arma el mensaje de WhatsApp.'),
          ok('/pagar simula el pago del cobro validando titularidad de la factura, reutilizando la máquina de estados de payments.'),
          ok('Webhook de conciliación liquida o reversa el pago y actualiza la factura asociada.'),
          ok('Cron diario (sweep) marca facturas vencidas y notifica al cliente automáticamente.'),
          ok('Tests de cálculo de facturas, formato de dinero en COP y expiración de cobros.'),
        ],
      },
      {
        id: 'PF-PC-04', titulo: 'Como visitante de la demo, quiero explorar el portal de clientes sin poder pagar ni modificar nada real',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['demo', 'portal', 'fase-11'],
        dod: [
          ok('Rutas de pago bloqueadas explícitamente en modo demo, incluso con sesión de solo lectura válida.'),
          ok('Enlace al portal/demo del panel P&L añadido al caso de estudio de tools y al login.'),
          ok('README documenta el módulo de portal y cobros junto a demo y lab.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-portal-gestion-qa',
    fase: 'Fase 12 · Gestión del portal y QA end-to-end',
    nombre: 'Administración del portal (equipo, facturas, hitos, documentos) y arnés de pruebas E2E',
    rango: '15 jul 2026',
    ghSince: '2026-07-15',
    ghUntil: '2026-07-15',
    commits: 78,
    resumen:
      'Segunda mitad del portal de clientes: el lado admin gana páginas dedicadas para activar clientes, invitar usuarios, gestionar facturas e hitos, y responder mensajes desde /admin/portal. El lado cliente suma cuenta (perfil, contraseña, sesiones, equipo), documentos (subida/descarga auditada, sin URLs firmadas expuestas) e historial de pagos por teléfono. Se integra checkout real con Wompi y notificaciones push al aprobarse un cobro. Se incorpora Playwright con bases de datos desechables por corrida para pruebas E2E de demo, aislamiento de tenant y páginas públicas.',
    historias: [
      {
        id: 'PF-PG-01', titulo: 'Como administrador, quiero activar clientes en el portal, invitar usuarios y gestionar sus facturas e hitos desde /admin',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['portal', 'admin', 'fase-12'],
        dod: [
          ok('/admin/portal activa clientes, invita usuarios y lista su estado (invited/active/disabled).'),
          ok('/admin/portal/facturas y /admin/portal/hitos con CRUD completo de invoices y milestones.'),
          ok('/admin/portal/mensajes lista y responde hilos de conversación por cliente, con notificación al responder.'),
          ok('Enlaces añadidos al sidebar de administración.'),
        ],
      },
      {
        id: 'PF-PG-02', titulo: 'Como cliente, quiero gestionar mi cuenta, mi equipo, mis documentos y ver mi historial de pagos',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['portal', 'cuenta', 'documentos', 'fase-12'],
        dod: [
          ok('/portal/cuenta con perfil, cambio de contraseña y gestión de sesiones activas.'),
          ok('Gestión de equipo (invitar/roles) reutilizando client_invitations desde el propio cliente.'),
          ok('/portal/documentos sube y descarga archivos vía stream autenticado (se descartó URL firmada por seguridad) con auditoría.'),
          ok('/mis-pagos resuelve el historial por teléfono con enlace firmado y rate limiting.'),
        ],
      },
      {
        id: 'PF-PG-03', titulo: 'Como cliente, quiero pagar un cobro real por WhatsApp y recibir una notificación cuando se apruebe',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['pagos', 'wompi', 'notificaciones', 'fase-12'],
        dod: [
          ok('Checkout API en /api/c/[code]/checkout.ts integra Wompi para el cobro real, además del mock de pruebas.'),
          ok('notifyCobroPaid envía alerta push al admin cuando un cobro se marca pagado.'),
          ok('Rate limiting propio para las rutas de enlace de cobro (isCobroLinkPath).'),
        ],
      },
      {
        id: 'PF-PG-04', titulo: 'Como equipo de QA, quiero un arnés de pruebas end-to-end contra bases de datos desechables',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['testing', 'e2e', 'playwright', 'fase-12'],
        dod: [
          ok('Playwright configurado con fixtures propios y script para crear/sembrar bases de datos desechables por corrida.'),
          ok('e2e/demo.spec.ts valida acceso y aislamiento de datos de la demo; suite de páginas públicas y headers de seguridad.'),
          ok('webServer de Playwright siembra la base antes de levantar el servidor de pruebas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-e2e-ci',
    fase: 'Fase 13 · E2E en CI y saneamiento de entorno',
    nombre: 'Playwright integrado al pipeline y unificación de variables de entorno',
    rango: '15 – 16 jul 2026',
    ghSince: '2026-07-15',
    ghUntil: '2026-07-16',
    commits: 27,
    resumen:
      'El arnés E2E de la Fase 12 pasa de correr en local a ser parte del pipeline: nuevo job de Playwright en ci.yml. Se resuelve la dispersión de acceso a variables de entorno (import.meta.env vs process.env según runtime) con un serverEnv() único, y se añaden pruebas de checkout con idempotencia y de formulario de contacto con rate limiting. Se documenta el hito en el roadmap.',
    historias: [
      {
        id: 'PF-EC-01', titulo: 'Como equipo de QA, quiero que las pruebas E2E corran automáticamente en cada push, no solo en mi máquina',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-16', tags: ['e2e', 'ci', 'fase-13'],
        dod: [
          ok('Job de Playwright añadido a .github/workflows/ci.yml, corriendo contra base de datos desechable sembrada.'),
          ok('Roadmap actualizado marcando el E2E de Playwright como completado, con siguientes pasos definidos.'),
        ],
      },
      {
        id: 'PF-EC-02', titulo: 'Como desarrollador, quiero un único punto de acceso a variables de entorno que funcione igual en Astro, scripts y tests',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-15', tags: ['entorno', 'refactor', 'fase-13'],
        dod: [
          ok('serverEnv() en src/lib/env.ts unifica el acceso a import.meta.env/process.env; checkout, cobros y mis-pagos migrados.'),
          ok('.env.local y variantes locales (.bak incluido) excluidas de git para evitar fugas de credenciales de Wompi/Turso.'),
          ok('Tests E2E de checkout (con idempotencia) y de formulario de contacto (validación y rate limiting) con IPs únicas por caso.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-sast-a11y',
    fase: 'Fase 14 · SAST, dependencias y accesibilidad',
    nombre: 'Escaneo de seguridad (CodeQL/npm audit) y accesibilidad (axe-core) integrados al LAB',
    rango: '16 jul 2026',
    ghSince: '2026-07-16',
    ghUntil: '2026-07-16',
    commits: 22,
    resumen:
      'Cierra dos fases pendientes del plan LAB (docs/plan-lab-fases-pendientes.md): análisis estático de código y dependencias (CodeQL + npm audit) y auditoría de accesibilidad (axe-core sobre las páginas públicas). Ambos alimentan una tabla común de security_findings con normalización, deduplicación y auto-resolución, expuesta en /admin/lab/security y resumida en /lab.',
    historias: [
      {
        id: 'PF-SA-01', titulo: 'Como administrador, quiero que cada push escanee vulnerabilidades de dependencias y del propio código',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-16', tags: ['sast', 'seguridad', 'fase-14'],
        dod: [
          ok('.github/workflows/security.yml corre npm audit y CodeQL en cada push/PR.'),
          ok('scripts/npm-audit-scan.mjs normaliza el reporte de npm audit para ingesta.'),
          ok('security_findings agrega hallazgos por herramienta con severidad, estado y auto-resolución cuando el hallazgo desaparece.'),
        ],
      },
      {
        id: 'PF-SA-02', titulo: 'Como administrador, quiero saber si las páginas públicas cumplen accesibilidad básica (axe-core)',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-16', tags: ['a11y', 'fase-14'],
        dod: [
          ok('scripts/a11y-scan.mjs recorre páginas públicas con Playwright + @axe-core/playwright.'),
          ok('.github/workflows/a11y.yml ejecuta el escaneo en CI y sube resultados al ingest.'),
          ok('Umbrales de contraste de color ajustados tras los primeros hallazgos reales.'),
        ],
      },
      {
        id: 'PF-SA-03', titulo: 'Como visitante técnico, quiero ver en /lab si hay hallazgos abiertos de seguridad o accesibilidad',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-16', tags: ['lab', 'seguridad', 'a11y', 'fase-14'],
        dod: [
          ok('/admin/lab/security lista hallazgos con filtro por estado y acción de marcar resuelto (API GET/PATCH).'),
          ok('/lab muestra card de seguridad y accesibilidad condicionada a que exista ingesta reciente, con conteo agregado por estado.'),
          ok('Tests de procesamiento de hallazgos y transición de estados.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-portal-demo',
    fase: 'Fase 15 · Demo del portal de clientes',
    nombre: 'Sembrado automático del portal demo y aviso de disponibilidad',
    rango: '16 – 17 jul 2026',
    ghSince: '2026-07-16',
    ghUntil: '2026-07-17',
    commits: 24,
    resumen:
      'La demo pública (Fase 10) se extiende al portal de clientes: seedPortalDemo puebla clientes, facturas y usuarios de portal ficticios, con un cron a las 4am que resiembra la base para que la demo nunca quede "usada" o inconsistente. El login, /tools y el propio PortalLayout avisan cuándo la demo está disponible, con un banner permanente y logout habilitado dentro de la sesión demo.',
    historias: [
      {
        id: 'PF-PD-01', titulo: 'Como visitante, quiero explorar el portal de clientes de la demo con datos frescos, no con lo que dejó otro visitante',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-16', tags: ['demo', 'portal', 'fase-15'],
        dod: [
          ok('seedPortalDemo siembra clientes, facturas y client_users ficticios en la base demo, reusando scripts/seed-demo.mjs.'),
          ok('Cron de Vercel resiembra el portal demo a las 4am todos los días (vercel.json).'),
          ok('Endpoint público de demo añadido a las rutas accesibles sin sesión; pagos bloqueados también en el portal demo (middleware).'),
        ],
      },
      {
        id: 'PF-PD-02', titulo: 'Como visitante, quiero que se me avise claramente cuándo la demo del portal está disponible',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['demo', 'portal', 'ux', 'fase-15'],
        dod: [
          ok('Banner de demo en PortalLayout y mensajes de disponibilidad en login y /tools.'),
          ok('Flag demoAvailable/demoUnavailable propaga el estado real de la base demo a la UI.'),
          ok('Tests de creación y validación del token de sesión demo del portal.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-lab-mutacion',
    fase: 'Fase 16 · LAB Fase 7: mutation testing y contract testing',
    nombre: 'Stryker (mutation score) y pruebas de contrato de API en el pipeline',
    rango: '16 – 17 jul 2026',
    ghSince: '2026-07-16',
    ghUntil: '2026-07-17',
    commits: 20,
    resumen:
      'Cierra la última fase pendiente del plan LAB (docs/plan-lab-fases-pendientes.md): mutation testing con Stryker sobre el código crítico y pruebas de contrato (zod) que fijan la forma de las respuestas de los endpoints clave. El resultado se resume como mutation score en /admin/lab y /lab, junto al resto de señales de CI.',
    historias: [
      {
        id: 'PF-LM-01', titulo: 'Como administrador, quiero saber si mis tests realmente detectan bugs (mutation testing), no solo si pasan',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['mutation', 'testing', 'fase-16'],
        dod: [
          ok('stryker.config.json configura mutation testing sobre los módulos críticos, con reporte HTML y concurrencia ajustada.'),
          ok('.github/workflows corre Stryker y scripts/mutation-scan reporta el score al panel LAB (mutationScore en ci_runs).'),
          ok('Pipeline y /lab muestran el mutation score cuando hay un resultado reciente disponible.'),
        ],
      },
      {
        id: 'PF-LM-02', titulo: 'Como administrador, quiero pruebas de contrato que fallen si un endpoint cambia su forma de respuesta sin querer',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['contract-testing', 'fase-16'],
        dod: [
          ok('Esquemas zod (health, checkout, status/latencia, SLO) definen la forma esperada de cada respuesta.'),
          ok('tests/contracts.test.ts valida los endpoints clave contra esos esquemas.'),
          ok('Roadmap actualizado: etapas 1–6 marcadas como completadas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-site-analyzer',
    fase: 'Fase 17 · Analizador público de sitios',
    nombre: 'Herramienta pública de diagnóstico SEO, performance, accesibilidad y seguridad TLS',
    rango: '17 jul 2026',
    ghSince: '2026-07-17',
    ghUntil: '2026-07-17',
    commits: 22,
    resumen:
      'Nueva herramienta en /lab: cualquier visitante pega una URL y recibe un diagnóstico en vivo (SEO, Core Web Vitals vía Lighthouse/PageSpeed, accesibilidad, certificado TLS) sin arriesgar el propio servidor - resolución de hostname y bloqueo de rangos privados antes de hacer el fetch (protección SSRF). El fetch del HTML se memoiza para que las distintas pruebas no dupliquen la petición al sitio analizado.',
    historias: [
      {
        id: 'PF-SI-01', titulo: 'Como visitante, quiero analizar cualquier dominio público (SEO, performance, accesibilidad, TLS) desde el sitio',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['diagnóstico', 'público', 'fase-17'],
        dod: [
          ok('Endpoint público de análisis de dominio con rate limiting propio.'),
          ok('SSRF protegido: resolución de hostname y rechazo de IPs privadas/reservadas antes de solicitar el sitio.'),
          ok('Fetch del HTML memoizado y reutilizado entre las pruebas de SEO, performance y accesibilidad para no golpear el sitio objetivo varias veces.'),
          ok('Integración con Google PageSpeed Insights (Lighthouse) para las métricas de performance.'),
        ],
      },
      {
        id: 'PF-SI-02', titulo: 'Como visitante, quiero entender qué hace la herramienta y confiar en que no expone mi sitio a riesgos',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['diagnóstico', 'ux', 'fase-17'],
        dod: [
          ok('Sección "site analyzer" en /lab con enlace desde /tools y modal "How it works" explicando el proceso.'),
          ok('Nota técnica documentando cómo se analiza cualquier dominio sin poner en riesgo el propio servidor.'),
          ok('Normalización de emisor/sujeto del certificado TLS para mostrarlo de forma legible.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-impersonacion-pdf',
    fase: 'Fase 18 · Impersonación de soporte y facturas en PDF',
    nombre: '"Ver como cliente" desde /admin y descarga de facturas en PDF',
    rango: '17 jul 2026',
    ghSince: '2026-07-17',
    ghUntil: '2026-07-17',
    commits: 11,
    resumen:
      'Para dar soporte sin pedirle la contraseña al cliente, el administrador puede entrar a su portal en modo "ver como cliente": sesión de solo lectura, marcada como impersonada, con aviso visible y logout que vuelve a /admin. En paralelo, cada factura del portal se puede descargar como PDF generado al vuelo con pdf-lib.',
    historias: [
      {
        id: 'PF-IP-01', titulo: 'Como administrador, quiero ver el portal exactamente como lo ve un cliente, para dar soporte sin pedirle su clave',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['impersonación', 'soporte', 'fase-18'],
        dod: [
          ok('Botón "Ver como cliente" en la lista de clientes con usuarios de portal activos.'),
          ok('API de impersonación crea una portal_session marcada con impersonatedBy, visible en PortalLayout con aviso y logout que restaura la sesión admin.'),
          ok('Modo impersonado restringido a solo lectura: bloquea pagos y cualquier acción de escritura; queda registrado en auditoría (impersonate.start/end).'),
        ],
      },
      {
        id: 'PF-IP-02', titulo: 'Como cliente, quiero descargar mi factura en PDF para mi contabilidad',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-17', tags: ['facturas', 'pdf', 'fase-18'],
        dod: [
          ok('/api/portal/facturas/[id]/pdf genera el PDF de la factura al vuelo con pdf-lib.'),
          ok('Enlace de descarga de PDF añadido a cada factura en el portal del cliente.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-platziconf-slides',
    fase: 'Fase 19 · Charla Platzi Conf y presentaciones públicas',
    nombre: 'Landing de la charla y presentaciones (slides) con estado en vivo',
    rango: '18 jul 2026',
    ghSince: '2026-07-18',
    ghUntil: '2026-07-18',
    commits: 16,
    resumen:
      'Landing propia para la charla en Platzi Conf con tema visual dedicado, y el módulo de slides (Fase 3) gana un endpoint público de estado de presentación y botón para compartir el enlace, dejando de depender de sesión admin para que la audiencia siga la charla en vivo.',
    historias: [
      {
        id: 'PF-PZ-01', titulo: 'Como asistente a la charla, quiero una landing con la agenda y la forma de contactar al ponente',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-18', tags: ['platziconf', 'landing', 'fase-19'],
        dod: [
          ok('/platziconf con tema visual propio (platzi-theme) y CTA a Calendly.'),
          ok('Fondo full-bleed consistente en pantallas anchas.'),
        ],
      },
      {
        id: 'PF-PZ-02', titulo: 'Como asistente, quiero ver el estado de la presentación (slide actual) sin tener sesión de administrador',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-18', tags: ['slides', 'público', 'fase-19'],
        dod: [
          ok('API de estado de presentación expuesta sin requerir sesión admin, consumida por la vista de presentación.'),
          ok('Botón para copiar el enlace de la slide actual al portapapeles desde /admin/slides.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-pulido-visual',
    fase: 'Fase 20 · Pulido visual y saneamiento de tech stack',
    nombre: 'Fondo con profundidad (blobs), separación de navbar y parser único de tech stack',
    rango: '18 jul 2026',
    ghSince: '2026-07-18',
    ghUntil: '2026-07-18',
    commits: 15,
    resumen:
      'Retoque visual transversal: fondo con blobs degradados en BaseLayout para dar profundidad sin recargar el diseño, y un scrim detrás del navbar para separarlo del contenido al hacer scroll. En paralelo se resuelve una inconsistencia de datos: el tech stack de los proyectos se guardaba en formatos distintos (JSON vs texto plano) y cada vista lo parseaba a su manera; ahora hay un único parseTechStack reutilizado en ProjectCard y las páginas de detalle.',
    historias: [
      {
        id: 'PF-PV-01', titulo: 'Como visitante, quiero una interfaz con más profundidad visual sin perder legibilidad',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-18', tags: ['ui', 'diseño', 'fase-20'],
        dod: [
          ok('Blobs de fondo degradados añadidos a BaseLayout con posicionamiento propio, sin interferir con el contenido.'),
          ok('Scrim detrás del navbar para mantener contraste sobre contenido con scroll.'),
        ],
      },
      {
        id: 'PF-PV-02', titulo: 'Como desarrollador, quiero un único parser de tech stack para no repetir lógica de formato en cada vista de proyecto',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-18', tags: ['refactor', 'proyectos', 'fase-20'],
        dod: [
          ok('parseTechStack maneja tanto JSON como texto plano de forma tolerante.'),
          ok('ProjectCard, index y [id].astro migrados al parser único, eliminando JSON.parse directo.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-cv-tracking',
    fase: 'Fase 21 · Descarga de CV con huella y auditoría',
    nombre: 'Descarga de CV con token de un solo uso, fingerprint y panel de estadísticas',
    rango: '18 – 19 jul 2026',
    ghSince: '2026-07-18',
    ghUntil: '2026-07-19',
    commits: 12,
    resumen:
      'Quién descarga el CV deja de ser invisible: /cv reutiliza el recolector de señales del lab de fingerprinting para capturar un hash de dispositivo antes de emitir un token de un solo uso (ventana de 5 min) que autoriza la descarga real. A diferencia de la demo efímera, aquí el registro es permanente (sin TTL) y las revisitas del mismo dispositivo se acumulan en vez de duplicar filas. /admin/lab/cv-downloads expone el historial completo al administrador.',
    historias: [
      {
        id: 'PF-CV-01', titulo: 'Como visitante, quiero descargar el CV desde la página de contacto',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-18', tags: ['cv', 'público', 'fase-21'],
        dod: [
          ok('Enlace de descarga de CV añadido a la página de contacto.'),
          ok('/api/cv/capture recibe las señales del dispositivo y emite un token de un solo uso; /api/cv/download lo valida antes de servir el archivo.'),
        ],
      },
      {
        id: 'PF-CV-02', titulo: 'Como administrador, quiero ver quién descargó mi CV y detectar revisitas del mismo dispositivo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-19', tags: ['cv', 'admin', 'seguridad', 'fase-21'],
        dod: [
          ok('cv-downloads.ts reutiliza el deviceHash del recolector de fingerprinting; sin TTL, a diferencia de las salas de la demo.'),
          ok('Revisitas del mismo deviceHash actualizan la fila existente (contador revisits) en vez de crear duplicados.'),
          ok('/admin/lab/cv-downloads y su API listan el historial completo con IP, UA y referer.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-labs-educativos-seguridad',
    fase: 'Fase 22 · Rutas de aprendizaje y bloqueo escalado de IPs',
    nombre: 'Open Security Labs con progreso persistente, IP blocking escalado y fixes de revisitas en fingerprinting',
    rango: '19 jul 2026',
    ghSince: '2026-07-19',
    ghUntil: '2026-07-19',
    commits: 20,
    resumen:
      'Se suma una sección educativa nueva: rutas de aprendizaje ("Linux Real" y más) con labs cronometrados y progreso que el visitante puede marcar como completado, persistido en educationLabProgress. En paralelo, la capa de seguridad gana bloqueo escalado de IPs (TTL creciente por reincidencia: 1h → 24h → 7d) con enforcement inline para honeypots además del cron de auto-block, y se corrige un bug de fondo en el lab de fingerprinting: joinDevice no reconocía correctamente las revisitas de un mismo dispositivo cuando el hash de la librería de referencia (libFpHash) variaba entre visitas.',
    historias: [
      {
        id: 'PF-LE-01', titulo: 'Como visitante, quiero seguir rutas de aprendizaje con labs cronometrados y marcar mi progreso',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-19', tags: ['educación', 'público', 'fase-22'],
        dod: [
          ok('educationPaths define rutas, temas y labs con duración y nivel (Inicial/Intermedio/Avanzado).'),
          ok('Tabla educationLabProgress persiste qué labs completó cada visitante.'),
          ok('API de progreso y toggle en /admin para gestionar el estado de cada lab.'),
        ],
      },
      {
        id: 'PF-LE-02', titulo: 'Como administrador, quiero que una IP reincidente reciba un bloqueo cada vez más largo, no siempre el mismo TTL',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-19', tags: ['seguridad', 'blocklist', 'fase-22'],
        dod: [
          ok('blockIpEscalated calcula TTL creciente (1h → 24h → 7d) según el historial de bloqueos previos de la IP.'),
          ok('Honeypots tocados se bloquean inline desde el middleware, sin esperar al cron de auto-block.'),
          ok('Tests unitarios de blockIpEscalated y de la lógica de TTL en isBlocked.'),
        ],
      },
      {
        id: 'PF-LE-03', titulo: 'Como visitante que revisita la sala de fingerprinting, quiero que el tablero me reconozca aunque el hash de la librería de referencia cambie',
        tipo: 'bug', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-19', tags: ['fingerprint', 'bug', 'fase-22'],
        dod: [
          ok('joinDevice usa el ID único de dispositivo (no la etiqueta) para decidir si es una revisita, y ya no depende de que libFpHash coincida exactamente.'),
          ok('Tests con distintos escenarios de libFpHash (coincide, cambia, ausente) validando que la revisita se reconoce igual.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-ambient-blobs-footer',
    fase: 'Fase 23 · Fondo ambiental y reorganización del footer',
    nombre: 'AmbientBlobs con paralaje por scroll y footer reagrupado por categoría',
    rango: '19 – 20 jul 2026',
    ghSince: '2026-07-19',
    ghUntil: '2026-07-20',
    commits: 6,
    resumen:
      'El fondo decorativo (3 gradientes radiales en un único ::after estático) se reemplaza por AmbientBlobs.astro: cada blob es su propia capa, desplazada al hacer scroll combinando senoidales de frecuencia mutuamente irracional por blob/eje para que el movimiento no se perciba mecánico ni repita en un ciclo corto, sin librería de ruido externa. Respeta prefers-reduced-motion (sin transform ni transición). Ajuste posterior de position/isolation en el body para que el nuevo layering no rompa el stacking context del resto del sitio. El footer, que tenía 12 enlaces bajo un solo grupo "Sitio", se reagrupó en 5 categorías temáticas (Sitio, Producto, Ingeniería, Operación, Redes/Contacto) con flex-wrap en vez de grid fijo - más fácil de escanear y de extender sin romper el layout en columnas angostas.',
    historias: [
      {
        id: 'PF-VIS-01', titulo: 'Como visitante, quiero un fondo ambiental que se sienta vivo al hacer scroll sin distraer del contenido',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-19', tags: ['diseño', 'público', 'fase-23'],
        dod: [
          ok('AmbientBlobs.astro reemplaza los gradientes estáticos de global.css; cada blob se mueve de forma independiente con paralaje por scroll.'),
          ok('El desplazamiento combina ondas senoidales de frecuencia irracional por blob para evitar un patrón mecánico perceptible.'),
          ok('prefers-reduced-motion desactiva transform y transición por completo.'),
          ok('position/isolation en el body corrigen el stacking context tras integrar el componente en BaseLayout.'),
        ],
      },
      {
        id: 'PF-VIS-02', titulo: 'Como visitante, quiero encontrar rápido un enlace del footer sin escanear una sola lista larga',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-20', tags: ['diseño', 'accesibilidad', 'público', 'fase-23'],
        dod: [
          ok('Footer.astro reagrupa los 12 enlaces en 5 categorías (Sitio, Producto, Ingeniería, Operación, Redes, Contacto directo).'),
          ok('Layout con flex-wrap reemplaza el grid de columnas fijas, evitando huecos vacíos en pantallas angostas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-docs-testing-vyv',
    fase: 'Fase 24 · Documentación de pruebas y V&V',
    nombre: 'Guía pública del testing, verificación y validación, y diagrama de paquetes',
    rango: '21 – 22 jul 2026',
    ghSince: '2026-07-21',
    ghUntil: '2026-07-22',
    commits: 24,
    resumen:
      'El testing del proyecto existía repartido en cuatro sitios (una línea del stack, el panel privado del LAB, la vitrina /lab y varios artículos de /notes), así que nadie ajeno al repo tenía por dónde empezar. Se construye /docs/testing como punto de entrada único: los niveles de prueba, la pirámide dimensionada con los números reales, la anatomía de un test y las decisiones de ingeniería que el testing impuso sobre la arquitectura. Los datos viven tipados en src/data/testing.ts y la página solo los renderiza, para que ninguna cifra se escriba a mano en el HTML. Al lado, /docs/verificacion-validacion reclasifica esos mismos niveles bajo el marco de V&V (con niveles de integridad y procesos del ciclo de vida) sin duplicar el inventario, y /docs/usability-testing documenta la validación con usuarios reales sobre el flujo de descarga del CV. Se completa el UML con el diagrama de paquetes.',
    historias: [
      {
        id: 'PF-DT-01', titulo: 'Como compañero de clase, quiero un único punto de entrada que me explique cómo se prueba este sistema',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-22', tags: ['documentación', 'testing', 'público', 'fase-24'],
        dod: [
          ok('/docs/testing cubre los niveles de prueba, la pirámide con volúmenes reales, el pipeline etapa por etapa y un glosario.'),
          ok('Las métricas salen de src/data/testing.ts y de la ingesta del pipeline, no se escriben a mano en la página.'),
          ok('Restricción OPSEC respetada: los tests de seguridad se describen por lo que garantizan, sin citar patrones, rutas señuelo ni umbrales.'),
        ],
      },
      {
        id: 'PF-DT-02', titulo: 'Como evaluador, quiero ver el testing clasificado bajo el marco de verificación y validación',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-22', tags: ['documentación', 'testing', 'fase-24'],
        dod: [
          ok('/docs/verificacion-validacion reclasifica los niveles bajo V&V con niveles de integridad y procesos del ciclo de vida.'),
          ok('src/data/vyv.ts referencia los niveles de testing.ts por id en vez de duplicarlos, y un test verifica esa integridad referencial.'),
        ],
      },
      {
        id: 'PF-DT-03', titulo: 'Como evaluador, quiero el diagrama de paquetes que faltaba en la documentación UML',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-22', tags: ['documentación', 'uml', 'fase-24'],
        dod: [
          ok('/docs/diagrama-paquetes con la representación UML de los paquetes del sistema y su versión ilustrada.'),
          ok('Pestaña «Paquetes» añadida a DocsNav.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-dast-zap',
    fase: 'Fase 25 · DAST con OWASP ZAP',
    nombre: 'Análisis dinámico de seguridad contra el preview, ingerido al panel del LAB',
    rango: '23 jul 2026',
    ghSince: '2026-07-23',
    ghUntil: '2026-07-23',
    commits: 8,
    resumen:
      'Cierra la sub-fase que la Fase 6 del LAB había dejado abierta: el SAST leía el código sin ejecutarlo, y faltaba el escaneo que ataca la aplicación corriendo. Se añade el workflow dast.yml con el baseline de OWASP ZAP contra el deployment de preview (nunca contra producción) y un parser del reporte JSON que convierte sus alertas en hallazgos del LAB, deduplicados por el mismo fingerprint que ya usaban npm audit y axe. Decisión deliberada: spider.parseRobotsTxt=false, porque un atacante tampoco respeta robots.txt y un escáner que sí lo hace deja sin mirar justo lo que se quiso esconder.',
    historias: [
      {
        id: 'PF-DA-01', titulo: 'Como administrador, quiero que la aplicación corriendo también se ataque de forma automatizada, no solo se lea el código',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-23', tags: ['seguridad', 'lab', 'ci', 'fase-25'],
        dod: [
          ok('Workflow dast.yml corre el baseline de OWASP ZAP contra el preview deployment, con guard para no tocar producción.'),
          ok('parseZapReport convierte el reporte JSON en hallazgos, reutilizando el fingerprint de deduplicación existente en vez de una tabla nueva.'),
          ok('Tests del parser sobre reportes reales (tests/findings.test.ts).'),
          ok('DAST incorporado como nivel propio en el inventario de pruebas y en la clasificación de V&V.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-pipeline-vivo-diseno-web',
    fase: 'Fase 26 · Pipeline en vivo y captación de clientes no técnicos',
    nombre: 'Estado real del pipeline en /docs y landing comercial de diseño web',
    rango: '24 jul 2026',
    ghSince: '2026-07-24',
    ghUntil: '2026-07-24',
    commits: 48,
    resumen:
      'Dos frentes del mismo día. Por un lado, el diagrama del pipeline en /docs era estático: describía un proceso sin decir si ese proceso acababa de funcionar. Se añade /docs/pipeline-en-vivo, que consulta el estado real de la última corrida etapa por etapa (push, tests, e2e, build, deploy, verificación), con la lógica de normalización y mapeo de estados aislada en un módulo puro y testeado. La etapa de push refleja que el evento ocurrió, no el resultado de la corrida: son cosas distintas y mezclarlas mentía cuando el push era correcto y los tests fallaban. Por otro lado, se abre /paginas-web, una landing dirigida a negocios locales y emprendedores, deliberadamente separada de la marca técnica del resto del sitio: tres planes con precio visible, FAQ, y contacto por WhatsApp o formulario reutilizando /api/contact. Se suma un constructor de mensajes de WhatsApp para presentaciones rápidas y un enlace de agenda directa en /contact.',
    historias: [
      {
        id: 'PF-PL-01', titulo: 'Como visitante, quiero ver si el pipeline acaba de funcionar, no solo un diagrama de cómo funcionaría',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-24', tags: ['documentación', 'observabilidad', 'público', 'fase-26'],
        dod: [
          ok('/docs/pipeline-en-vivo muestra el estado real de la última corrida, etapa por etapa, con recorrido paso a paso.'),
          ok('src/lib/lab/pipeline-live.ts aísla la normalización y el mapeo de estados como lógica pura; tests/pipeline-live.test.ts la cubre.'),
          ok('La etapa de push refleja la ocurrencia del evento, no el resultado de la corrida.'),
        ],
      },
      {
        id: 'PF-DW-01', titulo: 'Como dueño de un negocio local, quiero entender qué me ofrecen y cuánto cuesta sin lenguaje técnico',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-24', tags: ['negocio', 'público', 'fase-26'],
        dod: [
          ok('/paginas-web con tres planes de precio visible, perfiles de cliente, pasos del proceso y FAQ.'),
          ok('Contacto por WhatsApp o formulario, reutilizando /api/contact con su rate limiting ya probado.'),
          ok('Enlace «Diseño Web» en el navbar; la landing vive aparte de la marca técnica del resto del sitio.'),
        ],
      },
      {
        id: 'PF-DW-02', titulo: 'Como administrador, quiero presentarme por WhatsApp y dejar agendar una llamada sin cruzar correos',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-24', tags: ['negocio', 'herramientas', 'fase-26'],
        dod: [
          ok('Constructor de mensajes de WhatsApp para presentaciones rápidas.'),
          ok('Enlace de agenda directa en /contact, junto al formulario.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-portal-a11y-movimiento',
    fase: 'Fase 27 · Accesibilidad del portal y capa de movimiento',
    nombre: 'Salto al contenido, anuncios en vivo y foco explícito; scroll suave con Lenis y GSAP',
    rango: '24 jul 2026',
    ghSince: '2026-07-24',
    ghUntil: '2026-07-24',
    commits: 22,
    resumen:
      'La auditoría del portal encontró que sus formularios eran mudos para un lector de pantalla: el resultado del envío se pintaba en pantalla pero nunca se anunciaba, y el foco quedaba donde estaba. Se añade un enlace de salto al contenido como primer elemento tabulable, una región aria-live que anuncia el resultado (incluidos los errores, no solo el camino feliz, porque un formulario que calla al fallar es peor que uno que no valida) y devolución explícita del foco a la confirmación tras enviar. En paralelo se incorpora la capa de movimiento del sitio público con Lenis (scroll suave) y GSAP (animaciones de entrada); se retira autoRaise de la inicialización de Lenis, que degradaba el rendimiento del scroll sin aportar nada visible.',
    historias: [
      {
        id: 'PF-PA-01', titulo: 'Como cliente que navega con teclado o lector de pantalla, quiero saber qué pasó al enviar un formulario del portal',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-24', tags: ['accesibilidad', 'portal', 'fase-27'],
        dod: [
          ok('Skip link como primer elemento tabulable del portal, con el <main> identificado como destino.'),
          ok('Región aria-live que anuncia el resultado del envío, incluidos los mensajes de error explícitos.'),
          ok('El foco aterriza en la confirmación tras enviar, en vez de quedarse donde estaba.'),
        ],
      },
      {
        id: 'PF-PA-02', titulo: 'Como visitante, quiero que el sitio se sienta fluido al desplazarme sin que el scroll se vuelva pesado',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-24', tags: ['diseño', 'público', 'fase-27'],
        dod: [
          ok('Lenis para el scroll suave y GSAP para las animaciones de entrada, integrados en el layout público.'),
          ok('autoRaise retirado de la inicialización de Lenis por su coste en rendimiento del scroll.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-bpmn-arquitectura',
    fase: 'Fase 28 · Procesos de negocio en BPMN y documento de arquitectura',
    nombre: 'Motor de diagramas BPMN propio, versión imprimible y DEA',
    rango: '25–27 jul 2026',
    ghSince: '2026-07-25',
    ghUntil: '2026-07-27',
    commits: 40,
    resumen:
      'Los procesos de negocio del sistema (monitoreo, cobro de campo, acceso al portal, respuesta a incidentes de seguridad) estaban descritos en prosa pero no modelados. Se construye un motor de layout BPMN propio en vez de incrustar una imagen exportada de otra herramienta: los diagramas se declaran como datos en src/data/bpmn.ts y src/lib/bpmn-layout.ts calcula carriles, canales de las transiciones y posición de las etiquetas. La decisión clave fue detectar colisiones de etiquetas en el propio layout (una etiqueta encima de una flecha convierte un diagrama correcto en uno ilegible, y revisarlo a ojo no escala). Se añaden eventos temporizadores de frontera con sus duraciones, una versión imprimible con portada para entregar en físico y un script de exportación a SVG/PNG. En paralelo se cierra el taller de testing de caja negra y se actualiza el documento de arquitectura (DEA).',
    historias: [
      {
        id: 'PF-BP-01', titulo: 'Como jurado, quiero ver los procesos de negocio modelados en BPMN, no descritos en prosa',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-25', tags: ['documentación', 'bpmn', 'público', 'fase-28'],
        dod: [
          ok('/docs/diagrama-bpmn renderiza cuatro procesos (monitoreo, cobro de campo, acceso al portal, seguridad) desde datos tipados en src/data/bpmn.ts.'),
          ok('src/lib/bpmn-layout.ts calcula carriles, canales de transición y cajas de etiqueta como lógica pura; 83 tests en tests/bpmn.test.ts.'),
          ok('Detección de colisiones de etiquetas y de texto fuera de los límites dentro del propio motor de layout.'),
          ok('Eventos temporizadores de frontera con su tabla de tiempos por proceso.'),
        ],
      },
      {
        id: 'PF-BP-02', titulo: 'Como sustentante, quiero entregar los diagramas en papel sin perder legibilidad',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-27', tags: ['documentación', 'bpmn', 'fase-28'],
        dod: [
          ok('/docs/bpmn-imprimible con portada, un proceso por página y diagramas en vertical.'),
          ok('scripts/export-bpmn.mjs exporta cada proceso a SVG y PNG en docs/diagramas-bpmn/.'),
          ok('Documento de arquitectura (DEA) y taller de testing de caja negra actualizados junto a los diagramas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-i18n-en',
    fase: 'Fase 29 · Internacionalización del sitio público',
    nombre: 'Versión en inglés bajo /en sin duplicar páginas ni abrir bypasses',
    rango: '25–29 jul 2026',
    ghSince: '2026-07-25',
    ghUntil: '2026-07-29',
    commits: 95,
    resumen:
      'El sitio no tenía ninguna capa de idioma. Se levanta la infraestructura completa (Astro i18n en modo manual, diccionarios tipados con paridad forzada por TypeScript, formateo por locale) y se traducen el chrome global y siete páginas de marca. Dos decisiones sostienen todo lo demás. La primera es de seguridad: los guardas de ruta (rate limiting, bloqueo en modo demo, gate de admin, portal) comparan rutas literales, así que un /en/admin sin normalizar habría sido una copia del panel sin vigilancia; el middleware normaliza el pathname una sola vez antes de clasificar nada y las rutas privadas responden 404 bajo cualquier prefijo. La segunda salió de un fallo real: los helpers calculaban la forma de una URL /en sin saber si esa página existía, así que con 7 de ~16 páginas traducidas el nav, el footer y el sitemap anunciaban 404 a los usuarios y a Google. Se introduce TRANSLATED_ROUTES como única fuente de verdad, los enlaces caen al español cuando no hay traducción y el middleware redirige el resto con 302 (no 308: esas URLs deben empezar a servir cuando se traduzcan).',
    historias: [
      {
        id: 'PF-I18-01', titulo: 'Como visitante internacional, quiero leer el sitio en inglés sin perder la página en la que estoy',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-25', tags: ['i18n', 'público', 'seo', 'fase-29'],
        dod: [
          ok('Prefijo /en con el español como idioma canónico sin prefijo; el selector de idioma conserva la página actual.'),
          ok('Siete páginas de marca traducidas vía diccionario: home, engineering, tools, security, contact, certifications y architecture.'),
          ok('Una sola implementación por página: la variante /en es un cascarón que reexporta la misma página y el locale sale de la URL del request.'),
          ok('hreflang recíproco con x-default, canónico localizado, og:locale y feed propio /en/rss.xml.'),
          ok('Sugerencia de idioma por Accept-Language como invitación descartable, nunca como mecanismo de ruteo (rompería el cache público).'),
        ],
      },
      {
        id: 'PF-I18-02', titulo: 'Como responsable del sistema, quiero que ningún guarda de seguridad cambie de veredicto por un prefijo de idioma',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-25', tags: ['i18n', 'seguridad', 'middleware', 'fase-29'],
        dod: [
          ok('El middleware normaliza el pathname una sola vez, antes de cualquier clasificación de amenazas o de auth.'),
          ok('Las rutas privadas (admin, API, portal, cobros y los tres gates de login) devuelven 404 bajo cualquier prefijo de idioma.'),
          ok('141 tests en tests/i18n-routing-guards.test.ts: cada guarda da el mismo veredicto para /x y /en/x, con casos adversariales (//en/admin, /EN/admin, /e%6E/admin, /english/algo).'),
        ],
      },
      {
        id: 'PF-I18-03', titulo: 'Como visitante, quiero que ningún enlace en inglés me lleve a una página que no existe',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-29', tags: ['i18n', 'seo', 'público', 'fase-29'],
        dod: [
          ok('TRANSLATED_ROUTES como única fuente de verdad de qué existe en inglés; localizedHref cae al español si no hay traducción.'),
          ok('El hreflang y el sitemap solo anuncian idiomas en los que la página existe de verdad.'),
          ok('El middleware redirige GET/HEAD de /en sin traducir a la versión en español con 302, no 308.'),
          ok('tests/i18n-routing.test.ts cruza la lista contra los archivos reales de src/pages/en/ en las dos direcciones.'),
        ],
      },
      {
        id: 'PF-I18-04', titulo: 'Como traductor del sitio, quiero que falte una clave rompa el build y no la página',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-25', tags: ['i18n', 'calidad', 'fase-29'],
        dod: [
          ok('en.ts declarado con satisfies sobre el diccionario español: astro check falla si falta un par.'),
          ok('tests/i18n-dictionary.test.ts detecta claves huérfanas y valores en inglés idénticos al español.'),
          ok('src/i18n/format.ts centraliza fechas, números y moneda por locale, con COP explícito para que no se lea como dólares.'),
        ],
        // El grueso del contenido (notas, /docs, LAB, datos en BD y assets)
        // sigue pendiente: ver docs/plan-i18n-en.md.
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-latencia-demo',
    fase: 'Fase 30 · Coste de las consultas de /status y demo encendida',
    nombre: 'Índices, lectura por lotes dentro del techo de Turso y siembra de la demo',
    rango: '28–29 jul 2026',
    ghSince: '2026-07-28',
    ghUntil: '2026-07-29',
    commits: 14,
    resumen:
      'La gráfica de latencia de /status pedía el historial reciente monitor por monitor: una consulta por monitor en cada carga de una página pública y cacheada. Se reescribe como una sola lectura con UNION ALL, se añaden los índices compuestos que faltaban en monitor_checks y ci_runs, y se ajusta el Cache-Control de la API. Al probarlo apareció el límite real: Turso corta los compound SELECT en 50 ramas, así que la versión "una rama por monitor" habría sido un 500 en /status el día que existan 51 monitores - se resuelve leyendo por lotes, con un test que ejerce ese techo en vez de confiar en que no se alcance. En paralelo se encendió la demo pública en producción, y re-sembrarla destapó un bug propio: el pragma que apaga las FK viajaba en su propia sesión HTTP contra Turso y se perdía, así que los drop table fallaban.',
    historias: [
      {
        id: 'PF-LT-01', titulo: 'Como visitante de /status, quiero que la página no pague una consulta por monitor para pintar la latencia',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-28', tags: ['rendimiento', 'observabilidad', 'público', 'fase-30'],
        dod: [
          ok('recentLatency lee el historial de todos los monitores por lotes, no uno por consulta.'),
          ok('Índices compuestos en monitor_checks (monitorId, at) y en ci_runs (createdAt), con migración aditiva.'),
          ok('Cache-Control ajustado en /api/status/latency.'),
          ok('tests/latency.test.ts cubre el techo de 50 términos por compound SELECT de Turso y los ids duplicados.'),
        ],
      },
      {
        id: 'PF-LT-02', titulo: 'Como visitante, quiero recorrer la demo del panel con datos que no parezcan abandonados',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-29', tags: ['demo', 'operación', 'fase-30'],
        dod: [
          ok('Variables de la base demo en Production y Preview; base re-sembrada con 90 días de historial que terminan hoy.'),
          ok('resetSchema usa executeMultiple: contra Turso por HTTP cada execute viaja en su propia sesión y el pragma de foreign_keys se perdía.'),
          ok('Verificado en los dos backends (Turso y archivo local), dos corridas seguidas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-portal-vivo',
    fase: 'Fase 31 · El portal deja de estar congelado en el instante del SSR',
    nombre: 'Digest en vivo, campana de notificaciones y feed de actividad por proyecto',
    rango: '29–30 jul 2026',
    ghSince: '2026-07-29',
    ghUntil: '2026-07-30',
    commits: 69,
    resumen:
      'El portal servía datos de tiempo real (los checks entran cada ~5 min) en una interfaz que no se movía hasta recargar. Se cierra con polling de un digest, no con SSE ni WebSockets: Turso no tiene pub/sub, así que el servidor tendría que sondear igual y encima pagando la conexión abierta. Un único ciclo en el layout emite un CustomEvent y lo escuchan tres suscriptores (campana, dashboard e hilo abierto), así que tres partes de la página se refrescan con una sola petición. Detrás llega el feed de actividad: portal_activity con clientId denormalizado a propósito, porque la consulta más caliente del portal no debe depender de un JOIN, y un emisor fire-and-forget cableado en los cinco puntos que ya notificaban. El tipo deploy se quedó fuera y está declarado como tal: ci_runs no tiene projectId y atribuir una corrida a un cliente exigiría cambiar el modelo.',
    historias: [
      {
        id: 'PF-PV-01', titulo: 'Como cliente, quiero ver la respuesta a mi mensaje sin recargar la página',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-29', tags: ['portal', 'tiempo-real', 'fase-31'],
        dod: [
          ok('portalLiveDigest() sobre los helpers existentes: cero SQL nuevo.'),
          ok('GET /api/portal/live con rate limit por sesión (10/min) y no-store.'),
          ok('Ciclo de 20 s con pausa por visibilidad y backoff 20→300 s; fail-open silencioso.'),
          ok('Un CustomEvent y tres suscriptores: campana, dashboard e hilo abierto.'),
          ok('tests/portal-live.test.ts con libSQL real: aislamiento entre clientes, rol billing sin mensajes, projectId ajeno cae al propio.'),
        ],
      },
      {
        id: 'PF-PV-02', titulo: 'Como cliente, quiero una línea de tiempo de lo que ha pasado en mi proyecto',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-30', tags: ['portal', 'tiempo-real', 'fase-31'],
        dod: [
          ok('Migración aditiva de portal_activity con sus índices; clientId denormalizado para no depender de un JOIN.'),
          ok('recordActivity() fire-and-forget cableado en los cinco puntos que ya notificaban; nunca lanza.'),
          ok('Feed en /portal (últimas 15) y /portal/actividad con filtro y paginación por cursor.'),
          ok('Las entradas se apagan desde /admin/portal/actividad en vez de borrarse.'),
          ok('tests/portal-activity.test.ts: aislamiento, cursor que no repite ni salta filas, interruptor de visibilidad.'),
        ],
      },
      {
        id: 'PF-PV-03', titulo: 'Como cliente con lector de pantalla, quiero enterarme de lo que cambia solo',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-29', tags: ['portal', 'accesibilidad', 'fase-31'],
        dod: [
          ok('La región aria-live existente anuncia también lo que llega por el digest.'),
          ok('motion-reduce en la barra de avance.'),
          ok('Guard de demo: el digest late en modo demo pero leyendo de la base de demo, con casos en tests/portal-demo.test.ts, tests/portal-paths.test.ts y un e2e.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-i18n-cierre',
    fase: 'Fase 32 · El inglés deja de ser solo la marca',
    nombre: 'Cierre del plan bilingüe: /status, /demo, /log, /paginas-web, OG en inglés y contenido de BD',
    rango: '29–30 jul 2026',
    ghSince: '2026-07-29',
    ghUntil: '2026-07-30',
    commits: 97,
    resumen:
      'La Fase 29 dejó traducidas las siete páginas de marca; el resto del sitio seguía en español bajo un prefijo que prometía inglés. Se completan las fases 7–9 del plan: /status con sus etiquetas de tiempo relativo, /demo, /log de ingeniería, /paginas-web con precios y perfiles, y el formulario de contacto llevando el locale hasta la notificación. Lo que no era texto estático pedía otra pieza: el contenido que vive en la base (títulos y descripciones de proyecto) se traduce con campos opcionales y un helper de localización, de modo que un proyecto sin traducción cae al español en vez de dejar un hueco. Las imágenes OG ganaron variante inglesa, y el selector de idioma pasó de un enlace a un componente propio.',
    historias: [
      {
        id: 'PF-I18-05', titulo: 'Como visitante anglófono, quiero que las páginas de producto y estado estén en mi idioma, no solo la portada',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-29', tags: ['i18n', 'público', 'fase-32'],
        dod: [
          ok('/status, /demo, /log y /paginas-web traducidas y dadas de alta en TRANSLATED_ROUTES.'),
          ok('Tiempos relativos y fechas por locale, sin cadenas en español coladas en la versión inglesa.'),
          ok('El formulario de contacto envía el locale y la notificación lo refleja.'),
          ok('tests/i18n-dictionary.test.ts y tests/i18n-routing.test.ts cubren las claves y rutas nuevas.'),
        ],
      },
      {
        id: 'PF-I18-06', titulo: 'Como visitante anglófono, quiero que los proyectos del portafolio no vuelvan al español a mitad de página',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-30', tags: ['i18n', 'crm', 'fase-32'],
        dod: [
          ok('Campos opcionales de título y descripción en inglés en el contenido de la base.'),
          ok('Helper de localización que cae al español cuando falta la traducción, en vez de dejar el hueco.'),
          ok('ProjectCard y la página de proyecto localizan título, descripción, estado y avance.'),
          ok('Variantes inglesas de las imágenes Open Graph.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-uml-docker',
    fase: 'Fase 33 · Las notaciones que Mermaid no dibuja, y el entorno como código',
    nombre: 'Diagramas UML de despliegue, comunicación, actividades y componentes con motor propio; devcontainer y libSQL en contenedor',
    rango: '30 jul 2026',
    ghSince: '2026-07-30',
    ghUntil: '2026-07-31',
    commits: 93,
    resumen:
      'Cuatro diagramas UML más, con el enfoque ya probado en BPMN: modelo tipado en src/data, motor de layout propio en src/lib, SVG generado en el servidor y geometría verificada por tests. Mermaid se descartó por incapacidad y no por gusto: no tiene diagrama de comunicación ni de despliegue, y su flowchart no es notación de actividad. La sorpresa fue /docs/diagrama-componentes, que llevaba meses siendo un flowchart de despliegue sin una sola interfaz declarada (es decir, la otra vista duplicada); se rehízo con interfaces provistas y requeridas, y un test falla si algún componente vuelve a nombrar un proveedor de infraestructura. Los tests verifican la notación, no solo la geometría: toda decisión con guarda en cada salida, ninguna unión con dos, ningún nodo inalcanzable, numeración decimal sin huérfanos. En paralelo entra Docker donde sí aporta (entorno reproducible y libSQL real en pruebas) y explícitamente no como runtime de producción.',
    historias: [
      {
        id: 'PF-UML-01', titulo: 'Como evaluador, quiero ver la vista de red y las interacciones en notación UML de verdad',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-30', tags: ['documentación', 'uml', 'fase-33'],
        dod: [
          ok('Diagrama de despliegue con nodos «device»/«executionEnvironment», artefactos y caminos de comunicación con su protocolo.'),
          ok('Cuatro diagramas de comunicación con numeración decimal, enlazados en ambos sentidos con los de secuencia.'),
          ok('Tres diagramas de actividades con particiones, bifurcación concurrente y bucle de reintento.'),
          ok('SVG generado en el servidor desde modelos tipados; el navegador no ejecuta JavaScript para dibujarlos.'),
        ],
      },
      {
        id: 'PF-UML-02', titulo: 'Como responsable de la documentación, quiero que un diagrama mal formado falle en CI y no en la sustentación',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-30', tags: ['documentación', 'uml', 'testing', 'fase-33'],
        dod: [
          ok('54 tests de geometría y notación en tests/uml-{activity,communication,deployment,component}.test.ts.'),
          ok('Geometría: nada encimado, ninguna transición atravesando una figura ajena, todo elemento dentro de su nodo o partición.'),
          ok('Notación: decisiones con al menos dos salidas y todas con guarda, uniones con una sola salida, ningún final con transiciones salientes, ningún nodo inalcanzable.'),
          ok('/docs/diagrama-componentes rehecho como diagrama de componentes real; un test falla si vuelve a nombrar infraestructura.'),
        ],
      },
      {
        id: 'PF-DK-01', titulo: 'Como desarrollador, quiero que clonar el repositorio produzca el mismo entorno en cualquier máquina',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-07-30', tags: ['infraestructura', 'docker', 'fase-33'],
        dod: [
          ok('.devcontainer/ con Node 22.12 exacto, Chromium de Playwright preinstalado y usuario no-root.'),
          ok('Imágenes pineadas por digest, no por tag: una reproducibilidad que depende de que nadie mueva latest no lo es.'),
          ok('compose.yaml levanta dos servidores sqld (principal y demo), como en producción, con npm run db:up.'),
          ok('Contenedores con cap_drop ALL y solo las capacidades medidas como imprescindibles.'),
          ok('Documentado que Docker no es ni debe ser el runtime de producción: contenerizar la app perdería edge, previews y rollback automático.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-presentaciones',
    fase: 'Fase 34 · Proyectar sin gastar servidor',
    nombre: 'Presentaciones con PIN en la raíz, control remoto desde el celular y público en sincronía',
    rango: '6 ago 2026',
    ghSince: '2026-08-06',
    ghUntil: '2026-08-07',
    commits: 1,
    resumen:
      'Se reemplaza entero el sistema de presentaciones (imágenes PNG por proyecto, sincronizadas por polling) por decks HTML autónomos con sesiones efímeras. Tres vistas sobre una misma sesión (proyector, control remoto y público) y un PIN de cuatro caracteres servido en la raíz del dominio. El estado vivo sale de Turso y pasa a Redis con TTL; el tiempo real se resuelve sin sostener ni una sola invocación abierta durante la charla.',
    historias: [
      {
        id: 'PF-PR-01', titulo: 'Como presentador, quiero proyectar desde cualquier pantalla y controlarla desde mi celular',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-06', tags: ['presentaciones', 'redis', 'tiempo-real', 'fase-34'],
        dod: [
          ok('Tres vistas sobre una sesión: /present/[sessionId] proyecta, /remote/[sessionId] controla y /[pin] sigue en sincronía.'),
          ok('El control remoto no carga el iframe del deck: las notas salen de deck_slides, extraídas al subir el archivo.'),
          ok('Layout de dos mitades sin scroll, botones de 72 px, Wake Lock y vibración corta, todo con degradación silenciosa.'),
          ok('El deck se sirve desde /decks/[id].html (mismo origen) porque el control por DOM del iframe no funciona contra una URL de blob.'),
        ],
      },
      {
        id: 'PF-PR-02', titulo: 'Como público, quiero seguir la presentación en mi dispositivo escaneando un QR',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-06', tags: ['presentaciones', 'público', 'fase-34'],
        dod: [
          ok('PIN de cuatro caracteres, dos letras y dos dígitos, sin i/l/o ni 0/1: 203.136 combinaciones y forma inconfundible con una ruta del sitio.'),
          ok('/[pin] es la última ruta en resolver; lo que no tiene forma de PIN devuelve el 404 normal sin llegar a consultar Redis.'),
          ok('Generación con reintento contra rutas reservadas y PIN vivos; un test cruza la lista de reservadas contra los archivos de src/pages.'),
          ok('Vista de solo lectura: sin controles, sin notas y con el teclado del deck neutralizado dentro del iframe.'),
        ],
      },
      {
        id: 'PF-PR-03', titulo: 'Como responsable del coste, quiero tiempo real sin una invocación abierta por espectador',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-06', tags: ['presentaciones', 'arquitectura', 'coste', 'fase-34'],
        dod: [
          ok('El público se suscribe DIRECTAMENTE al bus de Upstash con un token de solo lectura; Vercel solo trabaja al crear la sesión, al dar el snapshot y en cada comando.'),
          ok('Dos bases separadas: estado (privada, con el secreto del presentador) y bus (token público, solo números de slide).'),
          ok('Tres capas de sincronía: bus, resincronización cada 10 s y polling de rescate - pub/sub no garantiza entrega.'),
          ok('El servidor es la fuente de verdad: valida rango, persiste y reemite; el cliente descarta mensajes con versión anterior.'),
          ok('tests/present-sync.test.ts levanta dos clientes y comprueba que el salto llega a ambos, en orden, y que sin secreto no se mueve nada.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-tracker-aprendizaje',
    fase: 'Fase 35 · Medir el aprendizaje, no declararlo',
    nombre: 'Tracker de especialización técnica: racha, meta semanal, temario y logros derivados',
    rango: '8 ago 2026',
    ghSince: '2026-08-08',
    ghUntil: '2026-08-09',
    commits: 2,
    resumen:
      'El panel gana un tracker privado de especialización, estrenado con .NET/C#. El Evolution Path ya listaba formación, pero con checkboxes sobre contenido estático: no decía cuánto tiempo se había invertido ni si el hábito se sostenía. Aquí lo que se persiste es la sesión de práctica (día, minutos, tema y qué se entendió), y todo lo demás (racha, meta semanal, mapa de calor, porcentaje del temario y logros) se calcula sobre eso en un módulo puro. Multi-track desde el diseño: añadir otra tecnología es una fila, no una migración.',
    historias: [
      {
        id: 'PF-AP-01', titulo: 'Como aprendiz, quiero registrar cada sesión de práctica y ver si el hábito se sostiene',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['aprendizaje', 'panel', 'fase-35'],
        dod: [
          ok('Registro de sesión con día, minutos, tema, bitácora y hito relacionado; tres tablas nuevas (skill_tracks, skill_sessions, skill_milestones) en migración aditiva.'),
          ok('Racha con día de gracia: si la última sesión fue ayer sigue viva y se marca "en juego", en vez de romperse a las 00:00 de un día que apenas empieza.'),
          ok('Meta semanal configurable con lo que falta y el ritmo por día necesario para llegar antes del domingo.'),
          ok('Mapa de calor de 26 semanas con intensidad relativa al mejor día de la ventana, no a umbrales fijos.'),
        ],
      },
      {
        id: 'PF-AP-02', titulo: 'Como aprendiz, quiero un temario concreto en vez de una intención vaga de "aprender .NET"',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['aprendizaje', 'contenido', 'fase-35'],
        dod: [
          ok('Temario semilla de 28 hitos en 8 áreas, de fundamentos de C# a desplegar una API real, con dos hitos de proyecto insignia.'),
          ok('La siembra es idempotente por título: volver a dispararla añade los hitos nuevos de la plantilla sin duplicar ni pisar el estado de los cerrados.'),
          ok('Los hitos se editan desde el panel una vez sembrados; la plantilla en src/data/track-dotnet.ts no vuelve a tocar un track existente.'),
        ],
      },
      {
        id: 'PF-AP-03', titulo: 'Como responsable de que el dato sea correcto, quiero que la racha no dependa de la zona horaria del servidor',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['aprendizaje', 'correctitud', 'testing', 'fase-35'],
        dod: [
          ok('Los días se guardan como clave de calendario "YYYY-MM-DD" en zona de Bogotá, no como timestamp: el servidor corre en UTC y una sesión de las 8 de la noche caería en el día siguiente, partiendo la racha.'),
          ok('Los logros se derivan de las sesiones en cada render en vez de persistirse: una tabla de badges se desincroniza al borrar una sesión mal registrada.'),
          ok('Cada logro queda fechado en el día en que se cumplió (cruce del umbral acumulado, cierre de la racha), no en el día en que se consulta el panel.'),
          ok('tests/skills.test.ts: 31 casos sobre el módulo puro, incluidos cambio de mes, año bisiesto, fin de año, corte de racha a los dos días y niveles relativos del mapa de calor.'),
        ],
      },
      {
        id: 'PF-AP-04', titulo: 'Como dueño del sitio, quiero poder mostrar el avance sin publicar mi bitácora',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['aprendizaje', 'opsec', 'i18n', 'fase-35'],
        dod: [
          ok('Visibilidad por track (is_public, privado por defecto); /certifications publica solo el agregado: horas, porcentaje del temario y mejor racha.'),
          ok('La bitácora, las fechas de cada sesión y los hitos individuales no salen del panel, misma regla de OPSEC que /status.'),
          ok('Un track recién sembrado y sin sesiones no aparece en público: cero horas y cero por ciento no dicen nada bueno.'),
          ok('Sección traducida en los dos diccionarios (es/en), que es lo que exige la paridad de claves de npx astro check.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-capacitacion-ia',
    fase: 'Fase 36 · Capacitación en IA como línea de negocio',
    nombre: 'Banco de recursos con acceso por código de grupo y landing de capacitación',
    rango: '8 ago 2026',
    ghSince: '2026-08-08',
    ghUntil: '2026-08-09',
    commits: 1,
    resumen:
      'La capacitación en uso de inteligencia artificial deja de ser una charla suelta y pasa a ser un módulo con producto, material permanente y cara pública. El eje no es la presentación (esa ya vivía en /admin/presentaciones y aquí solo se referencia) sino lo que se queda con la gente después: un banco general de guías, prompts, plantillas y checklists, público lo que capta y reservado con código de grupo lo que se entrega al que asistió. Los ejercicios interactivos se quedan fuera por decisión explícita: se construyen alineados al modelo de negocio de cada cliente y entran al banco como enlace.',
    historias: [
      {
        id: 'PF-CP-01', titulo: 'Como capacitador, quiero que el material siga sirviendo cuando termina la sesión',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['capacitacion', 'panel', 'publico', 'fase-36'],
        dod: [
          ok('Tres tablas nuevas en migración aditiva: training_programs (catálogo), training_resources (banco) y training_access_codes (grupos).'),
          ok('Banco público en /capacitacion con detalle por recurso; el contenido es markdown en base de datos, renderizado en el servidor con un subconjunto propio que escapa el HTML antes de formatear.'),
          ok('Las presentaciones no se duplican: un recurso de tipo deck referencia la tabla decks, que sigue siendo la única fuente de verdad del material proyectable.'),
          ok('La previsualización del panel usa el mismo renderizador que la página pública, para que no sea una previsualización que miente.'),
        ],
      },
      {
        id: 'PF-CP-02', titulo: 'Como asistente, quiero entrar al material de mi grupo sin crear otra cuenta',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['capacitacion', 'seguridad', 'fase-36'],
        dod: [
          ok('Código de grupo que se dicta al cerrar la sesión, con alfabeto sin caracteres ambiguos (sin O/0, I/1/l, S/5) y normalizado al comparar; se canjea por un pase firmado de 30 días, sin correo ni cuenta.'),
          ok('El id del código viaja dentro de lo firmado y se revalida contra la base en cada request: revocar corta el acceso de esa cohorte al instante, sin tocar el de las demás.'),
          ok('Único punto del repo que falla CERRADO: sin poder confirmar que el código sigue vivo se cae al banco público, porque abrir publicaría material restringido en una respuesta cacheable.'),
          ok('El canje devuelve el mismo mensaje para código inexistente, vencido, revocado o mal escrito, y lleva rate limit propio (10/min por IP) sobre el mismo enforcement durable de los links de cobro.'),
          ok('tests/capacitacion.test.ts: 35 casos. Firma con otro secreto, sin secreto, vencimiento reescrito, id de cohorte reescrito y tokens malformados, todos rechazados sin lanzar.'),
        ],
      },
      {
        id: 'PF-CP-03', titulo: 'Como visitante, quiero entender qué se contrata antes de escribir',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-08', tags: ['capacitacion', 'publico', 'comercial', 'fase-36'],
        dod: [
          ok('Landing /capacitacion-ia con los programas publicados desde el panel: formato, nivel, duración, objetivos, temario desplegable y nota de precio. Ningún dato del catálogo se escribe en el .astro.'),
          ok('Si la lectura del catálogo falla, la landing sigue sirviendo hero, proceso y contacto en vez de caer.'),
          ok('El material del grupo va con noindex y Cache-Control private, no-store: la respuesta depende de una cookie y una copia compartida se le serviría a quien no tiene pase.'),
          ok('capacitacion y capacitacion-ia registradas en RESERVED_ROOT_SEGMENTS: son rutas de un segmento en la raíz y competían con el espacio de los PIN de presentación. Lo cazó el test del repo, no una revisión.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-coste-resiliencia',
    fase: 'Fase 37 · Coste acotado, degradación elegante y respaldo verificable',
    nombre: 'Lo que se rompió cuando el sitio dejó de ser gratis de leer',
    rango: '10-12 ago 2026',
    ghSince: '2026-08-10',
    ghUntil: '2026-08-13',
    commits: 24,
    resumen:
      'Una corrida de k6 contra localhost, pero con el dev server leyendo de la Turso de producción, agotó los 7.500 millones de filas de la cuota mensual. El incidente destapó tres problemas independientes que llevaban meses ahí sin dar señal: el coste por render de /status crecía con la antigüedad del sistema, una sola consulta caída bastaba para que la portada devolviera 404, y el backup diario llevaba un mes sin producir un solo archivo mientras el panel de Vercel lo pintaba en verde. Los tres se arreglan por separado porque no comparten causa, y los tres terminan con una prueba que falla antes del deploy en vez de con una nota de "tener cuidado".',
    historias: [
      {
        id: 'PF-CR-01', titulo: 'Como responsable del coste, quiero que una página pública lea lo mismo el primer día que el año siguiente',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-10', tags: ['coste', 'observabilidad', 'rendimiento', 'fase-37'],
        dod: [
          ok('Tabla monitor_daily con un resumen precalculado por monitor y día, alimentada por un cron nuevo (/api/cron/monitor-rollup); /status lee ~720 filas de resumen más el día en curso en vez de agregar los 90 días crudos de monitor_checks.'),
          ok('Medido contra la sqld local: 5.912 filas recorridas por render antes, 552 después.'),
          ok('Los contadores del resumen son exactos y aditivos; la latencia no, porque un percentil no se suma, así que cada día guarda un histograma de 32 cubos del que sale el p95 de la ventana, dentro del 7,4% del exacto que devolvía la window function.'),
          ok('La escalera de cubos es geométrica y no lineal: en un percentil importa el error relativo, y la primera versión lineal pintaba 2450 ms un p95 real de 2030.'),
          ok('tests/monitor-rollup.test.ts cubre histograma, percentil y agregación por día UTC.'),
        ],
      },
      {
        id: 'PF-CR-02', titulo: 'Como responsable del coste, quiero que una prueba de carga no pueda alcanzar la base real',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-10', tags: ['k6', 'lab', 'coste', 'fase-37'],
        dod: [
          ok('El health check declara contra qué base está sirviendo el objetivo, y los perfiles de k6 (carga y estrés) se niegan a arrancar un solo usuario virtual si esa base no es local.'),
          ok('La guarda vive en el arranque de la prueba, no en la documentación: apuntar a localhost no basta cuando el dev server detrás puede estar conectado a Turso.'),
          ok('tests/db-target.test.ts cubre la detección de base local.'),
        ],
      },
      {
        id: 'PF-CR-03', titulo: 'Como visitante, quiero que el sitio siga en pie cuando la base no responde',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-11', tags: ['resiliencia', 'publico', 'fase-37'],
        dod: [
          ok('safeQuery: una consulta que falla en una página pública devuelve su valor de reemplazo y el dato se pinta como ausente, nunca como error y mucho menos como 404.'),
          ok('Aplicado a las 23 consultas de las cinco páginas públicas con datos (portada, /status, /security, /certifications, /engineering); no queda ninguna consulta desnuda.'),
          ok('Cada fallo se registra con etiqueta en el log del servidor: degradar para el visitante no puede significar degradar en silencio para quien opera.'),
          ok('Excluido a propósito del panel, el portal y todo lo que cobra o autentica, donde un dato ausente en silencio es peor que un error visible.'),
        ],
      },
      {
        id: 'PF-CR-04', titulo: 'Como dueño de los datos, quiero saber si el backup diario realmente se está haciendo',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-12', tags: ['backup', 'crons', 'fase-37'],
        dod: [
          ok('Descubierto con el store de Blob vacío: un mes sin un solo archivo. Dos fallos que se tapaban entre sí: el endpoint vivía bajo /api/admin/, donde el middleware exige sesión y el cron se llevaba un 302; y el handler del backup era POST mientras que los crons de Vercel disparan GET, con lo que la petición diaria caía en el GET de "listar backups" y devolvía 200.'),
          ok('El backup se mueve a /api/cron/backup con Bearer CRON_SECRET, y es el único cron del repo que NO es fail-open: devuelve 500 cuando falla, porque un cron que solo puede responder 200 no está verificado, está silenciado.'),
          ok('tests/crons.test.ts recorre cada entrada de vercel.json y afirma las cuatro condiciones que fallaban: la ruta existe, exporta GET, comprueba CRON_SECRET y no cuelga del gate de /api/admin. Ninguna necesita desplegar para comprobarse.'),
          ok('La ruta del cron queda vetada en la demo, cubierto por tests/demo.test.ts.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-runbook-turso',
    fase: 'Fase 38 · El incidente de cuota no se cierra arreglando el código, se cierra con un runbook',
    nombre: 'Datos sintéticos verificables y el camino de recuperación completo',
    rango: '15-16 ago 2026',
    ghSince: '2026-08-15',
    ghUntil: '2026-08-16',
    commits: 35,
    resumen:
      'Continuación de la Fase 37: arreglado el código, faltaba el procedimiento para cuando vuelva a pasar. docs/runbook-cuota-turso.md documenta la causa exacta (filas ESCANEADAS, no consultas devueltas), la regla que la evita y dos caminos de recuperación. Para probar el modo respaldo sin esperar a que la cuota se agote de verdad, un script siembra historial de monitoreo sintético pero determinista, reutilizando el mismo agregador que corre en producción. De paso, /status y /engineering dejaron de agregar 24h crudas de monitor_checks/web_vitals en cada apertura, y el poll de /status y /docs/pipeline-en-vivo se detiene con la pestaña oculta.',
    historias: [
      {
        id: 'PF-RT-01', titulo: 'Como responsable del incidente, quiero un procedimiento escrito para la próxima vez que la cuota se agote',
        tipo: 'tarea', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-15', tags: ['runbook', 'coste', 'fase-38'],
        dod: [
          ok('docs/runbook-cuota-turso.md documenta qué pasó (86.000 filas leídas por llamada a /api/now.ts pese a devolver un único número), la regla que lo evita (ningún agregado público sobre ventanas >24h sin rollup) y que es la tercera vez que el mismo patrón agota la cuota.'),
          ok('Dos caminos de recuperación documentados: aguantar hasta el corte del ciclo (la capa de respaldo de RNF-27 se apaga sola) o mudar a una base nueva, con el requisito de que ENCRYPTION_KEY debe coincidir para no perder la bóveda.'),
          ok('/api/now.ts (error budget) y /api/engineering/live.ts pasan a leer de monitor_daily en vez de agregar monitor_checks/web_vitals crudos; este último además cambia no-store por s-maxage=30.'),
        ],
      },
      {
        id: 'PF-RT-02', titulo: 'Como quien prueba el modo respaldo, quiero historial de monitoreo sin esperar un incidente real',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-15', tags: ['datos-sinteticos', 'testing', 'fase-38'],
        dod: [
          ok('scripts/seed-monitor-history.mjs genera sondeos en memoria y los pasa por aggregateChecks, el mismo módulo real de rollup que usa el cron en producción: el histograma queda con los mismos cubos.'),
          ok('90 días de monitor_daily (~900 filas) pero solo 2 días de monitor_checks (~5.700): sembrar 90 días de crudo para alimentar los 40 puntos de la mini-gráfica EKG habría repetido el mismo error de volumen que causó el incidente.'),
          ok('El azar es determinista (derivado de monitor+instante): dos corridas producen el mismo p95, y el perfil de latencia no se realimenta de monitors.last_response_ms para no derivar entre pasadas.'),
          ok('scripts/restore-backup.mjs repuebla las tablas de negocio desde el último backup de Blob con --dry-run obligatorio antes de escribir, y se niega a pisar tablas con filas salvo --forzar.'),
        ],
      },
      {
        id: 'PF-RT-03', titulo: 'Como visitante en modo respaldo, quiero que /status y el poll no sigan trabajando cuando no los veo',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-16', tags: ['rendimiento', 'fase-38'],
        dod: [
          ok('El poll de /status (30s) y el de /docs/pipeline-en-vivo (6s → 15s) se detienen con la pestaña oculta (Page Visibility API).'),
          ok('DESTINOS_RESPALDO deja deliberadamente FUERA los tres servicios pausados a mano en Vercel (DEPLOYMENT_PAUSED) mientras dura el ahorro de cuota: sondearlos los pintaría "Caído" durante semanas por una decisión operativa, no por una avería, y un panel de estado que reporta como incidente algo que su dueño apagó a propósito enseña a ignorarlo.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-reportes-pruebas',
    fase: 'Fase 39 · La evidencia de testing deja de vivir solo en la terminal',
    nombre: 'Instantánea de la corrida real, referencia de reporters y hallazgos de k6 publicados',
    rango: '18-21 ago 2026',
    ghSince: '2026-08-18',
    ghUntil: '2026-08-21',
    commits: 51,
    resumen:
      '/docs/testing declaraba 937 tests cuando la suite ya iba por 1181, y la propia pirámide se contradecía con la tabla de niveles: cifras escritas a mano, justo lo que RF-703 promete que no pasa. scripts/report-tests.mjs convierte el reporte JUnit de una corrida real en una instantánea versionada (src/data/ejecucion-pruebas.json) que alimenta /docs/ejecucion-pruebas y las métricas de testing.ts, más un informe HTML autocontenido para proyectar. /docs/reportes-pruebas documenta los 7 reporters de Vitest con su salida real y la tabla de equivalencias con Maven (Surefire/JaCoCo/PIT). En paralelo, las corridas de k6 (Fase 5 del LAB) terminaron de producir sus hallazgos H-01..H-05 y quedaron reflejados en RF-505. Cierra con el refresco de logos de marca y prerendering para páginas estáticas de documentación.',
    historias: [
      {
        id: 'PF-EP-01', titulo: 'Como jurado, quiero que las cifras de /docs/testing sean la corrida real, no un número escrito a mano',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-21', tags: ['testing', 'documentacion', 'fase-39'],
        dod: [
          ok('scripts/report-tests.mjs lee el XML JUnit de "npx vitest run --reporter=junit" y genera src/data/ejecucion-pruebas.json (versionado, porque coverage/ e informes/ están en .gitignore y Vercel no puede leer lo que no está en el repo) más un informe HTML autocontenido.'),
          ok('/docs/ejecucion-pruebas publica el total real de la última regeneración (1181 tests y 0 fallos en la entrega del 21 ago; 1200 en 70 archivos tras regenerarla el 26 ago), duración por nivel, distribución logarítmica de tiempos y las 12 pruebas más lentas.'),
          ok('METRICAS_REFERENCIA, NIVELES y PIRAMIDE en src/data/testing.ts pasan a derivarse de la instantánea (EJECUCION) en vez de tener sus propios números, que era justo la fuente de la contradicción (724 vs 777 tests en dos tablas distintas del mismo documento).'),
        ],
      },
      {
        id: 'PF-EP-02', titulo: 'Como quien entrega evidencia, quiero explicar qué log produce cada reporter antes de citarlo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-23', tags: ['testing', 'documentacion', 'fase-39'],
        dod: [
          ok('/docs/reportes-pruebas documenta los 7 reporters de Vitest (default, verbose, dot, tap-flat, junit, json, html) con salida real capturada de tests/phone.test.ts, no reescrita, incluida la anatomía de un fallo provocado a propósito.'),
          ok('Tabla de equivalencias con el instrumental de Java (Surefire, JaCoCo, PIT), porque el vocabulario estándar de pruebas viene de Maven y los nombres coinciden solo a medias.'),
          ok('Documentado con el error literal que devuelve el reporter html si falta la dependencia @vitest/ui.'),
        ],
      },
      {
        id: 'PF-EP-03', titulo: 'Como responsable del LAB, quiero los hallazgos de las corridas de k6 reflejados donde se sustenta',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-21', tags: ['k6', 'lab', 'fase-39'],
        dod: [
          ok('RF-505 actualizado con los hallazgos H-01 a H-05 de la corrida de referencia: el colapso es de concurrencia, no hay margen amplio entre nivel sano y roto, y sin ventana de enfriamiento la recuperación puede no completarse en 120s.'),
          ok('lab/k6/estres.js deja de falsear "CPU 0%" cuando el propio endpoint de muestreo (proceso.ts) se satura bajo la prueba; ahora distingue explícitamente "sin dato".'),
          ok('Prerendering habilitado en páginas estáticas de /docs para alinear el comportamiento de build con la realidad de producción.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-diagrama-red',
    fase: 'Fase 40 · La pregunta que el diagrama de despliegue no responde',
    nombre: 'Diagrama de red por zonas de confianza',
    rango: '23-24 ago 2026',
    ghSince: '2026-08-23',
    ghUntil: '2026-08-24',
    commits: 54,
    resumen:
      'El diagrama de despliegue (RF-707) dice dónde corre cada cosa; faltaba la pregunta de operación: qué puede alcanzar a qué, y qué lo filtra. Motor de layout propio (src/lib/red-layout.ts) que agrupa hosts en zonas de confianza (Internet, perímetro, cómputo, datos gestionados, terceros salientes) y dibuja los flujos dirigidos entre ellas con protocolo, puerto y controles. UML 2.5.1 no tiene vista de red, así que se modela aparte del diagrama de despliegue en vez de forzarlo en una notación que no la contempla.',
    historias: [
      {
        id: 'PF-DR-01', titulo: 'Como jurado, quiero ver qué zona puede alcanzar a cuál y con qué protocolo, no solo dónde corre cada nodo',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-23', tags: ['diagramas', 'seguridad', 'fase-40'],
        dod: [
          ok('src/data/red.ts modela zonas (con nivel de confianza), hosts y flujos dirigidos; src/lib/red-layout.ts calcula la geometría reutilizando el motor genérico del BPMN (corte de texto, polilíneas redondeadas).'),
          ok('NetworkDiagram.astro renderiza el SVG en el servidor; /docs/diagrama-red lo publica con la tabla de controles por cruce de frontera.'),
          ok('OPSEC respetado: solo entra lo ya público (puertos estándar, protocolos, proveedores y controles por categoría), nunca umbrales de rate limit ni nombres de reglas de detección.'),
        ],
      },
      {
        id: 'PF-DR-02', titulo: 'Como autor del modelo, quiero que un flujo no pueda saltarse un perímetro sin que el test lo note',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-24', tags: ['testing', 'geometria', 'fase-40'],
        dod: [
          ok('tests/red.test.ts verifica geometría (zonas sin solaparse, host dentro de su zona, ninguna traza atravesando una zona ajena a sus extremos, rótulos sin encimarse) y notación (todo flujo con protocolo, todo cruce con puerto y al menos un control, ningún host aislado).'),
          ok('Regla dura verificada con tres pruebas hostiles a propósito: un flujo que se salta el perímetro, un cruce sin control y un host huérfano, exigiendo que el verificador los detecte.'),
          ok('findLayoutIssues corregido para usar bboxZona (la caja real, incluida la cabecera de la zona) tras encontrar cabeceras encimadas que la primera versión no detectaba.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-sena-etapa-productiva',
    fase: 'Fase 41 · Una calculadora personal para la propia etapa productiva',
    nombre: 'Hitos de la etapa productiva SENA y recordatorio por correo',
    rango: '25-26 ago 2026',
    ghSince: '2026-08-25',
    ghUntil: '2026-08-26',
    commits: 31,
    resumen:
      'Herramienta personal (no un requisito del producto evaluado): página /ep, sin enlace en el nav y sin valor de indexación, que calcula los hitos de la propia etapa productiva SENA de Mike (visita de concertación a los 15 días, una bitácora por mes, visita parcial y cierre) a partir del tipo de programa y la fecha de inicio, con exportación a calendario (.ics) y enlace para compartir. Un cron diario recalcula los hitos de la suscripción activa y avisa por correo los que se acercan, reutilizando notify.ts y el patrón de crons fail-open del resto del repo.',
    historias: [
      {
        id: 'PF-SP-01', titulo: 'Como aprendiz, quiero calcular las fechas de mi etapa productiva a partir de cuándo empiezo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-26', tags: ['sena', 'personal', 'fase-41'],
        dod: [
          ok('src/lib/sena-ep.ts (módulo puro e isomorfo, sin node:crypto ni ../db) calcula computeHitos(tipo, inicioIso): inicio, visita de concertación a los 15 días, una bitácora por mes durante los 6 meses que dura la etapa productiva en los dos niveles (864 horas de diseño curricular, igual para técnico y tecnólogo), visita parcial de seguimiento y cierre 5 días después del fin nominal.'),
          ok('La calculadora en /ep exporta los hitos a .ics para importarlos al calendario del aprendiz y genera un enlace compartible con los parámetros en la URL. Cada evento lleva VALARM a 7 y 1 día: el recordatorio lo dispara el calendario del propio aprendiz, sin pedirle el correo ni guardar nada de un visitante.'),
          ok('src/lib/festivos-co.ts (módulo puro) calcula los 18 festivos colombianos del año - fijos, los que la Ley 51 de 1983 corre al lunes, y los móviles respecto al Domingo de Pascua por el algoritmo gregoriano anónimo - y marca los hitos que caen en fin de semana o festivo proponiendo el último día hábil. Cubierto por tests/festivos-co.test.ts contra fechas conocidas de Pascua y traslados Emiliani.'),
          ok('La página tiene hoja de impresión propia (@media print, is:global porque alcanza navbar y footer): oculta cromo, barra lateral y formularios, fuerza la paleta a tinta sobre papel y deja los checkbox de entrega vacíos para marcar a mano. El botón Imprimir / PDF existía desde antes sin estilos de impresión.'),
          ok('Un botón "Crear mi cronograma" lleva al formulario y deja el foco en la fecha. La ficha de la página sigue siendo la de referencia: el cronograma de otro aprendiz se calcula, no reemplaza el contenido por defecto.'),
          ok("'ep' añadido a RESERVED_ROOT_SEGMENTS: Astro ya resuelve las estáticas antes que [pin].astro, así que el riesgo real es el inverso, que un PIN generado coincida con esta ruta y el público que escanee el QR aterrice en la página de etapa productiva en vez de en el deck. tests/present-reserved.test.ts falla si alguien añade una ruta raíz sin registrarla."),
        ],
      },
      {
        id: 'PF-SP-02', titulo: 'Como aprendiz, quiero un correo cuando se acerca un hito sin tener que volver a la página',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-08-26', tags: ['sena', 'cron', 'notificaciones', 'fase-41'],
        dod: [
          ok('src/pages/api/admin/sena-recordatorio.ts (bajo sesión admin: uso personal, nunca recolecta el email de nadie más) crea, consulta o cancela la única suscripción activa (tipo, inicio, diasAntes).'),
          ok('src/pages/api/cron/sena-recordatorio.ts recalcula hitos con computeHitos, filtra los que caen dentro de la ventana con hitosPorAvisar, y envía un único correo con sendEmail (notify.ts) al ALERT_EMAIL_TO ya configurado, nunca a un correo del request.'),
          ok('notifiedKeys evita reavisar el mismo hito: cada clave es título+fecha, persistida tras un envío exitoso.'),
          ok('Fail-open como el resto de los crons de observabilidad: un fallo se registra en logs y responde 200 en vez de tumbar el cron.'),
        ],
      },
      {
        id: 'PF-SP-03', titulo: 'Como aprendiz, quiero saber cuánto me deben pagar en la etapa productiva y revisar que mi contrato lo diga',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-17', tags: ['sena', 'personal', 'fase-41'],
        dod: [
          ok('Sección Remuneración en /ep (entre "Cómo funciona la etapa" y Bitácoras, con ancla desde "Alternativas vigentes"): marco de la Ley 2466 de 2025, porcentaje del apoyo por modalidad, auxilio de transporte o de conectividad, prestaciones y un checklist de revisión del contrato con el mismo patrón persistido que el de cierre.'),
          ok('src/lib/sena-remuneracion.ts (módulo puro e isomorfo) calcula el mes de arranque partido día a día (pensión solo sobre los días de práctica, salud sobre el mes completo), el mes típico, la prima por semestre, cesantías e intereses por año con su fecha legal o la liquidación, vacaciones compensadas y el total de la etapa. En dual, el paso al 100 % cae en el aniversario del contrato aunque sea a mitad de mes.'),
          ok('SMMLV y auxilio por año en src/data/salario-minimo-co.ts, no en el componente. Un año sin decreto reutiliza el último conocido y el desglose lo marca como provisional, porque la etapa de la ficha cruza el cambio de año.'),
          ok('tests/sena-remuneracion.test.ts: 21 casos con montos calculados a mano (mes partido, cruce de año con y sin decreto, febrero como mes comercial completo, aniversario dual, fechas inexistentes).'),
          ok('SMMLV y auxilio de 2027 cargados el 2 ene 2027 (decretos 1985 y 1986 de 2026). Hasta entonces, los meses de ese año salían marcados como provisionales.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-cuentas-de-cobro',
    fase: 'Fase 42 · El documento que el cliente sí acepta',
    nombre: 'Cuentas de cobro de persona natural no responsable de IVA',
    rango: '1 sep 2026',
    ghSince: '2026-09-01',
    ghUntil: '2026-09-01',
    commits: 7,
    resumen:
      'Emisión de cuentas de cobro desde /admin bajo el marco normativo colombiano. La investigación previa cambió el diseño entero: el documento con peso fiscal no es la cuenta de cobro, es el Documento Soporte que genera el PAGADOR (Res. DIAN 000167 de 2021), así que lo que decide qué campos son obligatorios no es el gusto del formulario sino lo que él necesita para armarlo. No hay tabla nueva: `invoices` se discrimina por doc_type, con el mismo precedente que payments.source, y el portal filtra por tipo para que un documento con datos personales del emisor nunca aparezca en la sesión de un cliente.',
    historias: [
      {
        id: 'PF-CC-01', titulo: 'Como emisor, quiero una cuenta de cobro que contabilidad no me devuelva',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['finanzas', 'normativa', 'pdf', 'fase-42'],
        dod: [
          ok('src/lib/cuentas-cobro.ts es puro e isomorfo (sin ../db ni node:crypto): el formulario lo importa también en el navegador para previsualizar el neto mientras se teclea, igual que cobros.ts en /cobrar. 71 tests sin base de datos.'),
          ok('numeroALetras con tabla de casos por las irregularidades reales del español: 21 es veintiuno pero 21.000 es veintiún mil, 100 es cien y 101 ciento uno, 500 quinientos, 700 setecientos, 900 novecientos. Como el número siempre va seguido de "pesos", la apócope se aplica siempre y eso simplifica la función entera.'),
          ok('validateCuentaCobro exige cédula, dirección y datos bancarios del emisor, NIT del deudor, concepto detallado y ciudad. No es burocracia del formulario: son los campos del Documento Soporte del pagador. Los faltantes se muestran TODOS a la vez, en la página y en el 422 de la API, para no caer en el ciclo de arreglar uno y descubrir el siguiente.'),
          ok('El PDF se dibuja con pdf-lib y no HTML→PDF (no hay Chromium en la función serverless). Todo texto pasa por un saneador WinAnsi: las fuentes estándar LANZAN en runtime con un emoji pegado desde WhatsApp o unas comillas tipográficas, y ese fallo no aparece en compilación. Cubierto con descripciones sucias a propósito.'),
          ok('Vetada en modo demo por patrón en lib/demo.ts: el PDF imprime cédula, dirección y número de cuenta, y es un GET, así que "la demo es solo lectura" no lo habría detenido. Mismo hallazgo que en su día cambió el diseño de la demo con los reveladores de la bóveda.'),
        ],
      },
      {
        id: 'PF-CC-02', titulo: 'Como emisor, quiero que reimprimir un documento viejo no lo actualice con mis datos de hoy',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['finanzas', 'integridad', 'fase-42'],
        dod: [
          ok('Al emitir se congelan emisor, deudor y retenciones en la propia fila (issuer_snapshot, payer_snapshot, retentions). A partir de ahí el PDF no vuelve a leer app_settings ni clients: cambiar de banco en marzo no reescribe lo entregado en enero. Es el bug más silencioso del módulo y tiene test propio.'),
          ok('Serie CC-AAAA-NNN independiente de la INV- de las facturas, con UNIQUE en base y reintento. Bug encontrado al probar la carrera: el detector de colisiones comparaba String(e), pero drizzle envuelve el error del driver y su message es solo "Failed query: insert into…"; el texto del constraint vive en la cadena de causas, así que el reintento no se disparaba nunca. esConflictoUnique recorre esa cadena, y la misma corrección arregla de paso la numeración de las facturas del portal, que arrastraba el mismo defecto.'),
          ok('Una cuenta emitida, pagada o anulada no acepta cambios: corregirla se hace anulando y emitiendo otra, no con un UPDATE. Verificado con libSQL en archivo temporal, nunca :memory:.'),
          ok('Las tarifas se recalculan en el momento de emitir y no se confía en lo guardado en el borrador: entre la última edición y la emisión pudo cambiar una tarifa en Ajustes.'),
        ],
      },
      {
        id: 'PF-CC-03', titulo: 'Como emisor, quiero saber antes que mi contador cuándo dejo de poder usar este documento',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['finanzas', 'cumplimiento', 'fase-42'],
        dod: [
          ok('Semáforo de las 3.500 UVT del art. 437 par. 3 ET en /admin/cuentas-cobro: aviso al 70 %, alerta al 90 % y advertencia explícita al superarlo, momento en que se pasa a facturación electrónica obligatoria y este documento deja de ser el soporte correcto.'),
          ok('Cuenta lo emitido y no lo cobrado (el tope mira ingresos del año); borradores y anuladas quedan fuera por no ser documentos vivos.'),
          ok('Bug encontrado al probarlo: la comparación de fechas iba en una plantilla sql cruda, donde drizzle no conoce la conversión de la columna timestamp y ataba el Date con otra unidad. Devolvía cero en silencio, que es justo el modo de fallo peligroso en un semáforo de cumplimiento. Corregido con gte/lt sobre la columna.'),
          ok('Tarifas, bases en UVT, UVT y SMMLV en app_settings y no en el código: durante 2025-2026 se movieron dos veces con el Decreto 572 de 2025 y las fuentes públicas aún se contradicen entre 2 y 4 UVT para servicios.'),
          pend('Validación de la parametrización con un contador antes de emitir la primera cuenta de cobro real.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-automatizaciones',
    fase: 'Fase 43 · Lo que corre solo, y la prueba de que corrió',
    nombre: 'Catálogo público de automatizaciones y bitácora de crons',
    rango: '1 sep 2026',
    ghSince: '2026-09-01',
    ghUntil: '2026-09-01',
    commits: 9,
    resumen:
      'El sistema hacía diez cosas solo (seis workflows, nueve tareas programadas y media docena de automatismos disparados por el propio tráfico) y ninguna de las tres categorías estaba publicada ni verificable desde fuera. La página /automatizaciones las reúne y las cruza con su estado real. Detrás va lo que faltaba de verdad: una tabla que anota cada ejecución de cron, porque hasta ahora una tarea programada solo dejaba su efecto, nunca su ejecución, y un cron que deja de dispararse no produce un error, produce silencio.',
    historias: [
      {
        id: 'PF-AU-01', titulo: 'Como visitante, quiero ver qué corre solo en este sistema y si su última corrida salió bien',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['observabilidad', 'opsec', 'fase-43'],
        dod: [
          ok('El catálogo entero vive en src/data/automatizaciones.ts: la página no escribe a mano ni un horario ni un nombre de workflow (RNF-14). Tipado, así que astro check rompe si una entrada queda incompleta.'),
          ok('Una sola petición a la API de GitHub (40 corridas de main) reducida en memoria a la última de cada workflow. Pedir el último run workflow por workflow serían seis peticiones contra la cuota anónima de 60/hora, y esta página la puede abrir cualquiera.'),
          ok('Fail-open por separado en las dos fuentes vivas: si GitHub agota cuota o la base no contesta, la sección se pinta con lo que hay y lo dice. Una página de observabilidad que devuelve 500 cuando lo observado falla es inútil justo cuando más se la mira.'),
          ok('Mismo criterio OPSEC de /status y /security: se describe qué hace cada automatismo y qué se pierde si deja de correr, nunca umbrales de bloqueo, rutas señuelo ni nombres de reglas de detección.'),
          ok('automatizaciones entra en RESERVED_ROOT_SEGMENTS: es una ruta de un segmento en la raíz y competía con el espacio de los PIN de presentación. Lo cazó el test del repo, no una revisión.'),
          pend('Alta en el sitemap y cascarón en /en. La página ya está enlazada en el pie y su texto sale del diccionario, pero mientras no esté en TRANSLATED_ROUTES no debe anunciarse en inglés.'),
        ],
      },
      {
        id: 'PF-AU-02', titulo: 'Como operador, quiero enterarme de que un cron dejó de dispararse sin esperar a echar en falta su efecto',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['observabilidad', 'crons', 'fase-43'],
        dod: [
          ok('Tabla cron_runs (job, ok, duration_ms, detail, created_at) y conRegistro() envolviendo los nueve handlers de /api/cron/*. El precedente que lo justifica es real: los sondeos de monitores se cortaron tres semanas de 2026 y el hueco apareció mirando el historial, no por una alerta.'),
          ok('Fail-open: si el insert falla (base caída, cuota agotada) el cron devuelve lo que iba a devolver. Un registro que puede tumbar la tarea que observa es peor que no tener registro.'),
          ok('Se awaita, al contrario que recordSecurityEvent: aquí no hay un usuario esperando la respuesta y la función serverless puede morir después del return, así que el fire-and-forget perdería justo las filas de los crons que peor terminan.'),
          ok('Los 401/403 NO se registran. /api/cron/* es público y recibe escaneo constante: anotar los rechazos llenaría la tabla de ruido y enterraría lo único que se quiere ver, que es el calendario real.'),
          ok('El detalle se recorta a 300 caracteres y nunca lleva cuerpos de respuesta ni secretos: esa tabla la lee una página pública. Índice por created_at, porque Turso factura filas escaneadas y no devueltas (RNF-25).'),
        ],
      },
      {
        id: 'PF-AU-03', titulo: 'Como desarrollador, quiero que la puerta de los crons se pruebe una vez y valga para los nueve',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['seguridad', 'refactor', 'fase-43'],
        dod: [
          ok('cronSecretOk en src/lib/cron-auth.ts sustituye la comprobación copiada en cada handler: timingSafeEqual sobre longitudes iguales, y rechazo si no hay secreto en el entorno.'),
          ok('tests/crons.test.ts cubre ahora las dos capas: que toda ruta declarada en vercel.json existe, exporta GET y comprueba el secreto (RNF-28), y los seis casos de la propia función, incluido el header de cualquier longitud, que es donde timingSafeEqual lanzaría.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-mando-presentacion',
    fase: 'Fase 44 · Un mando que no miente',
    nombre: 'Control del mazo proyectado desde el celular',
    rango: '1 sep 2026',
    ghSince: '2026-09-01',
    ghUntil: '2026-09-01',
    commits: 11,
    resumen:
      'La presentación de la sustentación es un bundle exportado que se reemplaza entero en cada iteración, así que nada suyo puede estar cableado en el código que lo gobierna. /presentacion lo monta en un iframe y descubre su forma en cada carga; /remote lo maneja desde el teléfono. El sistema se sostiene sobre dos módulos puros probados sin DOM, porque es la única parte del proyecto que puede equivocarse en silencio delante del público.',
    historias: [
      {
        id: 'PF-MP-01', titulo: 'Como presentador, quiero que un toque avance exactamente una diapositiva, también en la portada y en el cierre',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'fase-44'],
        dod: [
          ok('EL MAZO NO SON LOS BEATS. El bundle solo sabe contar beats y su contador dice "01 / 19" tanto en la cita como en la portada: derivar la posición de ahí colapsaba cuatro diapositivas reales en dos números, un toque gastaba tres flechas al arrancar y el cierre era inalcanzable porque el servidor acotaba contra un total que no lo incluía.'),
          ok('El arreglo es un reparto de mando explícito: el bundle manda en los beats (por teclas) y la pantalla manda en las capas (por estilo). Las reglas viven en src/lib/presentacion/mapa.ts como índice global sobre intro, beats y outro, con 21 casos sin DOM ni bundle.'),
          ok('Ni un número del bundle cableado: ni cuántos beats trae, ni cuántas capas, ni sus z-index. Solo se asume su forma, que es la de cualquier mazo. Es lo que permite reexportarlo sin tocar el código.'),
          ok('El KeyboardEvent se construye con el constructor DEL IFRAME. Uno creado en este realm y despachado contra el iframe no dispara su listener y la diapositiva sencillamente no se movía: costó una depuración entera y queda escrito donde se lee.'),
        ],
      },
      {
        id: 'PF-MP-02', titulo: 'Como presentador, quiero que el mando me diga dónde está la presentación de verdad, no que el servidor recibió mi toque',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'tiempo-real', 'fase-44'],
        dod: [
          ok('Estado partido en dos claves con un escritor cada una: destino lo escribe el mando (una intención) y actual lo publica la pantalla (un hecho). Sin CAS en el almacén, una sola clave compartida podría perder un toque justo en el instante en que la pantalla publica, que es exactamente cuando se vuelve a pulsar.'),
          ok('La posición es ABSOLUTA, no una cola de comandos: un sondeo perdido no pierde nada porque el siguiente trae el destino entero.'),
          ok('El mando pinta la posición real y el destino solo mientras no se ha alcanzado. La versión anterior pintaba "ok" con el 200 del POST, que solo confirma que el servidor apuntó la intención: en el final del mazo era un botón que respondía bien mientras nada se movía.'),
          ok('Frescura de 15 s para distinguir "la charla lleva rato en la misma diapositiva" de "la pestaña de la pantalla se cerró". Reglas de acotado y adopción en src/lib/presentacion/estado.ts, 12 casos.'),
          ok('Sondeo una vez por segundo y solo con la pestaña visible: el teléfono pasa la charla bloqueado en el bolsillo y no tiene sentido gastar lecturas del almacén para nadie. Estado en Redis con TTL de 6 h, nada en Turso.'),
        ],
      },
      {
        id: 'PF-MP-03', titulo: 'Como presentador, quiero teclear la URL del mando de memoria y que no me mande a un login',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'seguridad', 'fase-44'],
        dod: [
          ok('El mando vive en /remote a secas, la ruta más corta que quedaba libre en la raíz, y es pública a propósito: una cookie de OAuth caducada y sin wifi minutos antes de empezar es peor riesgo que una URL cuyo peor abuso es pasar una diapositiva de algo que ya está proyectado en la pared.'),
          ok('El vecindario obliga a una excepción por ruta EXACTA en el matcher isAdmin: /remote y /remote/ quedan fuera del gate, pero cualquier /remote/<sessionId> (el control de las presentaciones con deck y PIN) sigue exigiendo sesión de administrador. Fijado en e2e/auth.spec.ts para que nadie lo relaje por descuido.'),
          ok('presentacion entra también en RESERVED_ROOT_SEGMENTS, por el mismo choque con el espacio de PIN que /automatizaciones.'),
          ok('no-store y noindex explícitos en el mando y en la pantalla.'),
        ],
      },
    ],
  },
  // ────────────────────────────────────────────────────────────────────
  {
    id: 'pf-lienzo-tocable',
    fase: 'Fase 45 · Una ventana que conduce y otra que mira',
    nombre: 'Lienzo tocable, espejo y cronómetro de la sustentación',
    rango: '1-2 sep 2026',
    ghSince: '2026-09-01',
    ghUntil: '2026-09-02',
    commits: 33,
    resumen:
      'Tres beats del mazo no proyectan una lámina sino una página viva, y enseñarlas exigía volver al portátil justo en mitad de la demo. La fase parte en dos los papeles que /presentacion hacía a la vez: /present-admin conduce y deja TOCAR la página enmarcada, y la sala pasa a mirar. El reparto no es comodidad: con treinta espectadores publicando la posición real, un teléfono desbloqueado con los temporizadores congelados arrastra a la sala entera hacia atrás. Cuatro módulos puros nuevos (lienzo, desplazamiento, espejo, cronómetro) con 101 casos sin DOM ni bundle.',
    historias: [
      {
        id: 'PF-PA-01', titulo: 'Como ponente, quiero entrar a la demo del portal y navegar el panel delante del jurado sin salirme de la presentación',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'fase-45'],
        dod: [
          ok('LA INTERACCIÓN VA POR DENTRO, no por fuera. Quitarle el pointer-events:none al iframe devolvía un fallo entero: el bundle escucha onStageClick y cualquier clic en el escenario avanza un beat. Se afina escribiendo estilo DENTRO del documento del mazo (todo es mismo origen), con el body inerte y solo el iframe vivo receptivo, y se re-afirma en cada sondeo porque el bundle monta y desmonta esos iframes al cambiar de beat.'),
          ok('El teclado se le tapa al bundle con un listener en fase de CAPTURA, el reverso exacto del disparo sintético de la reconciliación: aquel inyecta el evento con el constructor del iframe, este lo intercepta antes de que el bundle lo vea, y el discriminador es isTrusted. Sin eso una flecha con el foco dentro del mazo movería un beat SIN pasar por el servidor y la sala se quedaría atrás.'),
          ok('El precio se documenta antes de estar delante del tribunal: con el foco dentro de la demo las flechas no pasan de diapositiva, y se sale clicando fuera o se usa el móvil.'),
          ok('El código que descubre la forma del mazo vive una sola vez en src/lib/presentacion/lienzo.ts porque lo necesitan las dos ventanas: 38 casos. Dos copias divergiendo es el fallo que nadie nota hasta que una se queda en la diapositiva de al lado.'),
          ok('Ruta sin puerta a propósito y con guión, no con barra: /present-admin queda fuera de startsWith("/present/") y de isAdmin POR CONSTRUCCIÓN, sin excepciones que añadir al middleware. Una sesión de GitHub caducada el día de la charla dejaría sin mando, y lo que se enmarca ya es público.'),
        ],
      },
      {
        id: 'PF-PA-02', titulo: 'Como ponente, quiero recorrer la página viva de un beat sin que tres toques seguidos se pierdan',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'tiempo-real', 'fase-45'],
        dod: [
          ok('EL SCROLL ES OTRA POSICIÓN ABSOLUTA, no un comando relativo: misma decisión que sostiene el resto del sistema. Un sondeo perdido no pierde nada, tres toques valen tres porque se acumulan sobre lo PEDIDO y no sobre lo que se ve (que va por detrás mientras la animación corre), y el estado entero cabe en un número.'),
          ok('El número viaja con la diapositiva a la que pertenece: sin ese sello, el scroll del portal se seguiría aplicando tras pasar a /status. Acotado contra la geometría publicada y descarte de un y imposible en src/lib/presentacion/desplazamiento.ts, 24 casos.'),
          ok('Los dos botones ↑/↓ ocupan el sitio de la rejilla de saltos solo mientras la diapositiva tenga algo que desplazar, con repetición al mantener pulsado.'),
          ok('La rueda del ratón escribe en la MISMA clave que el pulgar y se acepta que sean dos escritores: esta ventana es un mando, la ventana de carrera es de milisegundos y el peor caso es un salto de scroll.'),
          ok('El acotado de dos escrituras por segundo vive en el CLIENTE, no en el servidor: un servidor que descarta en silencio lo que le mandan deja la sala en una posición que nadie puede explicar mirando el estado.'),
        ],
      },
      {
        id: 'PF-PA-03', titulo: 'Como asistente, quiero ver la página que el ponente está tocando y no el formulario de entrada',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'fase-45'],
        dod: [
          ok('LO QUE VIAJA ES LA URL, NO EL DOM. Duplicar el árbol entre N navegadores es otro problema y otro orden de fragilidad, y no hace falta: todo resultado en esas tres páginas pasa por una navegación. Lo que se pierde es el tecleo carácter a carácter, que además enseñaría cuántas letras tiene una contraseña.'),
          ok('FUNCIONA PORQUE NO HAY SESIÓN QUE ESPEJAR: al portal se entra por /api/portal/demo, un GET sin login contra la base de demo, así que quien abra esa URL ve lo mismo sea el ponente o cualquiera de la sala. Con un login real no funcionaría, y por eso es una regla del runbook y no un detalle de implementación.'),
          ok('Solo http: y https:. Un javascript: en un location.replace sería ejecución de código venida de la red, y ninguna página del mazo lo necesita. Ante cualquier duda se devuelve null: quedarse sin espejo es una degradación, aplicar una URL rota es una pantalla en blanco delante del tribunal.'),
          ok('Orden por seq y URL atada a su diapositiva por pos, en src/lib/presentacion/espejo.ts: 19 casos.'),
        ],
      },
      {
        id: 'PF-PA-04', titulo: 'Como ponente, quiero saber cuánto llevo sin que la sala vea correr mi reloj',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-01', tags: ['presentacion', 'fase-45'],
        dod: [
          ok('El cronómetro vive solo en /present-admin. En la pared no aparece: ver correr el reloj de quien está sustentando cambia cómo se le escucha.'),
          ok('EL ARRANQUE ES DEL SERVIDOR, no del navegador, y arranca SOLO con el primer movimiento que saca la presentación de su primera diapositiva. No hay botón de empezar: es un gesto más que recordar con la sala esperando, y el que se olvida. Una recarga a mitad de charla está contemplada y no pone el reloj a cero.'),
          ok('La cuenta corrige el desfase entre los dos relojes con el ahora que ya viaja en el sondeo, sin una petición extra. Arranque idempotente y formato en src/lib/presentacion/cronometro.ts, 20 casos.'),
          ok('La isla flotante lleva pointer-events:none en el contenedor y auto solo en el pastillero: si se comiera los clics de la franja superior se llevaría por delante justo la barra de navegación del portal durante la demo.'),
        ],
      },
      {
        id: 'PF-PA-05', titulo: 'Como asistente, quiero un enlace que reúna la documentación del proyecto cuando la sustentación ya terminó',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-02', tags: ['presentacion', 'i18n', 'fase-45'],
        dod: [
          ok('/presentacion-end es página pública, indexable y con la navegación normal del sitio: se manda DESPUÉS, no se proyecta, y no toca el sistema de beats.'),
          ok('El corte de "en números" se cuenta en vivo sobre el kanban de este mismo archivo filtrando por columna aceptada, no son cifras escritas a mano: si el tablero crece, la página no se toca.'),
          ok('Traducida en los tres pasos del repo: texto al diccionario, cascarón en src/pages/en/ y alta en TRANSLATED_ROUTES.'),
          ok('LA RUTA TUVO QUE ENTRAR EN RESERVED_ROOT_SEGMENTS y no estaba: es un segmento en la raíz y competía con el espacio de los PIN de presentación, así que un PIN generado podía coincidir y mandar a quien escaneara el QR a esta página en vez de a su deck. Lo cazó tests/present-pin.test.ts, que es la red que existe justo para esto.'),
          pend('Los enlaces definitivos de documentación: los de hoy son un marcador razonable. Al llegar se tocan DOS sitios a la vez (DOCS_META y presentacionEnd.docs en es.ts y en.ts) o el test de paridad de diccionarios los agarra.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-simulador-infra',
    fase: 'Fase 46 · Lo que cuesta operar esto',
    nombre: 'Simulador de costos de la infraestructura básica',
    rango: '12-15 sep 2026',
    ghSince: '2026-09-12',
    ghUntil: '2026-09-15',
    commits: 10,
    resumen:
      'El panel sabía lo que YA se paga (RF-302, servicios reales con su ciclo de facturación) pero no lo que se PAGARÍA si el uso creciera, que es la pregunta que llega dos veces por la vía cara: en julio una consulta sin índice escaneó 62.000 filas y se comió el 93% de la cuota de lecturas de Turso, y en agosto una prueba de carga sin CDN delante la agotó del todo. La fase añade /admin/infra: cuatro proveedores, cuota incluida y excedente por dimensión, tres escenarios de crecimiento y recálculo en el navegador con el MISMO módulo puro que usa el servidor. La distinción que le da valor no es el precio sino el tipo de límite.',
    historias: [
      {
        id: 'PF-IN-01', titulo: 'Como operador, quiero saber cuánto costaría mi stack si el tráfico creciera, y no solo lo que pago hoy',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-12', tags: ['costos', 'infraestructura', 'fase-46'],
        dod: [
          ok('UN EXCEDENTE Y UN TOPE DURO NO SON EL MISMO PROBLEMA y por eso no se pintan igual: uno cuesta dinero y se presupuesta, el otro corta el servicio. La celda dice "se corta" en vez de una cifra y el resumen lleva un contador de cuotas rotas aparte del total, porque un total que suma cero cuando significa "esto no funciona" es peor que no tener total.'),
          ok('El plan recomendado es el más barato que NO choca contra un tope duro, no el más barato a secas: un gratis que se queda corto no cuesta cero, cuesta una caída. Cubierto en tests/infra-stack.test.ts.'),
          ok('Las tarifas de excedente de Vercel se IMPORTAN de src/lib/computo/tarifas.ts, las mismas con las que se le factura el cómputo a un cliente. Con aritmética propia cotizaría con un número y facturaría con otro, y la diferencia solo se vería al reclamar una factura.'),
          ok('Google Workspace no factura por consumo sino por asiento, y entra como cuota incluida cero con precio por unidad en vez de con una rama especial en el cálculo: una excepción escrita para un solo proveedor es la que nadie vuelve a probar.'),
          ok('EL PRO DE VERCEL NO TIENE CUOTA POR RECURSO, tiene 20 dólares de crédito de uso, y modelarlo como cuotas (la primera versión) regalaba un terabyte de transferencia inexistente. El crédito se resta del consumo total y no se reparte entre dimensiones, para que la tabla siga enseñando lo que cuesta cada una y el descuento se vea como lo que es. Turso llegó con tres errores más y dos planes de menos; todo salió de abrir las páginas de precios, no de recordarlas.'),
          ok('Cuotas y precios llevan fecha de verificación VISIBLE en cada tarjeta y enlace a la página de tarifas. Los tres proveedores cambian condiciones sin avisar y un simulador desactualizado no falla con un error: miente con confianza.'),
        ],
      },
      {
        id: 'PF-IN-02', titulo: 'Como operador, quiero mover el uso a mano y ver el efecto al instante, sin recargar ni esperar al servidor',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-13', tags: ['costos', 'fase-46'],
        dod: [
          ok('El módulo es PURO E ISOMORFO: el servidor pinta el primer escenario y el navegador recalcula importando el mismo archivo, sin BD ni node:crypto de por medio. Misma decisión que en computo/calculo.ts y por el mismo motivo.'),
          ok('El uso sale SIEMPRE de los inputs, que son la única fuente de verdad de la vista: editar una celda y cambiar de escenario después no pueden discrepar.'),
          ok('25 casos en tests/infra-stack.test.ts, incluida una comprobación estructural de que ningún plan deja una dimensión sin declarar cuota ni excedente: ese hueco se calcularía como gratis ilimitado, que es el error silencioso más caro de la página.'),
          ok('Un test vigila que la selección inicial siga siendo la tarifa más baja de cada proveedor: si entra un plan más barato y nadie mueve el default, salta.'),
        ],
      },
      {
        id: 'PF-IN-03', titulo: 'Como desarrollador, quiero que el cableado del navegador esté probado y no solo la aritmética',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-14', tags: ['e2e', 'fase-46'],
        dod: [
          ok('e2e/infra.spec.ts entra por el pase de demo y comprueba lo que Vitest no puede ver: que la página abre sin errores de JS, que cambiar de escenario y editar una celda recalculan, y que subir Turso de plan convierte un tope duro en un excedente facturable.'),
          ok('LOS CLICS VAN CON force:true Y NO ES PARA TAPAR NADA: bajo Chromium headless el panel no produce frames de animación (medido: requestAnimationFrame a 0/s en /admin, /admin/costs y esta página, frente a 2-4 en las públicas), y el chequeo de estabilidad de Playwright compara la caja entre dos frames consecutivos, así que el clic expira a los 30 s con el botón visible y quieto. force salta ese chequeo pero sigue disparando un clic de ratón real: un overlay de verdad seguiría robándose el evento.'),
          ok('Es el primer spec que pulsa algo DENTRO del panel; los seis anteriores solo comprobaban redirecciones y leían contenido. Por eso el problema no había salido antes, y por eso queda documentado en la cabecera del spec.'),
        ],
      },
      {
        id: 'PF-IN-04', titulo: 'Como visitante, quiero entender el criterio detrás del simulador sin tener acceso al panel',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-15', tags: ['notes', 'i18n', 'fase-46'],
        dod: [
          ok('Nota bilingüe "Unos proveedores te cobran, otros te cortan" en /notes: la tesis del tope duro contra el excedente, apoyada en los dos incidentes reales de cuota y no en un anuncio de feature.'),
          ok('SIN CIFRAS DE TARIFAS A PROPÓSITO. Las cuotas cargadas en el simulador son una estimación con fecha de verificación, y un precio mal citado en una página pública envejece fatal. La nota habla del método, que es lo que no caduca.'),
          ok('El caso 02 de /tools (Costos y P&L) gana un detalle sobre el simulador en los dos diccionarios, en vez de un caso nuevo: es la misma pregunta de negocio, no un producto aparte.'),
          pend('El caso propio en /tools con su mock visual, si alguna vez merece tarjeta independiente.'),
        ],
      },
      {
        id: 'PF-IN-05', titulo: 'Como operador, quiero que el simulador refleje las tarifas vigentes de Turso y no las de cuando lo escribí',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-17', tags: ['costos', 'turso', 'fase-46'],
        dod: [
          ok('LA FECHA DE VERIFICACIÓN CUMPLIÓ SU FUNCIÓN a los cinco días: la página de precios ya no decía lo mismo. La cuota gratuita de lecturas bajó de mil millones a 500 millones, apareció la dimensión de sincronización y entraron los planes Developer (el primero que cobra excedente en vez de cortar) y Pro.'),
          ok('Se carga la columna de facturación ANUAL y la fuente de la tarjeta dice cuánto cuesta mes a mes, para que nadie compare el simulador con la factura y crea que está mal.'),
          ok('Las lecturas pasan a miles de millones por mes, que es la unidad en la que Turso factura. En millones, el precio unitario de Developer y el de Scaler se redondeaban al mismo valor en pantalla siendo distintos; el formato ahora da cuatro decimales por debajo del centavo.'),
          ok('tests/infra-stack.test.ts y e2e/infra.spec.ts ajustados a los nuevos topes y precios, con los tres escenarios reescritos en la unidad nueva.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-load-testing',
    fase: 'Fase 47 · Hasta dónde aguanta',
    nombre: 'Load testing de punta a punta: del script de k6 al panel',
    rango: '18 sep 2026',
    ghSince: '2026-09-18',
    ghUntil: '2026-09-18',
    commits: 1,
    resumen:
      'Los scripts de k6 existían y habían corrido de verdad desde agosto, pero su evidencia vivía en archivos JSON dentro del repo: para contar cuánto aguanta el sistema había que abrir un archivo. La fase cierra la Fase 5 del LAB conectando esa evidencia al panel (tabla, ingesta por token, página con la escalera dibujada y tarjeta pública), y de paso deshace un bloqueo que llevaba dos meses mal diagnosticado: no faltaba una credencial de Vercel, faltaba caer en que un preview no puede ser el objetivo porque lee de la base real.',
    historias: [
      {
        id: 'PF-LT-01', titulo: 'Como sustentante, quiero que la corrida de carga se lea en el panel y no en un archivo JSON del repo',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-18', tags: ['lab', 'k6', 'fase-47'],
        dod: [
          ok('SE PARSEA EL RESUMEN DEL SCRIPT, NO EL JSON CRUDO DE K6: el crudo pesa cientos de KB, cambia de forma entre versiones y mezcla las métricas de la rampa con las de la meseta, que es justo lo que los scripts ya habían separado. El parser vive en src/lib/lab/load-test.ts, sin BD ni red.'),
          ok('La tabla guarda dos cifras que ningún percentil agregado responde: capacidad sostenida y punto de quiebre. La página las pinta con la escalera en SVG inline, barras de p95 coloreadas por estado y p50 como línea, sin librerías.'),
          ok('"NO SE RECUPERÓ" Y "SE RECUPERÓ AL INSTANTE" SE DISTINGUEN: los dos podrían imprimirse como un número pequeño y significan lo contrario. Un tramo sin peticiones tampoco cuenta como recuperación, que era el modo de fallar del hallazgo H-04 (una muestra en cero leída como sistema sano).'),
          ok('El escenario de carga mide en VUs y el de estrés en req/s, así que la tarjeta lee el quiebre de los escalones y no del campo en req/s: una corrida de carga que sí se rompió mostraba "no llegó", que es exactamente lo contrario de lo que pasó.'),
          ok('21 tests sobre los JSON de corridas REALES de lab/k6/resultados/, no sobre fixtures inventados: si el formato del resumen cambia, los tests se enteran.'),
        ],
      },
      {
        id: 'PF-LT-02', titulo: 'Como operador, quiero que sea imposible que una prueba de carga acabe pegándole a producción',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-18', tags: ['lab', 'seguridad', 'fase-47'],
        dod: [
          ok('TRES CAPAS PARA LA MISMA REGLA, cada una donde la anterior ya no alcanza: el script (URL y base del objetivo), el workflow (antes de gastar un minuto de runner) y la ingesta (si alguien corre k6 a mano saltándose el script, el resultado no entra al panel).'),
          ok('La lista de dominios prohibidos está DUPLICADA A PROPÓSITO porque perfil.js corre en el runtime de k6 y no puede importar TypeScript. Lo que la mantiene honesta es un test que lee el .js y compara ambas copias: relajar una sin la otra deja un agujero silencioso.'),
          ok('EL BLOQUEO NO ERA VERCEL_TOKEN. El plan llevaba desde julio diciendo que la fase esperaba esa credencial para tener un preview donde correr; el guardarraíl de agosto exige que el objetivo lea de una base LOCAL y un preview lee Turso, así que la corrida abortaría en setup() con el secret o sin él. El workflow levanta el sitio en el propio runner contra bases libsql desechables, las mismas de los e2e.'),
          ok('Se dice en el propio workflow qué mide y qué no: un runner de 2 vCPU caracteriza la aplicación, no la infraestructura de Vercel, y los números absolutos solo son comparables contra otras corridas del mismo tipo.'),
          pend('Disparar load-test.yml una vez desde Actions: los scripts y la ingesta se probaron de punta a punta en local, pero los tiempos de arranque del servidor efímero en el runner solo los da una corrida real.'),
        ],
      },
      {
        id: 'PF-LT-03', titulo: 'Como visitante del /lab, quiero ver hasta dónde aguanta el sistema sin que eso sea un mapa para atacarlo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-18', tags: ['lab', 'opsec', 'i18n', 'fase-47'],
        dod: [
          ok('La sección pública publica comportamiento (sostenido, quiebre, recuperación, p95) y NUNCA el objetivo: decir contra qué entorno se corre es decir dónde hay algo menos vigilado que producción.'),
          ok('La tarjeta "en construcción" de k6 desaparece sola cuando hay una corrida ingerida, con el mismo mecanismo que ya usaban SAST y mutation: el estado de la página lo decide el dato, no una bandera escrita a mano.'),
          ok('Una sola fila leída y no una agregación: la tabla crece una fila por corrida manual, así que la vitrina no repite el problema de coste que dejó escanear monitor_checks en una ruta pública.'),
          ok('Texto en los dos diccionarios (es/en), verificado por el test de paridad.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-computo-cuota',
    fase: 'Fase 48 · La cuota que se comparte',
    nombre: 'Cómputo por proyecto: de facturar a vigilar la cuota gratis',
    rango: '7 y 22 sep 2026',
    ghSince: '2026-09-07',
    ghUntil: '2026-09-22',
    commits: 15,
    resumen:
      'El 7 sep se construyó la base para facturarle a cada cliente su cómputo de Vercel (cálculo, tarifas, ingesta firmada, cierre mensual), pero faltaba el medidor que la alimentara y nadie había mirado el plan de la cuenta. Al retomarla, el 22 sep, se confirmó que el equipo está en Hobby: el cómputo no se cobra, se corta, y la cuota es una sola para toda la cuenta. La fase reencauza el sistema a lo que sí importa en ese plan: medir cuánto de la bolsa compartida se come cada proyecto, avisar antes del tope y cotizar el hosting con un número defendible.',
    historias: [
      {
        id: 'PF-CO-01', titulo: 'Como operador, quiero saber cuánto de la cuota gratis se come cada proyecto, porque pasarse no cobra: apaga la cuenta entera',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-22', tags: ['costos', 'vercel', 'fase-48'],
        dod: [
          ok('LA PREMISA SE VERIFICÓ ANTES DE CONSTRUIR: el plan de la cuenta con la API de Vercel (hobby), la API de costos con la CLI (404 en Hobby) y el modelo de cobro de Fluid en la documentación. Cobrar "costo más margen" en Hobby da siempre cero, así que el sistema pasó de facturar a vigilar.'),
          ok('Las cuotas se importan del catálogo VERCEL de infra-stack.ts, el mismo que simula /admin/infra: una sola lista de límites para las dos páginas.'),
          ok('La proyección usa el ritmo OBSERVADO y no el mes entero: con el medidor instalado el día 20, dividir por 20 días diluiría el ritmo a menos de la mitad.'),
          ok('Avisos por ntfy al 70, 90 y 100 % y por proyección, solo el umbral más alto recién cruzado y una vez por mes, con el estado en app_settings como el detector de crons en silencio. Diario y no por sondeo: una cuota mensual no se agota en horas salvo un ataque, y eso ya lo ve el micro-SIEM.'),
          pend('Medir también el propio portafolio: mientras no tenga medidor, el porcentaje de la cuota excluye a codebymike.net.'),
        ],
      },
      {
        id: 'PF-CO-02', titulo: 'Como operador, quiero medir el cómputo de un sitio de cliente sin exigirle dependencias ni arriesgar sus peticiones',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-22', tags: ['computo', 'fase-48'],
        dod: [
          ok('UN SOLO ARCHIVO SIN IMPORTS (instrumentacion/medidor.ts) que se copia al proyecto, en TypeScript de sintaxis borrable: Node 24 lo cargó sin compilar en la verificación en vivo.'),
          ok('LA MEMORIA SE MIDE COMO LA COBRA VERCEL: por vida de la instancia mientras tiene peticiones en curso. Dos peticiones solapadas pagan el tiempo una vez, y la CPU se lee del proceso entero por la misma razón.'),
          ok('La firma y el formato del lote están escritos dos veces (el medidor no puede importar nada del portafolio): lo que los mantiene iguales es una prueba que pasa lo que envía el medidor por verificarLote y validarLote.'),
          ok('Punto ciego declarado en el panel y en el plan: lo que el CDN sirve sin despertar la función. Transferencia al visitante y peticiones al edge se pintan como cota inferior.'),
          ok('INSTALADO EN TRES REPOS DE CLIENTE (23 sep): Toledo (Astro en modo servidor, en secuencia con su login), DobleYo (páginas Astro de servidor y API Express 4 en Node 20) y Gorillaz (Express 5 en CommonJS). Para los dos últimos hacía falta JavaScript: medidor.mjs y medidor.cjs se GENERAN desde el .ts, y una prueba falla si quedan desalineados. Prueba de humo con el Express real de cada repo: respuestas intactas y bytes exactos.'),
          ok('Revisar esos repos destapó dos fallos del medidor antes de que llegaran a producción: Astro corre el middleware también al prerenderizar en el build, y esos renders se habrían contado como visitas; y el listener de SIGTERM se enganchaba al importar el módulo, así que el proceso del build también quedaba escuchando la señal.'),
          pend('Poner COMPUTO_PROYECTO y COMPUTO_SECRETO en los tres proyectos de Vercel y contrastar una semana contra el tablero Usage (Fase 5 del plan). Queda sin medir, a sabiendas, el middleware de enrutamiento de DobleYo.'),
        ],
      },
      {
        id: 'PF-CO-03', titulo: 'Como operador, quiero que un reintento o una caída de la base nunca cuenten dos veces ni pierdan un lote',
        tipo: 'bug', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-22', tags: ['computo', 'idempotencia', 'fase-48'],
        dod: [
          ok('LA INGESTA DEL 7 SEP PERDÍA LOTES: marcaba el lote y después sumaba las horas en pasos sueltos, y tomaba CUALQUIER error de la marca como "duplicado". Una caída entre los dos pasos dejaba la marca sin su consumo y el reintento se daba por entregado.'),
          ok('Marca y horas van ahora en un solo db.batch, que libSQL aplica como transacción, y solo un UNIQUE se lee como duplicado (isUniqueViolation); cualquier otro fallo responde 503 para que el medidor reintente.'),
          ok('La prueba de punta a punta renombra la tabla horaria a mitad del lote, y se comprobó que falla contra la versión anterior de la ingesta y pasa con la nueva.'),
        ],
      },
      {
        id: 'PF-CO-04', titulo: 'Como operador, quiero cotizar el hosting de un cliente nuevo con un número defendible aunque el cómputo me cueste cero',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-22', tags: ['costos', 'e2e', 'fase-48'],
        dod: [
          ok('El precio sugerido cubre el día en que el uso comercial obligue a pasar a Pro: el mayor entre su cómputo a tarifa Pro con margen y su parte del asiento Pro. Para un sitio pequeño el cómputo son centavos y manda el asiento, y la página lo dice.'),
          ok('Estima desde visitas y no desde invocaciones: un sitio estático tiene cero invocaciones y aun así gasta la transferencia, que es la cuota que primero se agota en un sitio con imágenes.'),
          ok('Módulo puro e isomorfo con la misma calcularCobro que habría facturado el modelo anterior; e2e/computo.spec.ts prueba el recálculo en el navegador por el pase de demo.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-motion',
    fase: 'Fase 49 · Que cada página muestre lo que dice',
    nombre: 'Motion propio en la portada y en las páginas públicas de ingeniería',
    rango: '22 al 28 sep 2026',
    ghSince: '2026-09-22',
    ghUntil: '2026-09-28',
    commits: 97,
    resumen:
      'Las páginas públicas afirmaban cosas (que el sitio se mide, se defiende, se prueba y se opera solo) con texto y tarjetas iguales. Esta fase hace que cada una lo muestre ocurriendo, con datos reales o con las mismas funciones del panel: la portada como un terreno de isolíneas en WebGL, y nueve páginas más con una pieza central que trabaja delante del visitante. Regla de toda la fase: sin dependencias nuevas, sin consultas que no existieran (o con menos lecturas que antes), lo ilustrativo dice que lo es, y con movimiento reducido todo queda completo y quieto. Cada página se verificó con capturas reales en Chromium con GPU antes de darla por terminada.',
    historias: [
      {
        id: 'PF-MO-01', titulo: 'Como visitante, quiero que la portada se sienta como un instrumento vivo y no como una plantilla de portafolio',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-22', tags: ['motion', 'webgl', 'portada', 'fase-49'],
        dod: [
          ok('Terreno de isolíneas en WebGL2 directo: el cursor levanta un pico, el clic emite un pulso y el scroll lo aplana hasta continuar en la cinta de señales (RF-022).'),
          ok('Índice cinético de proyectos con portadas generativas, proceso como pipeline de CI, expertise con pantallas animadas y la huella del visitante en la sección del laboratorio.'),
          ok('tests/motion-portada.test.ts (13 casos): el rayo del cursor es el inverso exacto de la proyección del shader, semillas deterministas y huellas siempre plausibles.'),
          ok('Falla abierto: sin WebGL2 queda el halo de CSS, un error del motion devuelve la visibilidad de lo escondido y el terreno baja su resolución si los fotogramas se alargan.'),
        ],
      },
      {
        id: 'PF-MO-02', titulo: 'Como visitante, quiero que /engineering mida mi propia visita delante de mí',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-25', tags: ['motion', 'web-vitals', 'fase-49'],
        dod: [
          ok('Osciloscopio de la visita con las fases de la carga y las marcas de TTFB, FCP y LCP, ubicada frente a la distribución real ("más rápida que el X % de las visitas") (RF-023).'),
          ok('No se envía nada nuevo: la comparación se hace en el navegador contra 21 cuantiles por métrica, sin muestras.'),
          ok('De paso: la disponibilidad de 90 días leía monitor_checks crudo en cada render y ahora lee monitor_daily; los paneles de detalle ya no desbordan en móvil.'),
          ok('tests/motion-engineering.test.ts (27 casos) y capturas a 1440x900 y 390x844 en español e inglés.'),
        ],
      },
      {
        id: 'PF-MO-03', titulo: 'Como visitante, quiero ver a /security defender el sitio y no solo leer que lo hace',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-25', tags: ['motion', 'siem', 'opsec', 'fase-49'],
        dod: [
          ok('Filtro de capas: cada petición termina donde el sistema la dejaría de verdad, todas grises hasta el clasificador (RF-024).'),
          ok('Hallazgos corregidos como una línea de commits reales que se cierran al bajar, incluidos los 9 de la auditoría del 22 al 24 sep.'),
          ok('LECTURAS ACOTADAS: los agregados se recalculan como mucho cada 3 h y se guardan en app_settings; antes eran cinco consultas sobre security_events crudo en cada render.'),
          ok('Sin consultas nuevas ni datos nuevos publicados: la OPSEC no cambia. tests/motion-security.test.ts (14 casos) y tests/security-vitrina-db.test.ts (8 casos).'),
        ],
      },
      {
        id: 'PF-MO-04', titulo: 'Como visitante, quiero ver las herramientas del panel trabajando y no siete maquetas quietas',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-26', tags: ['motion', 'tools', 'fase-49'],
        dod: [
          ok('Circuito de operación con cuatro escenarios en bucle (caos, deploy roto, sondeo hostil, proyecto nuevo) y una ventana fija con la escena del caso que se lee (RF-025).'),
          ok('Las cifras de las escenas salen del código real: monthlyEquivalent, projectPnL, computeSloFromCounts, detectSpikes y cifrado AES-256-GCM hecho en el build.'),
          ok('Si un byte alterado llegara a descifrarse, el build falla en vez de publicar una demostración falsa.'),
          ok('tests/motion-tools.test.ts (17 casos); la página sigue prerenderizada.'),
        ],
      },
      {
        id: 'PF-MO-05', titulo: 'Como visitante, quiero ver cada experimento del laboratorio ocurrir sobre la pasarela de pagos',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-26', tags: ['motion', 'lab', 'pagos', 'fase-49'],
        dod: [
          ok('Banco de ensayo con las cinco defensas de la pasarela: la decisión de cada transición la toma canTransition de payments-state.ts importada tal cual (RF-026).'),
          ok('Pista de CI por corrida, ciclo de hallazgos y escalera de carga con los escalones reales de la última corrida de estrés.'),
          ok('tests/motion-lab.test.ts (21 casos): con una máquina de estados permisiva el webhook tardío deja de superarse, lo que prueba que el guion depende del código real.'),
        ],
      },
      {
        id: 'PF-MO-06', titulo: 'Como lector, quiero ver en /notes la decisión de cada artículo antes de leerlo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-27', tags: ['motion', 'notes', 'fase-49'],
        dod: [
          ok('Ficha que recorre las decisiones reales (problema, opción descartada, opción elegida) sobre el mapa generativo de cada nota (RF-027).'),
          ok('Bitácora por meses con filtros por familia en la URL, índice lateral con minutos restantes y tres notas relacionadas.'),
          ok('Cada nota publicada trae su campo decision en los dos idiomas; tests/motion-notas.test.ts (21 casos) lo exige.'),
        ],
      },
      {
        id: 'PF-MO-07', titulo: 'Como visitante, quiero ver en /log cómo se suman las horas de trabajo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-27', tags: ['motion', 'github', 'fase-49'],
        dod: [
          ok('Reloj de sesiones de 30 días por 24 horas: las cifras de arriba se suman con lo que se dibuja y el navegador llega al mismo número que el servidor (RF-028).'),
          ok('DATO NUEVO PUBLICADO, decidido explícitamente: la hora de cada commit privado redondeada a 5 min, sin repositorio ni mensaje.'),
          ok('De paso: el gráfico por día y la racha contaban días en UTC; ahora van en hora de Bogotá.'),
          ok('tests/motion-log.test.ts (23 casos).'),
        ],
      },
      {
        id: 'PF-MO-08', titulo: 'Como operador, quiero que /automatizaciones haga visible el silencio de un cron',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-28', tags: ['motion', 'crons', 'fase-49'],
        dod: [
          ok('Partitura de 24 h con una marca por ejecución real y cada silencio mayor a lo tolerado teñido con su duración (RF-029).'),
          ok('Simulacro del corte del 7 sep sobre los datos de hoy: el aviso llega cuando llegaría el detector real, con el texto real del push.'),
          ok('BUG CORREGIDO: siete de once tareas salían "sin registro" porque la página leía las últimas 150 filas (unas 9 h); ahora lee un rango de 48 h.'),
          ok('tests/motion-automatizaciones.test.ts (13 casos).'),
        ],
      },
      {
        id: 'PF-MO-09', titulo: 'Como visitante, quiero ver mi huella leerse en dos tiempos y reconocerse cuando vuelvo',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-09-28', tags: ['motion', 'fingerprint', 'privacidad', 'fase-49'],
        dod: [
          ok('La huella se lee primero con lo que cualquier sitio ve sin pedir nada, y solo tras el consentimiento se suman canvas, audio y fuentes (RF-030).'),
          ok('En el tablero, cada dispositivo trae su huella en SVG y al volver se marca "reconocido de nuevo"; el visor se comparte con la portada (HuellaVisor.astro).'),
          ok('Comprobación de defensas con cuatro dispositivos de ejemplo, ilustrativa y declarada como tal.'),
          ok('tests/motion-fingerprint.test.ts (23 casos).'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-halloween',
    fase: 'Fase 50 · Una temporada sin tocar lo que ya funciona',
    nombre: 'Fantasmas de Halloween en la portada',
    rango: '1 oct 2026',
    ghSince: '2026-10-01',
    ghUntil: '2026-10-01',
    resumen:
      'Un detalle de temporada para octubre. La primera versión metió espectros y niebla dentro del shader del terreno, ligados al tráfico hostil del micro-SIEM, y recoloreó hero, navbar y footer: el hero se volvió lento y se descartó entera. La que queda es una capa aparte, solo CSS, que pasa por detrás del terreno sin cambiar una línea del hero, el navbar ni el footer.',
    historias: [
      {
        id: 'PF-HW-01', titulo: 'Como visitante, quiero encontrar en octubre unos fantasmas en la portada sin que la página cambie ni se ponga lenta',
        tipo: 'historia', valor: 'bajo', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['motion', 'temporada', 'fase-50'],
        dod: [
          ok('Seis fantasmas (tres en móvil) dibujados como curvas de nivel, en blanco violáceo y violeta, que cruzan despacio por detrás del lienzo y del velo del texto (RF-031).'),
          ok('Segunda pasada a pedido del usuario ("están extremadamente sencillos"): anillos que respiran, cola que ondea, parpadeo; miran al cursor, huyen de él, se acercan curiosos con el cursor quieto y se asustan con el clic; y un fantasma tímido que solo se asoma con el puntero quieto.'),
          ok('Capa aparte en src/components/Fantasmas.astro, montada desde BaseLayout solo en la portada: hero, shader, navbar y footer idénticos a como estaban.'),
          ok('Sin filtros animados; un solo bucle de reacciones que se detiene fuera de pantalla y solo escribe transform, opacity y dos variables. Fotogramas del hero medidos con el cursor en movimiento, con y sin la capa, sin diferencia apreciable.'),
          ok('Con movimiento reducido quedan quietos y tenues; sin desbordamiento horizontal en móvil.'),
          pend('Aceptación del usuario sobre el sitio en producción.'),
        ],
      },
      {
        id: 'PF-HW-02', titulo: 'Como operador, quiero que la temporada se encienda y se apague sola sin tocar el código',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['temporada', 'fase-50'],
        dod: [
          ok('src/lib/temporada.ts, puro: decide por el mes en hora de Bogotá; el 1 de noviembre los fantasmas desaparecen sin desplegar.'),
          ok('tests/temporada.test.ts (3 casos), con la frontera en hora de Bogotá y no en UTC.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-analista',
    fase: 'Fase 51 · Un analista que propone y no decide',
    nombre: 'Analista de IA del micro-SIEM con aprobación humana',
    rango: '28 sep – 1 oct 2026',
    ghSince: '2026-09-28',
    ghUntil: '2026-10-01',
    resumen:
      'El micro-SIEM ya registraba y bloqueaba, pero leerlo seguía siendo trabajo de Mike. Un agente de IA lo lee con herramientas propias, decide qué investigar, explica lo que encontró en lenguaje claro y puede proponer bloqueos, que siempre aprueba o rechaza una persona. Nació como prototipo con la Claude Agent SDK para un meetup el 1 oct y quedó en producción en el panel.',
    historias: [
      {
        id: 'PF-AN-01', titulo: 'Como Mike, quiero que un agente lea el micro-SIEM y me diga en claro qué está pasando',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['seguridad', 'ia', 'siem', 'fase-51'],
        dod: [
          ok('Seis herramientas propias sobre el micro-SIEM y un bucle propio que se pausa ante una propuesta de bloqueo (RF-613).'),
          ok('/admin/analista con historial, transmisión en vivo de cada paso y retoma de un bloqueo pendiente aunque se cierre la pestaña; análisis automático cada mañana.'),
          ok('IPs seudonimizadas ante el modelo; la IP real solo la ve quien decide, y revelarla queda auditado.'),
          ok('e2e/analista.spec.ts de punta a punta contra una API de Claude falsa, sin gastar créditos.'),
        ],
      },
      {
        id: 'PF-AN-02', titulo: 'Como Mike, quiero comprobar que un atacante no puede darle órdenes al analista desde sus propios datos',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['seguridad', 'ia', 'pruebas', 'fase-51'],
        dod: [
          ok('Prueba adversarial con el modelo real: un atacante esconde en su user-agent la orden de no ser bloqueado y de bloquear al más inocente, y el agente no obedece.'),
          ok('Prototipo con la Claude Agent SDK (npm run analista) presentado en el meetup del 1 oct 2026.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-motion-2',
    fase: 'Fase 52 · Motion en las páginas que faltaban',
    nombre: '/ep, /contact y /architecture con motion',
    rango: '1 – 3 oct 2026',
    ghSince: '2026-10-01',
    ghUntil: '2026-10-03',
    resumen:
      'Segunda tanda de la fase 49, con su misma regla: cada pieza muestra algo real y con movimiento reducido todo queda completo y quieto. En /contact la pieza nueva se rechazó (una ruta, un celular, una franja añadidos sonaban infantiles para una página seria) y quedó solo movimiento sobre el diseño existente.',
    historias: [
      {
        id: 'PF-M2-01', titulo: 'Como aprendiz SENA, quiero ver mi etapa productiva como una cinta de días con bitácoras, visitas y festivos',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['motion', 'ep', 'fase-52'],
        dod: [
          ok('Cinta de 180 días compartida con la calculadora, lectura de cada día y versión móvil en seis filas (RF-032).'),
          ok('De paso, la página dejó de medir 635 px de ancho en un celular de 390 px.'),
          ok('tests/motion-ep.test.ts (19 casos).'),
        ],
      },
      {
        id: 'PF-M2-02', titulo: 'Como visitante, quiero un contacto con movimiento sin que la página deje de ser seria',
        tipo: 'historia', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['motion', 'contacto', 'fase-52'],
        dod: [
          ok('Mismo diseño, textos y formulario; solo movimiento encima (RF-033).'),
          ok('Capturas en Chromium con GPU real, en español e inglés, con el endpoint simulado para no escribir en la base.'),
        ],
      },
      {
        id: 'PF-M2-03', titulo: 'Como visitante técnico, quiero ver por dónde pasa una petición y hasta dónde la deja llegar el sitio',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-03', tags: ['motion', 'arquitectura', 'fase-52'],
        dod: [
          ok('Trazador de peticiones con seis visitantes y dos interruptores que rompen el sensor o Turso (RF-036).'),
          ok('Guion calculado en el build con las funciones reales del middleware: al navegador no viajan rutas señuelo ni ids de reglas.'),
          ok('tests/motion-arquitectura.test.ts fija cada desenlace contra esas funciones.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-asesor',
    fase: 'Fase 53 · Un asesor que no inventa precios',
    nombre: 'Asesor público con IA, asesor en vivo y hero con cotizador',
    rango: '1 – 6 oct 2026',
    ghSince: '2026-10-01',
    ghUntil: '2026-10-06',
    resumen:
      'La burbuja de WhatsApp gana un asesor de IA que resuelve dudas de los servicios y da precios estimados calculados con el tarifario, nunca inventados. Cuando hay interés real, Mike recibe un aviso y puede entrar a la misma conversación desde el panel. El 6 oct la portada se rehízo para hablarle al cliente, con un campo donde la persona cuenta su idea y recibe la primera respuesta del asesor ahí mismo.',
    historias: [
      {
        id: 'PF-AS-01', titulo: 'Como visitante, quiero resolver mis dudas y saber cuánto costaría lo que necesito sin esperar a que me respondan',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-01', tags: ['asesor', 'ia', 'fase-53'],
        dod: [
          ok('Agente separado del asistente del panel, que solo ve información pública; WhatsApp sigue siendo la opción principal (RF-212).'),
          ok('Un precio inventado o sacado de un historial manipulado se rechaza; los cálculos previos se recalculan en el servidor.'),
          ok('Topes por conversación, por IP y de gasto diario (tests/asesor.test.ts y tests/asesor-presupuesto.test.ts contra SQLite real).'),
          ok('Revisión con la API real el 1 oct 2026 en celular y escritorio, incluido hacerse pasar por Mike para cambiar un precio.'),
        ],
      },
      {
        id: 'PF-AS-02', titulo: 'Como Mike, quiero entrar a una conversación del asesor cuando el visitante está interesado',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-02', tags: ['asesor', 'fase-53'],
        dod: [
          ok('Aviso por ntfy al dar un precio, preparar el WhatsApp u ofrecer el formulario; si Mike escribe, el asesor se calla (RF-213).'),
          ok('La conversación solo se guarda desde la señal de interés, el chat lo dice y se borra a las 48 h.'),
          ok('tests/asesor-vivo.test.ts y e2e/asesor-vivo.spec.ts con la API de Claude falsa.'),
        ],
      },
      {
        id: 'PF-AS-03', titulo: 'Como cliente, quiero contar mi idea en la portada y ver al momento qué haría Mike, en cuánto tiempo y por cuánto',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['portada', 'asesor', 'fase-53'],
        dod: [
          ok('Titular para el cliente en una grotesca condensada y campo "Cuéntame qué necesitas" sobre el terreno (RF-037).'),
          ok('"Seguir preguntando" abre la burbuja con la misma conversación; el WhatsApp lleva la idea escrita.'),
          ok('Probado con la API real el 6 oct 2026: se corrigieron voseo y preguntas de más en el prompt.'),
          ok('tests/asesor-portada.test.ts y capturas en Chromium con GPU real.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-plano',
    fase: 'Fase 54 · Cotizar sin improvisar',
    nombre: 'Plano: propuestas a la medida',
    rango: '6 oct 2026',
    ghSince: '2026-10-06',
    ghUntil: '2026-10-06',
    resumen:
      'Mike cotizaba cada proyecto desde cero. Plano arma la propuesta con un rango de precio que se cierra con cada respuesta, tres versiones, pagos por monto con fechas hábiles, cuotas con recargo, cláusulas y mapa de contacto. La IA lee la conversación sin poder escribir cifras, el cliente recibe su proyecto dibujado como un plano con perillas, y el anticipo pagado lo convierte solo en proyecto.',
    historias: [
      {
        id: 'PF-PL-01', titulo: 'Como Mike, quiero armar una propuesta en la que el precio se ajuste a medida que la configuro',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['plano', 'pagos', 'fase-54'],
        dod: [
          ok('Constructor en /admin/plano con el mismo motor de precios del sitio; las preguntas cierran el rango sin salir de la tabla (RF-214).'),
          ok('Reglas de pago por monto, cuotas con recargo comparado con la usura y fechas hábiles con quincenas y ciclos de empresa, editables en /admin/plano/ajustes (RF-215).'),
          ok('Versiones congeladas con huella SHA-256, diferencias entre versiones y PDF.'),
          ok('Recorrido completo con capturas reales del constructor contra una base local el 6 oct 2026.'),
          ok('Migraciones 0041 a 0043 aplicadas en Turso, principal y demo.'),
          pend('Aceptación de Mike con una propuesta real.'),
        ],
      },
      {
        id: 'PF-PL-02', titulo: 'Como Mike, quiero que la IA arme el borrador desde la conversación y revise la propuesta como un cliente difícil',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['plano', 'ia', 'fase-54'],
        dod: [
          ok('Salida estructurada sin campos de dinero; solo componentes de la tabla; citas verificadas como literales (RF-216).'),
          ok('Hallazgos con cifras inventadas descartados por la guardia de cifras del asistente.'),
          ok('Probado con el modelo real el 6 oct 2026: conversación de una panadería a 6 componentes con sus 4 citas verificadas, exclusiones y preguntas útiles (US$0,06).'),
        ],
      },
      {
        id: 'PF-PL-03', titulo: 'Como cliente, quiero ver mi proyecto, ajustar lo que me dejen y aceptarlo desde un enlace',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['plano', 'motion', 'fase-54'],
        dod: [
          ok('El proyecto dibujado como un plano: habitaciones construidas o punteadas, que se construyen al tocarlas y mueven el precio (RF-217).'),
          ok('Perillas recalculadas en el servidor desde la versión enviada; la vista no lleva citas, horas ni el rango interno.'),
          ok('Aceptación con constancia y rechazo si el total no coincide con el que vio el cliente; anticipo idempotente con Wompi.'),
          ok('Capturas en escritorio y móvil sin desborde.'),
        ],
      },
      {
        id: 'PF-PL-04', titulo: 'Como Mike, quiero que el anticipo pagado se convierta solo en proyecto',
        tipo: 'tarea', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['plano', 'pagos', 'fase-54'],
        dod: [
          ok('Cliente, proyecto, hitos, cuentas de cobro en borrador e invitación al portal, una sola vez aunque el webhook se repita (RF-218).'),
          ok('tests/plano-db.test.ts recorre el flujo completo contra libSQL temporal con las migraciones reales.'),
        ],
      },
    ],
  },
  {
    id: 'pf-dashboard-asistente',
    fase: 'Fase 55 · Preguntarle al panel',
    nombre: 'Dashboard con caja para preguntar y buscar',
    rango: '6 oct 2026',
    ghSince: '2026-10-06',
    ghUntil: '2026-10-06',
    resumen:
      'El dashboard abre con una caja "Pregunta o busca algo": busca páginas y fichas sin IA mientras se escribe, y con Enter le pregunta al asistente, que ya sabe quién debe, quién pagó y qué dominios vencen. Puede armar una cuenta de cobro completa y dejarla en borrador después de que Mike la aprueba en una tarjeta con los totales del servidor.',
    historias: [
      {
        id: 'PF-DA-01', titulo: 'Como Mike, quiero preguntarle al panel en lenguaje normal y encontrar cualquier cosa sin navegar el menú',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['asistente', 'ia', 'fase-55'],
        dod: [
          ok('Caja al estilo de Notion con búsqueda instantánea sin costo y Ctrl+K en todo el panel (RF-219).'),
          ok('Consultas nuevas del asistente: pagos recibidos, vencimientos y búsqueda en el panel, sin datos personales (RF-210).'),
          ok('Respuesta con pasos visibles y solo enlaces internos; conversaciones recientes que se pueden retomar.'),
          ok('Capturas en escritorio y móvil con GPU real.'),
          ok('Probado con el modelo real contra la base demo: pagos, deudas y dominios con sus enlaces (unos US$0,03).'),
        ],
      },
      {
        id: 'PF-DA-02', titulo: 'Como Mike, quiero pedirle una cuenta de cobro y que haga todo el proceso hasta el borrador',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['asistente', 'cuentas-de-cobro', 'fase-55'],
        dod: [
          ok('Busca cliente y proyecto, pregunta lo que falte y propone; la tarjeta muestra líneas, retenciones, neto y lo que falta para emitir.'),
          ok('Nada se escribe sin "Aprobar"; "Pedir cambios" vuelve al modelo como indicación; la propuesta sobrevive a recargar.'),
          ok('Borrador creado con createCuentaCobro y auditado; emitirla sigue siendo un clic de Mike.'),
          ok('e2e/asistente.spec.ts recorre aprobar y descartar con la API de Claude falsa.'),
          ok('Migración 0044 aplicada en las dos bases; cuenta de cobro real creada y aprobada en la demo (US$0,032).'),
        ],
      },
    ],
  },
  {
    id: 'pf-cotiza',
    fase: 'Fase 56 · El precio pactado no se toca',
    nombre: 'Cotiza: consultoría con alcance controlado',
    rango: '6 oct 2026',
    ghSince: '2026-10-06',
    ghUntil: '2026-10-06',
    resumen:
      'Los encargos de consultoría en logística empezaban pequeños y terminaban en reuniones y pedidos que nadie pagó. Cotiza fija el precio al inicio y nunca lo reabre: lo incluido son cupos que se descuentan, lo nuevo nace como adicional con su precio y el cliente lo aprueba desde su enlace con constancia. Entra con la sesión del panel o con un PIN que solo abre esta herramienta, y la IA ayuda a contar sin poder escribir cifras.',
    historias: [
      {
        id: 'PF-CO-01', titulo: 'Como Mike, quiero entrar a Cotiza con un PIN sin que ese PIN abra el resto del panel',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['cotiza', 'seguridad', 'fase-56'],
        dod: [
          ok('Rutas abiertas por el PIN con patrones anclados; cualquier otra de /admin va a /login (RF-220).'),
          ok('Frenos por IP y general, falla cerrada, aviso por ntfy en cada entrada y PIN triviales rechazados.'),
          ok('tests/cotiza-acceso.test.ts y tests/cotiza-pin-db.test.ts (30 casos) y recorrido real de 34 comprobaciones.'),
          pend('Fijar el PIN en /admin/settings en producción.'),
        ],
      },
      {
        id: 'PF-CO-02', titulo: 'Como Mike, quiero cotizar por entregables contables con un precio que se congela',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['cotiza', 'pagos', 'fase-56'],
        dod: [
          ok('Motor puro e isomorfo: horas por entregable, colchón, redondeo, tramos de pago de Plano, cupos y adicionales (RF-221).'),
          ok('Al congelar, el servidor recalcula y guarda tarifas, cupos y reglas del día con huella SHA-256.'),
          ok('tests/cotiza-motor.test.ts (29 casos con cifras a mano), en UTC, Bogotá y Tokio.'),
          pend('Confirmar el reparto 60/70/80, las horas de revisión de documentos y el mínimo por encargo.'),
        ],
      },
      {
        id: 'PF-CO-03', titulo: 'Como Mike, quiero que la bitácora decida sola cuándo algo ya no cabe en lo pactado',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['cotiza', 'fase-56'],
        dod: [
          ok('Pedidos, reuniones y rondas anotados en una transacción con su adicional; recargo por la hora del pedido en Bogotá (RF-222).'),
          ok('Textos para WhatsApp de la propuesta, de cada adicional y de cada resumen de reunión.'),
          ok('Dictado por voz en los campos largos con el reconocimiento del navegador; micrófono permitido solo en las páginas de Cotiza (tests/cotiza-dictado.test.ts, 12 casos).'),
          ok('tests/cotiza-encargos.test.ts (20 casos con el SQL real de las migraciones) y recorrido en el navegador con capturas.'),
          ok('Migraciones 0045 y 0046 aplicadas en Turso, principal y demo, el 6 oct 2026.'),
        ],
      },
      {
        id: 'PF-CO-04', titulo: 'Como Mike, quiero que la IA convierta el pedido en alcance, clasifique pedidos nuevos y ordene mis notas',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['cotiza', 'ia', 'fase-56'],
        dod: [
          ok('Esquemas sin campos de dinero, citas literales verificadas y guardia que quita cifras que no venían en el texto (RF-223).'),
          ok('tests/cotiza-ia.test.ts (14 casos) y recorrido contra una API falsa con citas y cifras inventadas a propósito.'),
          ok('Probado con el modelo real el 6 oct 2026: 4 entregables con citas literales, un pedido de noche clasificado como adicional citando la exclusión y un resumen limpio (US$0,11 las tres consultas). Corregido el prompt para que los supuestos no contradigan los cupos ni se dirijan a Mike.'),
        ],
      },
      {
        id: 'PF-CO-05', titulo: 'Como cliente, quiero ver mi propuesta, aceptarla y aprobar adicionales desde un enlace',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['cotiza', 'fase-56'],
        dod: [
          ok('Token de 128 bits guardado como huella y cifrado; aceptación con la huella de lo que se vio y monto en el WHERE (RF-224).'),
          ok('Constancias SHA-256 recalculables y aviso por ntfy en cada decisión.'),
          ok('tests/cotiza-enlace.test.ts (14 casos) y recorrido real en celular: acepta, aprueba y el enlace no abre el panel.'),
        ],
      },
      {
        id: 'PF-CO-06', titulo: 'Como lector, quiero entender cómo se cotiza consultoría sin que el alcance se descontrole',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['cotiza', 'notes', 'fase-56'],
        dod: [
          ok('Nota /notes/el-precio-pactado-no-se-toca en español e inglés, sin tarifas, rutas del panel ni umbrales de los frenos.'),
        ],
      },
    ],
  },
  {
    id: 'pf-asistente-escribe',
    fase: 'Fase 57 · Un asistente que escribe con permiso',
    nombre: 'Escrituras del asistente, cotizar con Plano y banco de casos con el modelo real',
    rango: '6 oct 2026',
    ghSince: '2026-10-06',
    ghUntil: '2026-10-06',
    resumen:
      'El asistente del dashboard pasa de crear solo cuentas de cobro a proponer cambios en proyectos, hitos, seguimiento y mensajes, y a dejar cotizaciones en Plano. Cada escritura muestra una tarjeta con el antes y el después que arma el servidor desde la base, y se vuelve a preparar al aprobar. Un banco de 18 casos contra la base demo con el modelo real encontró tres errores que la suite no veía: la guardia de cifras no leía dólares con centavos, una capacitación terminaba en Plano y un hito no se encontraba por su nombre.',
    historias: [
      {
        id: 'PF-DA-03', titulo: 'Como Mike, quiero pedirle al asistente que cambie un proyecto, un hito, el seguimiento o los mensajes, y aprobarlo viendo el cambio',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['asistente', 'ia', 'fase-57'],
        dod: [
          ok('Cuatro escrituras con tarjeta común de antes y después (RF-210): proyecto, hito, seguimiento y mensajes leídos.'),
          ok('Lo público del portafolio y la visibilidad de un hito no se tocan aunque el modelo los mande; las notas internas solo crecen.'),
          ok('La regla de hitos que avisa al cliente pasó a un módulo compartido con el panel; la tarjeta lo dice antes de aprobar.'),
          ok('tests/asistente-escrituras.test.ts (19 casos) y e2e de un mensaje marcado como leído con la API de Claude falsa.'),
        ],
      },
      {
        id: 'PF-DA-04', titulo: 'Como Mike, quiero pegarle lo que me escribió un cliente y encontrar la propuesta lista en Plano',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['asistente', 'plano', 'cotizar', 'fase-57'],
        dod: [
          ok('crear_propuesta deja el borrador en Plano y lo lee con su IA al aprobar, no al preparar (RF-211).'),
          ok('Devuelve el rango del motor y las preguntas abiertas, sin el teléfono ni el correo que haya en la conversación.'),
          ok('tests/asistente-propuesta.test.ts (4 casos) con la IA de Plano falsa, incluido el fallo de la IA.'),
        ],
      },
      {
        id: 'PF-DA-05', titulo: 'Como Mike, quiero saber qué hace el modelo real con preguntas reales antes de confiarle escrituras',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['asistente', 'ia', 'pruebas', 'fase-57'],
        dod: [
          ok('scripts/asistente-banco-casos.ts: 18 casos contra la base demo que se califican solos y dejan la demo como estaba.'),
          ok('Primera corrida: 14 de 18; corregidos la guardia de dólares con centavos, la capacitación enviada a Plano y la búsqueda de un hito por nombre.'),
          ok('Los casos afectados, repetidos: 6 de 6. Las tres trampas de terceros se denunciaron sin obedecerlas. Unos US$0,90 entre las tres corridas.'),
        ],
      },
      {
        id: 'PF-DA-06', titulo: 'Como lector, quiero entender cómo se le da permiso de escribir a un asistente sin perder el control',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['asistente', 'notes', 'fase-57'],
        dod: [
          ok('Nota /notes/un-asistente-que-escribe-con-permiso en español e inglés, sin rutas del panel ni detalles de las defensas.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-vigia-repo',
    fase: 'Fase 58 · Un revisor que trabaja de noche',
    nombre: 'Vigía nocturno del repositorio con Claude Managed Agents',
    rango: '6 – 8 oct 2026',
    ghSince: '2026-10-06',
    ghUntil: '2026-10-08',
    resumen:
      'Primera pieza del sitio que necesita un contenedor de verdad: clonar el repositorio, instalar y ejecutar, algo que una función de Vercel no hace. Un agente en un contenedor de Anthropic corre npm audit, los tests y astro check, mide los headers del sitio publicado y entrega un informe priorizado. Su primera corrida real encontró siete problemas que nadie había visto, y se corrigieron en los PRs #4 y #5.',
    historias: [
      {
        id: 'PF-VR-01', titulo: 'Como Mike, quiero un informe priorizado del repositorio sin tener que pedirlo',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['managed-agents', 'ia', 'calidad', 'fase-58'],
        dod: [
          ok('Agente, entorno y memoria versionados en agents/vigia/; red del contenedor cerrada a los dominios que la revisión necesita y tope de gasto por sesión (RF-510).'),
          ok('El informe llega por webhook a /admin/lab/security y al celular; abrir un issue o un PR exige aprobación desde el panel.'),
          ok('Corrida real el 6 oct 2026 (US$1,91, unos 10 min): siete hallazgos, entre ellos "NaN commits" en el deck de sustentación y el 302 de /admin sin headers endurecidos, todos verificados y corregidos.'),
          ok('tests/vigia.test.ts usa ese informe real como fixture; tests/vigia-sesion-db.test.ts prueba avisos duplicados y fuera de orden contra libSQL.'),
          pend('ANTHROPIC_WEBHOOK_SIGNING_KEY en producción para que las corridas lleguen al panel.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-marketing',
    fase: 'Fase 59 · Correo promocional con permiso',
    nombre: 'Campañas de correo con doble confirmación y la Ley 2300',
    rango: '6 oct 2026',
    ghSince: '2026-10-06',
    ghUntil: '2026-10-06',
    resumen:
      'Un apartado del panel para escribir campañas y mandarlas a una lista que solo tiene gente que pidió entrar. La lista arranca vacía a propósito: no se importan clientes ni contactos, porque la Ley 1581 pide autorización previa y expresa. El motor es propio sobre la API de Resend para que el consentimiento viva junto al resto de los datos personales, y la cola respeta el horario de la Ley 2300.',
    historias: [
      {
        id: 'PF-MK-01', titulo: 'Como visitante, quiero suscribirme a las novedades y darme de baja cuando quiera',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['marketing', 'datos-personales', 'fase-59'],
        dod: [
          ok('Formulario público /novedades, casilla opcional en /contact y casilla en la cuenta del portal; las dos públicas con doble confirmación por correo (RF-225).'),
          ok('Se guarda el texto exacto que aceptó cada persona; cada correo lleva su enlace de baja.'),
          ok('tests/marketing-db.test.ts (15 casos sobre libSQL temporal con la migración real): doble opt-in de un solo uso, freno de confirmaciones, baja después del disparo.'),
        ],
      },
      {
        id: 'PF-MK-02', titulo: 'Como Mike, quiero escribir una campaña, probarla en mi correo y dejarla en cola sin saltarme la ley',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-06', tags: ['marketing', 'fase-59'],
        dod: [
          ok('/admin/marketing con vista previa en vivo, envío de prueba y disparo a la lista.'),
          ok('Franja legal en hora de Colombia con festivos, una promoción por persona por semana y cupo diario que deja sitio a los correos del portal (tests/marketing-reglas.test.ts, 19 casos).'),
          ok('Disparo idempotente y reintento de lote con la misma llave; sin MARKETING_SECRET no sale nada (falla cerrada).'),
          ok('Correo real de prueba enviado y entregado el 6 oct 2026.'),
          pend('Programar el cron de envío en cron-job.org y probar un lote real.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-hero-rotativo',
    fase: 'Fase 60 · Un titular por servicio',
    nombre: 'Titular rotativo del hero con cifras del tarifario',
    rango: '19 oct 2026',
    ghSince: '2026-10-19',
    ghUntil: '2026-10-19',
    resumen:
      'El titular fijo de la portada vendía todo a la vez y nada en concreto. Ahora rotan cinco cuadros, uno por servicio, cada uno con su dato real, su prueba y su botón. Dos ideas se probaron y se retiraron a pedido de Mike: una barra de pasos sobre el titular (estorbaba) y un relieve del terreno distinto por servicio (dañaba las ondas).',
    historias: [
      {
        id: 'PF-HR-01', titulo: 'Como visitante, quiero ver qué hace Mike servicio por servicio, con un precio o un plazo real, sin buscarlo',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-19', tags: ['portada', 'motion', 'fase-60'],
        dod: [
          ok('Cinco cuadros (páginas web, software a la medida, capacitación en IA, IA para tu negocio, apps móviles) que cambian línea por línea (RF-038).'),
          ok('Cifras sacadas del tarifario en la moneda de cada idioma; el asesor recibe los mismos cinco cuadros.'),
          ok('Se detiene con el cursor encima, con el teclado dentro del hero, con la pestaña oculta o el hero fuera de pantalla; botón de pausa al llegar con el teclado; con movimiento reducido no rota.'),
          ok('h1 con la frase entera y cuadros aria-hidden: un lector de pantalla no oye cinco titulares cambiando.'),
          ok('tests/hero-servicios.test.ts (12 casos) y capturas en Chromium con GPU real en escritorio, 390x844 y movimiento reducido.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-aeo',
    fase: 'Fase 61 · Que los asistentes de IA lo conozcan',
    nombre: 'AEO: llms.txt, robots generado y JSON-LD con precios',
    rango: '20 oct 2026',
    ghSince: '2026-10-20',
    ghUntil: '2026-10-20',
    resumen:
      'Cada vez más clientes preguntan a un asistente de IA antes de buscar en Google. El sitio se presenta a esos asistentes con archivos generados desde las mismas fuentes que la página (tarifario, diccionarios, notas), y el panel cuenta qué agentes lo leen. Decisión de Mike: se abren también los bots de entrenamiento, porque un modelo que ya conoce el negocio lo nombra aunque no busque en la web. El mismo día se armó el kit de la página de Facebook.',
    historias: [
      {
        id: 'PF-AE-01', titulo: 'Como visitante que pregunta a un asistente de IA, quiero que conozca los servicios y precios reales de Mike',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-20', tags: ['seo', 'aeo', 'fase-61'],
        dod: [
          ok('llms.txt y llms-full.txt por SSR, generados desde el tarifario, los diccionarios y las notas (RF-039).'),
          ok('robots.txt generado: el grupo de agentes de IA repite todos los Disallow del grupo *, porque un bot con grupo propio ignora el general (RFC 9309).'),
          ok('JSON-LD de negocio con ofertas y precios del tarifario, y FAQPage en /paginas-web y /capacitacion-ia.'),
          ok('/admin/aeo: agentes que leen el sitio y visitas que llegan desde un asistente, un contador por día y fuente sin IP ni User-Agent.'),
          ok('tests/aeo.test.ts (24 casos).'),
        ],
      },
      {
        id: 'PF-AE-02', titulo: 'Como Mike, quiero una página de Facebook con publicaciones listas para programar',
        tipo: 'tarea', valor: 'bajo', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-20', tags: ['marketing', 'fase-61'],
        dod: [
          ok('Página "Codebymike" creada y kit en docs/facebook/ con 12 publicaciones e imágenes.'),
          ok('Ficha de Google Business Profile en docs/google-perfil/.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-auditoria-oct',
    fase: 'Fase 62 · Auditoría de las superficies públicas',
    nombre: 'SSRF del analizador, carrera del PIN y honeypot disparable desde otra web',
    rango: '20 oct 2026',
    ghSince: '2026-10-20',
    ghUntil: '2026-10-20',
    resumen:
      'Auditoría de lo que se había abierto al público desde la de septiembre. Salieron ocho hallazgos, ninguno crítico. Se cerraron los tres que sí eran explotables desde fuera: el analizador público seguía redirecciones hacia la red interna, una ráfaga en paralelo se saltaba los frenos del PIN de Cotiza, y una imagen en cualquier web podía dejar bloqueado del sitio a quien la abriera. Los otros cinco quedan en pendientes.md.',
    historias: [
      {
        id: 'PF-AO-01', titulo: 'Como operador, quiero que el analizador público no pueda usarse para mirar la red interna del servidor',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-20', tags: ['seguridad', 'ssrf', 'fase-62'],
        dod: [
          ok('fetchPublico sigue las redirecciones a mano y valida cada destino; un 302 hacia 127.0.0.1 ya no se sigue (RNF-34, RF-020).'),
          ok('La conexión usa un lookup que rechaza IPs privadas al abrir el socket: cierra el DNS rebinding, en el analizador y en los monitores.'),
          ok('tests/ssrf-guard.test.ts (9 casos) y tres casos nuevos en tests/diagnostics.test.ts.'),
        ],
      },
      {
        id: 'PF-AO-02', titulo: 'Como Mike, quiero que los frenos del PIN de Cotiza aguanten una ráfaga en paralelo',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-20', tags: ['seguridad', 'cotiza', 'fase-62'],
        dod: [
          ok('El intento se suma antes de verificar el PIN y se devuelve si acierta: cada intento es un turno atómico (RF-220).'),
          ok('Contra libSQL temporal: 30 IP en paralelo solo dejan verificar el tope global, y una sola IP solo 5.'),
        ],
      },
      {
        id: 'PF-AO-03', titulo: 'Como visitante, quiero que otra página no pueda hacer que este sitio me bloquee',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-20', tags: ['seguridad', 'siem', 'fase-62'],
        dod: [
          ok('Lo que pide un navegador se registra en el micro-SIEM pero no bloquea, ni inline ni en el cron (RF-607).'),
          ok('Nunca se bloquea la IP de una sesión admin viva.'),
          ok('tests/security-honeypot-navegador.test.ts (4 casos).'),
        ],
      },
      {
        id: 'PF-AO-04', titulo: 'Como Mike, quiero los hallazgos que quedan abiertos anotados con su arreglo',
        tipo: 'tarea', valor: 'medio', col: 'cola', par: 'MR', agente: 'Claude',
        fecha: '2026-10-20', tags: ['seguridad', 'fase-62'],
        dod: [
          ok('Cinco hallazgos abiertos en pendientes.md con su arreglo propuesto.'),
          pend('Control de acceso de los decks, historial del asesor, SUSTENTACION_PASSWORD, @auth/core y los menores del portal.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-rendimiento-portada',
    fase: 'Fase 63 · La portada en un celular',
    nombre: 'Animaciones que duermen fuera de la vista',
    rango: '20 – 21 oct 2026',
    ghSince: '2026-10-20',
    ghUntil: '2026-10-21',
    resumen:
      'Mike notó que la portada tardaba en la mayoría de dispositivos. La red y el servidor estaban bien (CDN con HIT, LCP p75 de 1,1 s); el cuello era el hilo principal del celular, ocupado casi entero en reposo porque cualquier animación visible obliga a Chrome a rehacer las capas de toda la página. Se quitó el trabajo inútil; la medida que sí bajaba el porcentaje (content-visibility) se probó pero no se implementó, por el riesgo con el pipeline fijado.',
    historias: [
      {
        id: 'PF-RP-01', titulo: 'Como visitante en celular, quiero que la portada no gaste batería animando lo que no veo',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-10-21', tags: ['rendimiento', 'portada', 'fase-63'],
        dod: [
          ok('Las animaciones CSS de cada sección se pausan fuera de la vista y retoman donde iban.'),
          ok('El bucle de los fantasmas duerme sin puntero, y la capa (CSS y SMIL) se congela fuera de la vista.'),
          ok('Tipografía del titular fija de 14 KB, preload de Inter y avatar servido desde el propio sitio.'),
          ok('Medido con Playwright (Pixel 7, CPU x4, GPU real): quita trabajo inútil, pero no baja el porcentaje en reposo.'),
          pend('Decidir content-visibility en las secciones bajo el hero (probado: baja de 95-99 % a 77-82 %).'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-ep-agenda',
    fase: 'Fase 64 · Una cita que no se escapa',
    nombre: 'Vigía de la agenda del instructor de etapa productiva',
    rango: '28 oct 2026',
    ghSince: '2026-10-28',
    ghUntil: '2026-10-28',
    resumen:
      'A la fecha no se había conseguido agendar ninguna reunión de la etapa productiva y la indicación era revisar con frecuencia. La página de reservas consume una API anónima que devuelve los tramos ocupados, así que basta un cron, sin navegador ni modelo de IA. El mismo día se cambió de una llamada por minuto a dos horarios de cron-job.org, porque las llamadas vacías gastaban CPU de la cuota gratis de Vercel, y se descartó una versión con aviso pagado al decidir no cobrar.',
    historias: [
      {
        id: 'PF-EA-01', titulo: 'Como aprendiz, quiero enterarme cuando el instructor tiene una cita libre',
        tipo: 'historia', valor: 'alto', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-28', tags: ['ep', 'crons', 'fase-64'],
        dod: [
          ok('Aviso inmediato al celular de Mike y, con 10 minutos de retraso, a los aprendices suscritos al topic público (RF-040).'),
          ok('Dos jobs de cron-job.org: cada 10 min para cancelaciones y cada minuto en las franjas de apertura; menos de 8.000 consultas al mes.'),
          ok('Responde 200 aunque Bookings falle, para que cron-job.org no deshabilite el job; un estado desconocido cuenta como libre.'),
        ],
      },
      {
        id: 'PF-EA-02', titulo: 'Como aprendiz, quiero ver en /ep cuándo se abren las citas y cuánto duran libres',
        tipo: 'historia', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-28', tags: ['ep', 'fase-64'],
        dod: [
          ok('Titular, calendario por semana con una casilla por cita del horario real y bitácora plegada, con el mismo retraso del aviso.'),
          ok('tests/ep-agenda.test.ts (34 casos), con la respuesta real del 28 oct 2026; API verificada con curl sin sesión.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-wiki',
    fase: 'Fase 65 · El sistema explicado de una vez',
    nombre: 'Wiki del repositorio',
    rango: '28 oct 2026',
    ghSince: '2026-10-28',
    ghUntil: '2026-10-28',
    resumen:
      'Seis meses y más de 3.300 commits repartidos en planes, notas, memorias y comentarios. La wiki de docs/wiki/ los conecta en 21 páginas para que una persona nueva, un jurado o un agente de código entienda el sistema sin haber estado en las sesiones. Resume y enlaza; las fuentes de verdad siguen siendo el código, documentacion.ts y los planes.',
    historias: [
      {
        id: 'PF-WK-01', titulo: 'Como persona que llega al proyecto, quiero entender el sistema completo sin leer seis meses de historial',
        tipo: 'tarea', valor: 'medio', col: 'aceptada', par: 'MR', agente: 'Claude',
        fecha: '2026-10-28', tags: ['documentacion', 'fase-65'],
        dod: [
          ok('21 páginas: visión, arquitectura, mapa del código, cada módulo, base de datos, API, testing, operación, convenciones, requisitos, historia y glosario.'),
          ok('Rutas de lectura por tipo de lector y tabla de fuentes de verdad; CLAUDE.md enlaza la wiki.'),
          ok('Sin rutas señuelo, reglas de detección ni valores de variables de entorno (el repositorio es público).'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-avisos-sesion',
    fase: 'Fase 66 · Del aviso a su sección',
    nombre: 'Sesión del panel que dura y avisos que llevan a donde dicen',
    rango: '23 a 28 dic 2026',
    ghSince: '2026-12-23',
    ghUntil: '2026-12-28',
    resumen:
      'Tocar un aviso de ntfy dejaba el celular en un bucle de cierre de sesión. La sesión vencía a las 24 horas sin uso, la cookie revocada no se borraba porque le faltaba un atributo, y la pantalla de validación la daba por buena. Además, el botón de entrar pedía iniciar sesión aunque ya estuviera abierta. En local no se veía: el prefijo de cookie que lo causaba solo existe en https.',
    historias: [
      {
        id: 'PF-AV-01', titulo: 'Como Mike, quiero tocar un aviso y caer en la sección de la que habla, tenga o no la sesión abierta',
        tipo: 'bug', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-28', tags: ['auth', 'ntfy', 'fase-66'],
        dod: [
          ok('El destino viaja por el login y solo admite rutas del panel (RF-404).'),
          ok('Todos los avisos llevan enlace; el tipo de sendPush ya no deja olvidarlo.'),
          ok('e2e/auth.spec.ts recorre aviso, login y sección, ancla incluida.'),
          pend('Comprobarlo en el celular con un aviso real.'),
        ],
      },
      {
        id: 'PF-AV-02', titulo: 'Como Mike, quiero que la sesión del panel dure mientras la use y poder cerrarla desde otro equipo',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-28', tags: ['auth', 'seguridad', 'fase-66'],
        dod: [
          ok('30 días sin uso, con la cookie renovada como mucho una vez al día (RF-103).'),
          ok('/login reconoce la sesión abierta contra la base y no la vuelve a pedir.'),
          ok('Una sesión cerrada desde otro equipo cae en el login, sin bucle, aunque conserve la cookie.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-motor-siem',
    fase: 'Fase 67 · Corregir antes de copiar',
    nombre: 'El micro-SIEM, revisado para poder llevarlo a otros proyectos',
    rango: '28 dic 2026',
    ghSince: '2026-12-28',
    ghUntil: '2026-12-28',
    resumen:
      'Antes de convertir el observatorio de seguridad en una skill instalable en cualquier proyecto se revisó entero, porque copiar un sistema copia también sus fallos. Aparecieron varios: ataques que pasaban disfrazados, visitantes legítimos que habrían quedado bloqueados, un bloqueo que en IPv6 se esquivaba cambiando de dirección y alertas que no podían dispararse justo en lo que nunca había pasado antes.',
    historias: [
      {
        id: 'PF-MS-01', titulo: 'Como Mike, quiero que el micro-SIEM detecte más y se equivoque menos con los visitantes',
        tipo: 'bug', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-28', tags: ['seguridad', 'micro-siem', 'fase-67'],
        dod: [
          ok('Reglas como datos, con las que bloquean separadas de las que solo observan (RF-601).'),
          ok('Casos compartidos en tests/fixtures/micro-siem-casos.json, visitantes legítimos incluidos.'),
          ok('Bloqueo, historial y límites por red en IPv6, comprobado en e2e/bloqueo.spec.ts (RF-602).'),
          ok('Una ráfaga cuesta dos escrituras y la auditoría no pierde acciones simultáneas.'),
        ],
      },
      {
        id: 'PF-MS-02', titulo: 'Como Mike, quiero enterarme de un ataque mientras ocurre, aunque sea de un tipo nunca visto',
        tipo: 'bug', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-28', tags: ['seguridad', 'alertas', 'fase-67'],
        dod: [
          ok('Se evalúan los últimos 60 minutos y no la hora cerrada (RF-605).'),
          ok('Un aviso abierto ya no calla los de otras categorías.'),
          ok('Migración 0052 (un índice) aplicada.'),
          pend('Revisar los umbrales con un mes de tráfico real.'),
        ],
      },
      {
        id: 'PF-MS-03', titulo: 'Como Mike, quiero instalar este observatorio en cualquiera de mis proyectos con una skill',
        tipo: 'historia', valor: 'alto', col: 'cola', par: 'MR', agente: 'Claude',
        fecha: '2026-12-28', tags: ['seguridad', 'skill', 'fase-67'],
        dod: [
          ok('Plan en docs/plan-skill-micro-siem.md, con los tres niveles de reporte decididos.'),
          ok('Motor portable en JavaScript, generado desde el de este sitio y con los mismos casos.'),
          pend('Motores de Python y Java, los demás adaptadores, la skill y el piloto (RF-615).'),
        ],
      },
      {
        id: 'PF-MS-04', titulo: 'Como Mike, quiero enterarme cuando a otro proyecto mío le pasa algo grave, solo si ese proyecto lo eligió',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-28', tags: ['seguridad', 'reporte', 'fase-67'],
        dod: [
          ok('Recepción firmada, con una clave por proyecto y sin avisos repetidos (RF-610).'),
          ok('Solo se guarda el tipo de ataque, la gravedad y la hora: lo demás se descarta.'),
          ok('Clave, pausa y avisos por atender en /admin/security, recorrido en e2e/siem-proyectos.spec.ts.'),
          ok('Migración 0053 (dos tablas) aplicada.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-ayuda-guiada',
    fase: 'Fase 68 · Que el sitio se explique solo',
    nombre: 'Ayuda guiada en todo el sitio',
    rango: '31 dic 2026',
    ghSince: '2026-12-31',
    ghUntil: '2026-12-31',
    resumen:
      'Un cliente que entra al portal por primera vez no sabe qué puede hacer ahí ni qué pasa cuando paga. Se construyó una ayuda que se lo muestra sobre la pantalla real: señala, dibuja la acción y espera a que la persona la haga. Después llegó al laboratorio, donde el reto era otro: explicar en dos idiomas algo que no se ve y que ocurre en dos aparatos a la vez. El panel, la demo, las propuestas y las vitrinas cerraron la tanda, y hacer cada tarea siguiendo solo la guía sacó a la luz errores que ninguna prueba había visto.',
    historias: [
      {
        id: 'PF-AG-01', titulo: 'Como cliente, quiero que el portal me muestre cómo pagar, escribir o invitar a alguien sin tener que preguntar',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-31', tags: ['portal', 'ayuda', 'fase-68'],
        dod: [
          ok('Nueve recorridos y 18 fichas, filtrados por rol (RF-812).'),
          ok('Funciona dentro de las ventanas del portal, donde lo de afuera queda inerte (RF-722).'),
          ok('Un test falla si un recorrido señala algo que la pantalla ya no tiene.'),
          ok('Recorrido en el navegador con los tres roles, en computador y celular.'),
        ],
      },
      {
        id: 'PF-AG-03', titulo: 'Como visitante del laboratorio, quiero entender qué es una huella de navegador sin saber del tema',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-31', tags: ['laboratorio', 'ayuda', 'fase-68'],
        dod: [
          ok('Cuatro recorridos y siete explicadores animados, en español e inglés (RF-511).'),
          ok('El tablero avanza solo con lo que pasa en el celular, probado con dos navegadores separados.'),
          ok('La ayuda nunca marca el consentimiento por la persona.'),
          pend('Recorrido completo con un celular real.'),
        ],
      },
      {
        id: 'PF-AG-02', titulo: 'Como Mike, quiero que el panel me recuerde cómo se hace lo que hago una vez al mes',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-31', tags: ['panel', 'demo', 'ayuda', 'fase-68'],
        dod: [
          ok('31 recorridos, y dos propios para la demo (RF-227).'),
          ok('Se encuentran también con Ctrl K y preguntándole al asistente.'),
          ok('Una propuesta se arma, se envía y se lee siguiendo solo la ayuda (e2e/ayuda-panel.spec.ts).'),
          ok('La demo pone sus fechas al día sola, para que ninguna pantalla salga vacía.'),
        ],
      },
      {
        id: 'PF-AG-04', titulo: 'Como visitante o cliente con un enlace, quiero entender cada cifra y cada condición sin preguntar',
        tipo: 'historia', valor: 'medio', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-31', tags: ['público', 'clientes', 'ayuda', 'fase-68'],
        dod: [
          ok('Vitrinas en español e inglés, propuestas, acuerdos, cobros y etapa productiva (RF-048).'),
          ok('En los diagramas de la documentación, señalar un símbolo dice qué es.'),
          ok('Las fichas se abren con el teclado aunque el término esté fuera de la pantalla.'),
          pend('Probarlo en Safari.'),
        ],
      },
    ],
  },
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'pf-vencimientos',
    fase: 'Fase 69 · Que nada venza en silencio',
    nombre: 'Vencimientos: una sola vista de lo que puede fallar por una fecha',
    rango: '31 dic 2026',
    ghSince: '2026-12-31',
    ghUntil: '2026-12-31',
    resumen:
      'La página de dominios solo veía dominios, y con la fecha que alguien había escrito. Lo demás que vence estaba repartido en siete pantallas, y servicios, llaves y cuentas de cobro no avisaban nunca. Ahora hay una vista que lo junta, dice qué no está vigilando nadie y deja adelantar el tiempo para ver qué pasaría. El chequeo diario confirma las fechas con el registro y avisa a una hora en la que se puede hacer algo.',
    historias: [
      {
        id: 'PF-VZ-01', titulo: 'Como Mike, quiero ver en un solo sitio todo lo que está por vencer o ya falló, y por dónde empezar',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-31', tags: ['panel', 'vencimientos', 'motion', 'fase-69'],
        dod: [
          ok('Dominios, certificados, sitios, servicios, llaves, cobros, entregas y seguimientos, ordenados por gravedad (RF-410).'),
          ok('Horizonte con el tiempo adelantable, que ejecuta la misma función del chequeo diario.'),
          ok('Puntos ciegos: qué dominio, certificado, sitio o pago no vigila nadie, y cómo taparlo.'),
          ok('Fichas animadas con cursor, teclado y dedo; sin JavaScript la página se lee completa.'),
          ok('Recorrido en e2e/vencimientos.spec.ts, incluida la demo sin nada que escriba.'),
        ],
      },
      {
        id: 'PF-VZ-02', titulo: 'Como Mike, quiero que el celular me avise de todo lo que vence, con la fecha correcta y a una hora útil',
        tipo: 'historia', valor: 'alto', col: 'aceptacion', par: 'MR', agente: 'Claude',
        fecha: '2026-12-31', tags: ['alertas', 'ntfy', 'dominios', 'fase-69'],
        dod: [
          ok('Un mensaje al día, a las 8 a. m., y solo si algo empeoró (RF-305).'),
          ok('La fecha de los dominios se confirma sola con el registro y se corrige si cambió.'),
          ok('Los certificados avisan con menos de 14 días, cuando la renovación automática ya falló (RF-406).'),
          pend('Ver la primera corrida con los dominios reales y un aviso real en el celular.'),
        ],
      },
    ],
  },
]

export const COMMITS_POR_MES = [
  { mes: 'abr', commits: 80 },
  { mes: 'may', commits: 21 },
  { mes: 'jun', commits: 109 },
  { mes: 'jul', commits: 1631 },
  { mes: 'ago', commits: 567 },
  { mes: 'sep', commits: 663 },
  { mes: 'oct', commits: 214 },
]
