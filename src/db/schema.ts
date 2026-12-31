import { sqliteTable, text, integer, real, index, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const clients = sqliteTable('clients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email'),
  // Teléfono en E.164 ('+573104641228'). Es la llave con la que un cobro de
  // campo (/cobrar) se vincula solo a la ficha del cliente: se guarda siempre
  // normalizado para que la comparación sea exacta (ver lib/phone.ts).
  phone: text('phone'),
  company: text('company'),
  notes: text('notes'),
  // Portal de clientes (ver docs/plan-portal-clientes.md). El acceso se habilita
  // por cliente: tener ficha aquí no implica tener portal.
  portalEnabled: integer('portal_enabled', { mode: 'boolean' }).notNull().default(false),
  logoUrl: text('logo_url'),
  // JSON: NIT/documento, dirección y demás datos que van en la factura.
  billingInfo: text('billing_info'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  // Traducción opcional para /en/projects/<slug>. `techStack` no se traduce
  // (son nombres propios de tecnologías). NULL = todavía sin traducir; el
  // helper pickLocalized (src/i18n/localize.ts) cae al español, nunca en
  // blanco. Ver docs/plan-i18n-en.md §7.
  titleEn: text('title_en'),
  descriptionEn: text('description_en'),
  techStack: text('tech_stack'),
  repoUrl: text('repo_url'),
  previewUrl: text('preview_url'),
  screenshotUrl: text('screenshot_url'),
  visible: integer('visible', { mode: 'boolean' }).default(false),
  status: text('status', { enum: ['activo', 'pausado', 'completado', 'archivado'] }).default('activo'),
  startDate: integer('start_date', { mode: 'timestamp' }),
  endDate: integer('end_date', { mode: 'timestamp' }),
  internalNotes: text('internal_notes'),
  clientId: integer('client_id').references(() => clients.id),
  // Proyecto de Vercel que sirve este proyecto (`prj_...`). Es la llave con la
  // que se reconcilia el consumo medido contra la factura real: sin ella, el
  // dashboard de Vercel y esta base hablan de cosas distintas con el mismo
  // nombre. Nullable: no todo proyecto de la ficha vive en Vercel.
  vercelProjectId: text('vercel_project_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const messages = sqliteTable('messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject'),
  body: text('body').notNull(),
  read: integer('read', { mode: 'boolean' }).default(false),
  clientId: integer('client_id').references(() => clients.id),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const finances = sqliteTable('finances', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').references(() => projects.id),
  clientId: integer('client_id').references(() => clients.id),
  description: text('description'),
  amount: real('amount').notNull(),
  status: text('status', { enum: ['cobrado', 'pendiente', 'proyectado'] }).notNull(),
  dueDate: integer('due_date', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const projectEnvVars = sqliteTable('project_env_vars', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  key: text('key').notNull(),
  value: text('value').notNull(),
  environment: text('environment', { enum: ['production', 'staging', 'development', 'all'] }).default('all'),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const projectServices = sqliteTable('project_services', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // projectId nullable: permite costos a nivel cuenta (dominio/suscripción no atada a un proyecto)
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  clientId: integer('client_id').references(() => clients.id),
  name: text('name').notNull(),
  category: text('category', {
    // Solo es un tipo de TypeScript: la columna no tiene CHECK, así que una
    // categoría nueva no necesita migración.
    enum: ['hosting', 'database', 'auth', 'cdn', 'email', 'storage', 'dns', 'domain', 'monitoring', 'payment', 'repository', 'subscription', 'token', 'other'],
  }).notNull(),
  provider: text('provider'), // github, aws, azure, gcp, vercel, netlify, cloudflare, turso, ...
  url: text('url'),
  username: text('username'),
  // Costos
  cost: real('cost'),
  currency: text('currency').default('USD'),
  billingCycle: text('billing_cycle', {
    enum: ['monthly', 'quarterly', 'annual', 'one_time', 'usage', 'free'],
  }).default('monthly'),
  renewalDate: integer('renewal_date', { mode: 'timestamp' }), // próxima renovación / expiración de dominio
  autoRenew: integer('auto_renew', { mode: 'boolean' }).default(true),
  active: integer('active', { mode: 'boolean' }).default(true),
  // P&L
  payer: text('payer', { enum: ['me', 'client_reimbursable', 'client_direct'] }).default('me'),
  billedToClient: real('billed_to_client'), // lo que se le cobra al cliente por esta línea
  // Bóveda: JSON cifrado AES-256-GCM con { apiKey?, token?, password?, extra? }
  secrets: text('secrets'),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const projectContacts = sqliteTable('project_contacts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  email: text('email'),
  role: text('role', { enum: ['cliente', 'pm', 'dev', 'qa', 'diseño', 'otro'] }).default('otro'),
  phone: text('phone'),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const projectAdrs = sqliteTable('project_adrs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  status: text('status', { enum: ['propuesto', 'aceptado', 'deprecado', 'reemplazado'] }).default('aceptado'),
  context: text('context').notNull(),
  decision: text('decision').notNull(),
  rationale: text('rationale').notNull(),
  alternatives: text('alternatives'),
  consequences: text('consequences'),
  isPublic: integer('is_public', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const educationMilestones = sqliteTable('education_milestones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  institution: text('institution'),
  description: text('description'),
  // Traducción opcional para la versión en inglés de /certifications. `skills`
  // no se traduce (nombres propios de tecnologías). Mismo patrón que projects.
  titleEn: text('title_en'),
  institutionEn: text('institution_en'),
  descriptionEn: text('description_en'),
  skills: text('skills'), // JSON array: ["TypeScript", "Drizzle ORM"]
  status: text('status', { enum: ['en_curso', 'completado', 'pausado'] }).default('en_curso'),
  startDate: integer('start_date', { mode: 'timestamp' }),
  completedDate: integer('completed_date', { mode: 'timestamp' }),
  certificateUrl: text('certificate_url'),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  isPublic: integer('is_public', { mode: 'boolean' }).default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// Progreso personal en las rutas de aprendizaje del Evolution Path (ver
// src/lib/education-paths.ts para el contenido, que es estático). Solo se
// persiste qué labs se completaron; el resto del contenido (título,
// duración, tags) no cambia por request.
export const educationLabProgress = sqliteTable('education_lab_progress', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Formato "ruta-slug/lab-slug", ej. "linux-real/filesystem-real".
  labSlug: text('lab_slug').notNull().unique(),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// ── Tracker de especialización (/admin/aprendizaje) ─────────────────────────
// Distinto del Evolution Path: aquel es contenido estático con checkboxes,
// este mide la práctica real en el tiempo (racha, horas, temario, logros).
// Multi-track desde el día uno: el primero es .NET/C#, pero el modelo no sabe
// nada de .NET - añadir Rust o Azure es una fila, no una migración.
export const skillTracks = sqliteTable('skill_tracks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline'),
  // Por qué te metiste en esto. Se muestra arriba del tablero: el tracker es
  // motivacional, y el recordatorio del motivo hace más que cualquier cifra.
  motivation: text('motivation'),
  // Meta semanal en minutos (no horas: las sesiones se registran en minutos y
  // convertir en dos sitios distintos es donde aparecen los off-by-60).
  weeklyGoalMinutes: integer('weekly_goal_minutes').notNull().default(360),
  accent: text('accent').notNull().default('violet'),
  startedOn: text('started_on'), // 'YYYY-MM-DD'
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  // Privado por defecto: el tracker es una herramienta personal. Si se activa,
  // solo se publica el AGREGADO (horas y % de avance), nunca la bitácora.
  isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const skillSessions = sqliteTable('skill_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  trackId: integer('track_id')
    .notNull()
    .references(() => skillTracks.id, { onDelete: 'cascade' }),
  // Día calendario 'YYYY-MM-DD' en la zona del tracker, no un timestamp: una
  // racha es un hecho del calendario y guardarla como instante obligaría a
  // reinterpretar la zona en cada consulta. Ver src/lib/skills.ts.
  day: text('day').notNull(),
  minutes: integer('minutes').notNull(),
  topic: text('topic').notNull(),
  // Qué entendiste hoy. Es la bitácora, y lo único que sigue valiendo dentro
  // de un año cuando las cifras ya no digan nada.
  note: text('note'),
  milestoneId: integer('milestone_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const skillMilestones = sqliteTable('skill_milestones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  trackId: integer('track_id')
    .notNull()
    .references(() => skillTracks.id, { onDelete: 'cascade' }),
  area: text('area').notNull(), // agrupador del temario: "C# fundamentos", "EF Core"...
  title: text('title').notNull(),
  description: text('description'),
  position: integer('position').notNull().default(0),
  status: text('status', { enum: ['pendiente', 'en_curso', 'hecho'] })
    .notNull()
    .default('pendiente'),
  completedOn: text('completed_on'), // 'YYYY-MM-DD', mismo criterio que day
  // Prueba de que el hito está cerrado de verdad: repo, PR, endpoint desplegado.
  evidenceUrl: text('evidence_url'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const briefings = sqliteTable('briefings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').references(() => clients.id),
  projectId: integer('project_id').references(() => projects.id),
  title: text('title').notNull(),
  status: text('status', { enum: ['borrador', 'en_revision', 'aprobado', 'rechazado'] }).default('borrador'),
  objective: text('objective'),
  scope: text('scope'),
  estimatedBudget: real('estimated_budget'),
  agreedBudget: real('agreed_budget'),
  estimatedHours: integer('estimated_hours'),
  deadline: integer('deadline', { mode: 'timestamp' }),
  notes: text('notes'),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const briefingItems = sqliteTable('briefing_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  briefingId: integer('briefing_id').notNull().references(() => briefings.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['requerimiento', 'entregable', 'exclusion'] }).notNull(),
  content: text('content').notNull(),
  done: integer('done', { mode: 'boolean' }).default(false),
  sortOrder: integer('sort_order').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Seguimiento: llamadas, reuniones, notas y pendientes (con recordatorios)
export const interactions = sqliteTable('interactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type', {
    enum: ['call', 'meeting', 'email', 'whatsapp', 'note', 'task', 'other'],
  }).notNull().default('note'),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  briefingId: integer('briefing_id').references(() => briefings.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  body: text('body'), // detalle, notas, información técnica
  occurredAt: integer('occurred_at', { mode: 'timestamp' }),
  // Recordatorio / pendiente
  nextAction: text('next_action'),
  dueDate: integer('due_date', { mode: 'timestamp' }),
  done: integer('done', { mode: 'boolean' }).default(false),
  doneAt: integer('done_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const presentations = sqliteTable('presentations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  shareToken: text('share_token').notNull().unique(),
  currentSlide: integer('current_slide').default(0),
  isActive: integer('is_active', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

export const presentationSlides = sqliteTable('presentation_slides', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  presentationId: integer('presentation_id').notNull().references(() => presentations.id, { onDelete: 'cascade' }),
  order: integer('order').notNull(),
  url: text('url').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Observabilidad: qué URL vigilar por proyecto. El sondeo lo dispara un cron
// externo (cron-job.org) que pega a /api/cron/uptime-check con el CRON_SECRET.
export const monitors = sqliteTable('monitors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // projectId nullable: permite monitores sueltos (no atados a un proyecto).
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  url: text('url').notNull(),
  method: text('method').default('GET'),
  expectedStatus: integer('expected_status').default(200),
  // Si está definido, la respuesta debe CONTENER este texto o se considera caída
  // (detecta deploys rotos que devuelven 200 pero con la página equivocada).
  expectedText: text('expected_text'),
  // Por encima de este umbral (ms) la respuesta cuenta como "degradada" (amarillo).
  latencyThresholdMs: integer('latency_threshold_ms').default(2000),
  // Cadencia esperada en minutos (informativa; la frecuencia real la fija el cron externo).
  intervalMin: integer('interval_min').default(5),
  active: integer('active', { mode: 'boolean' }).default(true),
  paused: integer('paused', { mode: 'boolean' }).default(false),
  // Estado materializado del último chequeo (para pintar el badge sin recalcular).
  lastStatus: text('last_status', { enum: ['up', 'degraded', 'down', 'unknown'] }).default('unknown'),
  lastCheckedAt: integer('last_checked_at', { mode: 'timestamp' }),
  lastResponseMs: integer('last_response_ms'),
  // Expiración del certificado TLS (refrescada como máximo cada ~12h).
  sslExpiresAt: integer('ssl_expires_at', { mode: 'timestamp' }),
  sslCheckedAt: integer('ssl_checked_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// Historial de sondeos. Se purga (>90 días) para no inflar Turso.
export const monitorChecks = sqliteTable('monitor_checks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  monitorId: integer('monitor_id').notNull().references(() => monitors.id, { onDelete: 'cascade' }),
  at: integer('at', { mode: 'timestamp' }).notNull(),
  ok: integer('ok', { mode: 'boolean' }).notNull(),
  statusCode: integer('status_code'),
  responseMs: integer('response_ms'),
  error: text('error'),
}, (t) => ({
  // Compuesto (monitor_id, at): sin él, la serie del EKG de /status obliga a un
  // SCAN + sort de la tabla entera en cada poll de 30s. Con 62k filas eso agotó
  // el 93% de la cuota de lecturas de Turso con una sola query (jul 2026).
  // El orden importa: monitor_id primero para poder buscar por partición, `at`
  // después para leer las últimas N sin ordenar.
  monitorAtIdx: index('monitor_checks_monitor_at_idx').on(t.monitorId, t.at),
  // Aparte del compuesto: /api/engineering/live consulta por fecha SIN filtrar
  // por monitor ("último sondeo", "cuántos en 24h"), y ahí el compuesto no
  // sirve - `at` no es su columna líder. Verificado con EXPLAIN QUERY PLAN.
  atIdx: index('monitor_checks_at_idx').on(t.at),
}))

// Resumen diario de sondeos: una fila por monitor y día, escrita por el cron
// `/api/cron/monitor-rollup`. Es lo que lee /status en vez de agregar 90 días
// de `monitor_checks` en cada render (200k filas por visita, y la cuota de
// lecturas de Turso agotada en ago 2026 cuando una prueba de carga le pegó sin
// el cache del CDN por delante). Los índices de monitor_checks arreglaron la
// BÚSQUEDA en jul 2026; esto arregla el VOLUMEN, que era lo que quedaba.
//
// `latency_hist` es un histograma de latencias en JSON (ver lib/monitor-rollup.ts):
// total/ok/sum_ms se pueden sumar entre días, pero un percentil no, y el p95 de
// 30 días tiene que salir de algo aditivo.
export const monitorDaily = sqliteTable('monitor_daily', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  monitorId: integer('monitor_id').notNull().references(() => monitors.id, { onDelete: 'cascade' }),
  // 'YYYY-MM-DD' en UTC, la misma clave que `date(at,'unixepoch')`.
  day: text('day').notNull(),
  total: integer('total').notNull(),
  ok: integer('ok').notNull(),
  sumMs: integer('sum_ms').notNull(),
  latencyHist: text('latency_hist').notNull(),
  computedAt: integer('computed_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  // UNIQUE y no un índice normal: el cron recalcula los últimos días en cada
  // pasada y necesita un upsert, no acumular una fila por ejecución.
  monitorDayIdx: uniqueIndex('monitor_daily_monitor_day_idx').on(t.monitorId, t.day),
  // /status filtra por ventana de días sin fijar monitor.
  dayIdx: index('monitor_daily_day_idx').on(t.day),
}))

// Caídas agrupadas: del primer fallo al primer éxito posterior. Da el "informe de caídas".
export const monitorIncidents = sqliteTable('monitor_incidents', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  monitorId: integer('monitor_id').notNull().references(() => monitors.id, { onDelete: 'cascade' }),
  startedAt: integer('started_at', { mode: 'timestamp' }).notNull(),
  resolvedAt: integer('resolved_at', { mode: 'timestamp' }),
  cause: text('cause'),
  lastError: text('last_error'),
  durationSec: integer('duration_sec'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Runs del pipeline CI/CD (GitHub Actions reporta aquí vía POST /api/lab/ingest).
export const ciRuns = sqliteTable('ci_runs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sha: text('sha').notNull(),
  branch: text('branch'),
  // ID del run en GitHub Actions, para enlazar a los logs.
  runId: text('run_id'),
  url: text('url'),
  conclusion: text('conclusion', { enum: ['success', 'failure', 'rolled_back'] }).notNull(),
  testsPassed: integer('tests_passed'),
  testsFailed: integer('tests_failed'),
  coveragePct: real('coverage_pct'),
  durationMs: integer('duration_ms'),
  // Resultado del health check post-deploy (null si el run no llegó a esa etapa).
  healthOk: integer('health_ok', { mode: 'boolean' }),
  // % de mutantes detectados por los tests (job semanal/manual de Stryker,
  // null en las corridas normales de push). Cobertura dice "esta línea se
  // ejecutó"; esto dice "si la rompo, ¿algún test se entera?".
  mutationScore: real('mutation_score'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
}, (t) => ({
  // Mismo motivo que web_vitals: /api/engineering/live ordena por fecha desc.
  createdIdx: index('ci_runs_created_idx').on(t.createdAt),
}))

// Hallazgos de seguridad y accesibilidad reportados por CI (npm audit, CodeQL,
// axe…). Un hallazgo persiste entre corridas: se identifica por su `fingerprint`
// (source+ruleId+route) para poder decir "este ya lo vi y lo resolví" en vez de
// crear un duplicado cada vez que corre el scan. Reingerir uno abierto solo
// refresca lastSeenAt; uno ya resuelto/aceptado conserva su estado.
export const securityFindings = sqliteTable('security_findings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Clave de deduplicación estable: sha-256 de source|ruleId|route.
  fingerprint: text('fingerprint').notNull().unique(),
  source: text('source', {
    enum: ['npm-audit', 'codeql', 'semgrep', 'snyk', 'zap', 'axe', 'lighthouse'],
  }).notNull(),
  severity: text('severity', {
    enum: ['critical', 'high', 'medium', 'low', 'info'],
  }).notNull(),
  title: text('title').notNull(),
  description: text('description'),
  // Ruta/paquete/archivo afectado según la fuente (URL para axe, paquete para npm-audit).
  route: text('route'),
  ruleId: text('rule_id'),
  // Ciclo de vida del hallazgo. 'accepted' = riesgo asumido a conciencia (falso
  // positivo o inarreglable), distinto de 'resolved' = arreglado.
  status: text('status', { enum: ['open', 'resolved', 'accepted'] }).notNull().default('open'),
  // Nota al marcar resuelto/aceptado: el "cómo" o el "por qué" para el jurado.
  note: text('note'),
  resolvedAt: integer('resolved_at', { mode: 'timestamp' }),
  firstSeenAt: integer('first_seen_at', { mode: 'timestamp' }).notNull(),
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  statusIdx: index('security_findings_status_idx').on(t.status),
  sourceIdx: index('security_findings_source_idx').on(t.source),
}))

// ── Pasarela de pagos (donaciones/pagos dev) ────────────────────────────────

// Un pago = una intención de cobro. La clave de idempotencia es ÚNICA:
// requests repetidos (doble clic, retry de red) devuelven la misma fila
// en vez de crear un segundo cobro.
export const payments = sqliteTable('payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Referencia pública enviada a la pasarela (aparece en el checkout y los webhooks).
  reference: text('reference').notNull().unique(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  description: text('description'),
  amountCents: integer('amount_cents').notNull(),
  currency: text('currency').notNull().default('COP'),
  // Máquina de estados: created → pending → (approved | declined | error | voided).
  // Los estados terminales nunca retroceden (webhooks fuera de orden se ignoran).
  status: text('status', { enum: ['created', 'pending', 'approved', 'declined', 'error', 'voided'] })
    .notNull()
    .default('created'),
  provider: text('provider', { enum: ['wompi', 'mock'] }).notNull().default('mock'),
  gatewayTxId: text('gateway_tx_id'),
  payerEmail: text('payer_email'),
  // Quién paga y su nota, tal como los escribió en /pay. Nullables: los pagos
  // del portal y los cobros de campo ya identifican al pagador por otra vía.
  payerName: text('payer_name'),
  payerMessage: text('payer_message'),
  // Factura que este pago salda, si nació del portal de clientes. Null para los
  // pagos sueltos de /pay (la demo pública de la pasarela).
  invoiceId: integer('invoice_id'),
  // ── Cobros de campo (/cobrar → WhatsApp → /c/[code]) ──────────────────────
  // Un cobro NO es otra entidad: es un pago con estos campos. Todos nullables
  // para que los pagos de /pay y del portal sigan intactos.
  // Teléfono E.164 del pagador; es la llave del histórico en /mis-pagos.
  payerPhone: text('payer_phone'),
  // De dónde nació el pago. 'pay' = checkout público, 'cobro' = link de campo,
  // 'propuesta' = anticipo de una propuesta de Plano (/propuesta/<token>).
  source: text('source', { enum: ['pay', 'cobro', 'portal', 'propuesta'] }).notNull().default('pay'),
  // Código corto y no adivinable del link (/c/AB3K9F). Solo en cobros.
  shortCode: text('short_code').unique(),
  // Vencimiento del link: pasado, no se generan checkouts nuevos (un pago ya
  // iniciado sí puede aprobarse: el dinero entró antes). Null = sin vencimiento.
  expiresAt: integer('expires_at', { mode: 'timestamp' }),
  // Vínculo suave con el CRM: si el teléfono coincidía con una ficha al crear
  // el cobro. Nunca crea clientes; SET NULL si la ficha se borra.
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  // Concurrencia optimista: UPDATE … WHERE version = ?; si no afecta filas, reintentar.
  version: integer('version').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
}, (t) => ({
  // /mis-pagos barre el histórico por teléfono; /cobrar lista los pendientes.
  phoneIdx: index('payments_phone_idx').on(t.payerPhone),
  sourceIdx: index('payments_source_idx').on(t.source),
}))

// Bitácora de TODOS los eventos de webhook recibidos, incluidos duplicados y
// fuera de orden (marcados, no aplicados). Es la evidencia para la sustentación.
export const paymentEvents = sqliteTable('payment_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  paymentId: integer('payment_id').notNull().references(() => payments.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  type: text('type').notNull(),
  gatewayTxId: text('gateway_tx_id'),
  eventStatus: text('event_status'),
  payload: text('payload'),
  duplicate: integer('duplicate', { mode: 'boolean' }).notNull().default(false),
  outOfOrder: integer('out_of_order', { mode: 'boolean' }).notNull().default(false),
  // El monto/moneda del evento no coincide con el pago: NUNCA se aplica y se alerta.
  amountMismatch: integer('amount_mismatch', { mode: 'boolean' }).notNull().default(false),
  receivedAt: integer('received_at', { mode: 'timestamp' }),
})

// Flags de chaos engineering: inyectan fallos reales en rutas específicas.
// Cinturones de seguridad: TTL obligatorio (máx 15 min), rutas admin/auth
// excluidas por código, kill-switch (PÁNICO) y fail-open si la lectura falla.
export const chaosFlags = sqliteTable('chaos_flags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kind: text('kind', { enum: ['latency', 'error500', 'kill_service'] }).notNull(),
  // Ruta exacta ("/api/health") o prefijo con comodín final ("/projects/*").
  targetRoute: text('target_route').notNull(),
  // Parámetro del fallo: ms de latencia para 'latency'.
  param: integer('param'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Historial de experimentos del LAB (ataques de idempotencia, caos, etc.)
// con resultado esperado vs. real - para mostrar el historial al jurado.
export const labExperiments = sqliteTable('lab_experiments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kind: text('kind').notNull(),
  params: text('params'),
  ok: integer('ok', { mode: 'boolean' }),
  result: text('result'),
  ranAt: integer('ran_at', { mode: 'timestamp' }),
})

// Configuración clave-valor (tasas FX, moneda base, etc.)
export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// Core Web Vitals medidos en el navegador de visitantes reales (RUM).
// Alimenta el p75 público de /engineering. Sin PII: solo métrica, valor, la
// ruta (sin query) y el tipo de navegación.
export const webVitals = sqliteTable('web_vitals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  metric: text('metric', { enum: ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'] }).notNull(),
  value: real('value').notNull(),
  rating: text('rating', { enum: ['good', 'needs-improvement', 'poor'] }),
  path: text('path'),
  navigationType: text('navigation_type'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
}, (t) => ({
  // /api/engineering/live pide la última muestra y el conteo de 24h en cada
  // apertura de card; sin índice ambas cosas son un scan completo.
  createdIdx: index('web_vitals_created_idx').on(t.createdAt),
}))

// AEO: cuántas veces leen el sitio los agentes de IA y cuántas visitas llegan
// desde un asistente (ChatGPT, Perplexity...). Un contador por día y fuente,
// no una fila por visita: el panel lee 30 días en unas decenas de filas, y
// cada visita cuesta un upsert. Sin IP ni User-Agent: solo el id del agente
// o del asistente, que sale de una lista fija (src/lib/aeo/agentes.ts).
export const aeoDiario = sqliteTable('aeo_diario', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // 'YYYY-MM-DD' en UTC, la misma clave que monitor_daily.
  dia: text('dia').notNull(),
  tipo: text('tipo', { enum: ['bot', 'referido'] }).notNull(),
  // Id de AGENTES_IA (tipo 'bot') o de ASISTENTES (tipo 'referido').
  fuente: text('fuente').notNull(),
  hits: integer('hits').notNull().default(0),
  // Del total, cuántas fueron a llms.txt o llms-full.txt: la señal de que el
  // agente vino a leer el mapa y no llegó a una página por casualidad.
  hitsLlms: integer('hits_llms').notNull().default(0),
}, (t) => ({
  // UNIQUE: el upsert de cada visita suma sobre la fila del día.
  diaTipoFuenteIdx: uniqueIndex('aeo_diario_dia_tipo_fuente_idx').on(t.dia, t.tipo, t.fuente),
}))

// Sesiones de administrador por dispositivo. La estrategia de auth es JWT
// (stateless), así que este registro lo mantiene el middleware para poder
// listar los dispositivos con sesión abierta y cerrarlos remotamente.
// `id` es el `sid` firmado dentro del JWT cuando existe; si no, el valor de la
// cookie `device_id` (best-effort para sesiones previas al despliegue).
export const adminSessions = sqliteTable('admin_sessions', {
  id: text('id').primaryKey(),
  login: text('login'),
  userAgent: text('user_agent'),
  ip: text('ip'),
  firstSeen: integer('first_seen', { mode: 'timestamp' }),
  lastSeen: integer('last_seen', { mode: 'timestamp' }),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
})

// Credenciales WebAuthn (passkeys / llaves de seguridad FIDO2 como YubiKey).
// Segundo factor obligatorio para /admin una vez registrada la primera llave.
// La identidad del usuario es su `login` de GitHub (el mismo de la allowlist);
// no hay tabla de usuarios: una fila = una llave física registrada por ese login.
export const webauthnCredentials = sqliteTable('webauthn_credentials', {
  // credentialID en base64url (tal cual lo devuelve SimpleWebAuthn v13).
  id: text('id').primaryKey(),
  // A quién pertenece la llave: login de GitHub en minúsculas.
  login: text('login').notNull(),
  // Clave pública COSE en base64url (Uint8Array serializado).
  publicKey: text('public_key').notNull(),
  // Contador anti-clonación: debe crecer en cada uso o se rechaza (replay).
  counter: integer('counter').notNull().default(0),
  // Array JSON de transportes ("usb","nfc","internal","hybrid",…).
  transports: text('transports'),
  // 'singleDevice' (llave física, p. ej. YubiKey) o 'multiDevice' (passkey sincronizada).
  deviceType: text('device_type'),
  backedUp: integer('backed_up', { mode: 'boolean' }).notNull().default(false),
  // Etiqueta legible que pone el usuario ("YubiKey azul", "Mac Touch ID").
  nickname: text('nickname'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  lastUsedAt: integer('last_used_at', { mode: 'timestamp' }),
}, (t) => ({
  loginIdx: index('webauthn_credentials_login_idx').on(t.login),
}))

// Challenges de WebAuthn emitidos y todavía sin usar. La verificación borra la
// fila con DELETE ... RETURNING, así que cada challenge vale UNA vez y solo si
// lo emitió el servidor. Antes vivían solo en una cookie sin firmar y el
// servidor aceptaba el que llegara: con passkeys sincronizadas (contador
// siempre 0) una aserción capturada se podía repetir sin límite.
export const webauthnChallenges = sqliteTable('webauthn_challenges', {
  challenge: text('challenge').primaryKey(),
  kind: text('kind', { enum: ['reg', 'auth'] }).notNull(),
  // Login dueño de la ceremonia; '' en el login usernameless (aún no se sabe).
  login: text('login').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
})

// ── Observabilidad de seguridad (micro-SIEM propio) ─────────────────────────
// Sensor de superficie de ataque: el middleware y el 404 clasifican cada
// request hostil y lo registran aquí. Ver docs/plan-security-observability.md.
// Reglas: fail-open (registrar nunca bloquea el request), retención por capas
// y agregación en el cron de rollup. Sin PII cruda en la vitrina pública: la
// IP se enmascara/hashea al exponerla.

// Evento crudo por request sospechoso. Se purga (>90 días) en el cron.
export const securityEvents = sqliteTable('security_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  at: integer('at', { mode: 'timestamp' }).notNull(),
  // IP real (la pone Vercel en x-forwarded-for; solo uso interno/admin).
  ip: text('ip'),
  // sha-256 truncado de la IP: identificador estable para la vitrina pública
  // sin exponer la IP en claro.
  ipHash: text('ip_hash'),
  method: text('method'),
  path: text('path').notNull(),
  // query y user-agent truncados: acotan el tamaño de fila y evitan payloads.
  query: text('query'),
  userAgent: text('user_agent'),
  country: text('country'),
  asn: text('asn'),
  // Categoría OWASP-alineada; la determina el clasificador (classify.ts).
  category: text('category').notNull(),
  severity: text('severity', { enum: ['low', 'medium', 'high', 'critical'] }).notNull(),
  action: text('action', { enum: ['logged', 'rate_limited', 'blocked', 'honeypot'] })
    .notNull()
    .default('logged'),
  statusCode: integer('status_code'),
  // Qué regla del clasificador disparó (para calibrar reglas ruidosas).
  ruleId: text('rule_id'),
  // Ráfagas idénticas (mismo ip+regla en <1s) se colapsan en una fila con hits>1.
  hits: integer('hits').notNull().default(1),
}, (t) => ({
  // Rollup y purga por retención barren por tiempo; el panel filtra por IP;
  // la vitrina cuenta IPs únicas por hash.
  atIdx: index('security_events_at_idx').on(t.at),
  ipIdx: index('security_events_ip_idx').on(t.ip),
  ipHashIdx: index('security_events_ip_hash_idx').on(t.ipHash),
}))

// Agregado horario/diario para dashboards, tendencias y baseline de anomalías.
export const securityRollups = sqliteTable('security_rollups', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bucket: text('bucket', { enum: ['hour', 'day'] }).notNull(),
  at: integer('at', { mode: 'timestamp' }).notNull(),
  category: text('category').notNull(),
  count: integer('count').notNull().default(0),
  uniqueIps: integer('unique_ips').notNull().default(0),
  topPath: text('top_path'),
  topCountry: text('top_country'),
}, (t) => ({
  // El cron lee el último mes de rollups horarios varias veces por hora, y la
  // tabla no se purga: sin índice, cada lectura recorría la historia entera.
  bucketAtIdx: index('security_rollups_bucket_at_idx').on(t.bucket, t.at),
}))

// Lista de bloqueo con TTL OBLIGATORIO: ningún bloqueo es eterno por defecto.
// El middleware la lee con cache en memoria; el cron la mantiene (auto-block
// escalonado y purga de expirados).
export const blockedIps = sqliteTable('blocked_ips', {
  ip: text('ip').primaryKey(),
  reason: text('reason'),
  ruleId: text('rule_id'),
  hits: integer('hits').notNull().default(1),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  // Escalado por reincidencia: 1h → 24h → 7d. Nunca null (sin bloqueos eternos).
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  source: text('source', { enum: ['auto', 'manual'] }).notNull().default('auto'),
}, (t) => ({
  // El middleware y el cron filtran bloqueos vigentes por expiración.
  expiresIdx: index('blocked_ips_expires_idx').on(t.expiresAt),
}))

// Estado durable del rate limiter (sliding window por clave). Purga perezosa
// en el cron. Complementa la primera capa en memoria de ratelimit.ts.
export const rateLimitBuckets = sqliteTable('rate_limit_buckets', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  resetAt: integer('reset_at', { mode: 'timestamp' }).notNull(),
})

// Hallazgos del detector de anomalías (para timeline y alertas). Estadística
// simple y explicable (z-score sobre baseline de 30 días).
export const securityAnomalies = sqliteTable('security_anomalies', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  at: integer('at', { mode: 'timestamp' }).notNull(),
  kind: text('kind', {
    enum: ['spike', 'new_pattern', 'geo_anomaly', 'auth_probing', 'error_burst'],
  }).notNull(),
  zScore: real('z_score'),
  baseline: real('baseline'),
  observed: real('observed'),
  detail: text('detail'),
  notified: integer('notified', { mode: 'boolean' }).notNull().default(false),
  acknowledged: integer('acknowledged', { mode: 'boolean' }).notNull().default(false),
})

// Proyectos que reportan sus avisos de seguridad aquí (docs/plan-skill-micro-siem.md
// §5). Quien no está en esta tabla no puede reportar, y estar es decisión de cada
// proyecto. El secreto es aparte del de cómputo: uno puede revocarse sin el otro.
export const securitySites = sqliteTable('security_sites', {
  projectId: integer('project_id').primaryKey().references(() => projects.id, { onDelete: 'cascade' }),
  secret: text('secret').notNull(), // HMAC, cifrado con AES-256-GCM (lib/crypto.ts)
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
})

// Lo que reportan, nivel "solo aviso": tipo, gravedad y hora. Sin columna para IP,
// ruta ni texto libre a propósito: lo que no se puede guardar no se puede filtrar.
export const securityReports = sqliteTable('security_reports', {
  // `${projectId}:${id del aviso}`. El reintento de un aviso choca aquí, y un
  // proyecto no puede pisar el aviso de otro.
  id: text('id').primaryKey(),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  severity: text('severity', { enum: ['alta', 'critica'] }).notNull(),
  at: integer('at', { mode: 'timestamp' }).notNull(),
  receivedAt: integer('received_at', { mode: 'timestamp' }).notNull(),
  acknowledged: integer('acknowledged', { mode: 'boolean' }).notNull().default(false),
}, (t) => ({
  // El tope por hora cuenta por proyecto en cada aviso que llega.
  proyectoIdx: index('security_reports_project_idx').on(t.projectId, t.receivedAt),
}))

// ── LAB · Fingerprinting (demo educativa) ───────────────────────────────────
// Sala efímera: se crea con QR, expira sola (≤2h) y el cron la purga junto con
// sus dispositivos. Nada de esto sobrevive a la demo - es el punto ético.

export const fpRooms = sqliteTable('fp_rooms', {
  id: text('id').primaryKey(), // slug corto, va en la URL del QR
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  expiresIdx: index('fp_rooms_expires_idx').on(t.expiresAt),
}))

export const fpDevices = sqliteTable('fp_devices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  roomId: text('room_id').notNull().references(() => fpRooms.id, { onDelete: 'cascade' }),
  // sha-256 del fingerprint combinado: identifica al dispositivo sin cookies.
  deviceHash: text('device_hash').notNull(),
  label: integer('label').notNull(), // "Dispositivo #N" dentro de la sala
  ownFp: text('own_fp'), // JSON: señales del recolector propio (desglose educativo)
  libFpHash: text('lib_fp_hash'), // hash de FingerprintJS, para contrastar precisión
  entropyBits: real('entropy_bits'),
  behaviorSig: text('behavior_sig'), // JSON: cadencia de tecleo, movimiento, orientación
  // Veces que este mismo hash volvió a hacer join en la sala (el "wow": incógnito/borrar cookies no lo evade).
  revisits: integer('revisits').notNull().default(0),
  firstSeen: integer('first_seen', { mode: 'timestamp' }).notNull(),
  lastSeen: integer('last_seen', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  roomIdx: index('fp_devices_room_idx').on(t.roomId),
  hashIdx: index('fp_devices_hash_idx').on(t.deviceHash),
}))

// ── Descargas de CV ──────────────────────────────────────────────────────────
// Registro de control (sin TTL, a diferencia de fp_devices) de quién descarga
// el CV desde /contact: mismo recolector de señales del lab de fingerprinting,
// pero aquí sí persiste IP/UA - es el propósito del feature, no un efecto demo.
export const cvDownloads = sqliteTable('cv_downloads', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deviceHash: text('device_hash').notNull(),
  signals: text('signals'), // JSON: mismo desglose que ownFp en fp_devices
  libFpHash: text('lib_fp_hash'),
  entropyBits: real('entropy_bits'),
  ip: text('ip'),
  userAgent: text('user_agent'),
  referer: text('referer'),
  downloadToken: text('download_token').notNull(),
  downloadedAt: integer('downloaded_at', { mode: 'timestamp' }),
  revisits: integer('revisits').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  hashIdx: index('cv_downloads_hash_idx').on(t.deviceHash),
  tokenIdx: index('cv_downloads_token_idx').on(t.downloadToken),
  createdIdx: index('cv_downloads_created_idx').on(t.createdAt),
}))

// ── Portal de clientes ──────────────────────────────────────────────────────
// Área autenticada donde cada cliente ve el estado de sus proyectos, sus
// facturas, sus documentos y conversa conmigo. Ver docs/plan-portal-clientes.md.
//
// Regla que atraviesa TODAS estas tablas: el aislamiento entre clientes es por
// `clientId`, y ese id SIEMPRE sale de la sesión (ver lib/portal/session.ts),
// nunca de un parámetro de URL. Una query del portal sin filtro por clientId es
// un bug de seguridad, no un descuido de estilo.

// Usuarios del portal. Separada de `clients` (la empresa) porque una empresa
// puede tener varias personas con acceso y distinto alcance.
export const clientUsers = sqliteTable('client_users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  // Identidad de login. UNIQUE global: un email = una persona = un cliente.
  email: text('email').notNull().unique(),
  name: text('name'),
  // scrypt$N$r$p$salt$hash - el formato lleva sus parámetros para poder
  // endurecerlos luego sin invalidar los hashes viejos. Null mientras la
  // invitación está pendiente (el usuario aún no eligió contraseña).
  passwordHash: text('password_hash'),
  // owner: todo + gestiona usuarios de su empresa.
  // member: proyectos, mensajes y documentos; ve facturas pero no paga.
  // billing: facturas y pagos; sin mensajes ni documentos técnicos.
  role: text('role', { enum: ['owner', 'member', 'billing'] }).notNull().default('member'),
  status: text('status', { enum: ['invited', 'active', 'disabled'] }).notNull().default('invited'),
  // Bloqueo por fuerza bruta: se limpia con un login correcto.
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: integer('locked_until', { mode: 'timestamp' }),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  clientIdx: index('client_users_client_idx').on(t.clientId),
}))

// Invitaciones y restablecimientos de contraseña: mismo mecanismo (token de un
// solo uso enviado por email), distinto propósito. Solo se guarda el hash del
// token: si me roban la base, no sirven para entrar.
export const clientInvitations = sqliteTable('client_invitations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  // Null para invitaciones a un email que aún no tiene fila en client_users.
  clientUserId: integer('client_user_id').references(() => clientUsers.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  role: text('role', { enum: ['owner', 'member', 'billing'] }).notNull().default('member'),
  kind: text('kind', { enum: ['invite', 'reset'] }).notNull().default('invite'),
  tokenHash: text('token_hash').notNull().unique(),
  // Quién invitó: login de admin ('mikerb95') o `user:<id>` si fue un owner.
  invitedBy: text('invited_by'),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  acceptedAt: integer('accepted_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  emailIdx: index('client_invitations_email_idx').on(t.email),
}))

// Sesiones del portal. A diferencia del admin (JWT stateless + registro
// paralelo), aquí la sesión ES la fila: token opaco cuyo hash vive en esta
// tabla. Revocar una sesión tiene efecto inmediato y sin cookies que borrar.
export const portalSessions = sqliteTable('portal_sessions', {
  // sha-256 del token de la cookie. El token en claro solo existe en el navegador.
  id: text('id').primaryKey(),
  clientUserId: integer('client_user_id').notNull().references(() => clientUsers.id, { onDelete: 'cascade' }),
  ip: text('ip'),
  userAgent: text('user_agent'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  lastSeen: integer('last_seen', { mode: 'timestamp' }).notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  // "Ver como cliente" desde /admin/clients. Es un hecho de la sesión, no una
  // cookie aparte: así la restricción de solo-lectura no depende de que un
  // segundo cookie sobreviva exactamente lo mismo que el primero. Si es null,
  // la sesión es del cliente de verdad, entrando por su cuenta.
  impersonatedBy: text('impersonated_by'),
}, (t) => ({
  userIdx: index('portal_sessions_user_idx').on(t.clientUserId),
  expiresIdx: index('portal_sessions_expires_idx').on(t.expiresAt),
}))

// Auditoría de lo que hace el cliente dentro del portal. Es su propio registro
// (lo ve el owner) y mi evidencia ante una disputa: quién descargó qué contrato
// y cuándo, quién aprobó un entregable, quién inició un pago.
export const portalAuditLog = sqliteTable('portal_audit_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  clientUserId: integer('client_user_id').references(() => clientUsers.id, { onDelete: 'set null' }),
  action: text('action').notNull(), // 'login', 'document.download', 'invoice.pay', …
  entity: text('entity'),
  entityId: integer('entity_id'),
  detail: text('detail'),
  ip: text('ip'),
  at: integer('at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  clientIdx: index('portal_audit_client_idx').on(t.clientId),
  atIdx: index('portal_audit_at_idx').on(t.at),
}))

// Hitos del proyecto: la línea de tiempo que el cliente ve en su dashboard.
// `visibleToClient` permite planear hitos internos antes de comprometerlos.
export const projectMilestones = sqliteTable('project_milestones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status', { enum: ['pendiente', 'en_curso', 'completado'] }).notNull().default('pendiente'),
  dueAt: integer('due_at', { mode: 'timestamp' }),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
  visibleToClient: integer('visible_to_client', { mode: 'boolean' }).notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  projectIdx: index('project_milestones_project_idx').on(t.projectId),
}))

// Factura formal. `finances` sigue siendo mi libro contable interno (incluye
// proyecciones y costos); esto es el documento que el cliente ve y paga.
//
// La misma tabla sirve DOS documentos distintos, discriminados por `doc_type`:
//  · 'factura'      → la del portal, serie INV-, con IVA, la ve el cliente.
//  · 'cuenta_cobro' → documento de persona natural NO responsable de IVA, serie
//                     CC-, sin IVA, con retenciones y leyendas legales.
// No son dos tablas porque comparten líneas, totales en centavos, numeración
// UNIQUE, máquina de estados e inmutabilidad; duplicarlas sería duplicar el
// sitio donde arreglar un bug de redondeo. Mismo precedente que
// `payments.source`. La forma de cada tipo la valida lib/cuentas-cobro.ts en el
// borde, no la base. Ver docs/plan-cuentas-de-cobro.md.
export const invoices = sqliteTable('invoices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  // Correlativo legible y estable: INV-2026-001. UNIQUE porque numerar dos
  // veces igual es un problema contable, no un detalle cosmético.
  number: text('number').notNull().unique(),
  // El default preserva las filas que existían antes de la migración 0030.
  docType: text('doc_type', { enum: ['factura', 'cuenta_cobro'] }).notNull().default('factura'),
  status: text('status', { enum: ['draft', 'sent', 'paid', 'overdue', 'void'] }).notNull().default('draft'),
  currency: text('currency').notNull().default('COP'),
  // Todo en centavos enteros: nunca float para dinero.
  subtotalCents: integer('subtotal_cents').notNull().default(0),
  taxCents: integer('tax_cents').notNull().default(0),
  totalCents: integer('total_cents').notNull().default(0),
  notes: text('notes'),
  issuedAt: integer('issued_at', { mode: 'timestamp' }),
  dueAt: integer('due_at', { mode: 'timestamp' }),
  paidAt: integer('paid_at', { mode: 'timestamp' }),
  // Pago que la saldó (el webhook de la pasarela cierra el círculo).
  paymentId: integer('payment_id').references(() => payments.id, { onDelete: 'set null' }),

  // ── Solo cuentas de cobro (todas nullables: una factura no las usa) ───────
  // Datos del emisor y del deudor CONGELADOS al emitir. No se leen de
  // app_settings ni de clients al reimprimir: cambiar de banco en marzo no
  // puede reescribir un documento entregado en enero.
  issuerSnapshot: text('issuer_snapshot'),
  payerSnapshot: text('payer_snapshot'),
  // Concepto detallado del servicio. Una descripción genérica hace que el área
  // de pagos devuelva el documento, así que es obligatorio en este tipo.
  concept: text('concept'),
  periodStart: integer('period_start', { mode: 'timestamp' }),
  periodEnd: integer('period_end', { mode: 'timestamp' }),
  // Contrato u orden de compra: casi siempre exigido por empresas.
  contractRef: text('contract_ref'),
  // Ciudad de expedición (va en el encabezado del documento).
  city: text('city'),
  // Snapshot del cálculo: [{ concepto, tarifa, baseUvtCents, valueCents, ... }].
  // Se guarda el resultado, no la fórmula: las tarifas de retención cambian de
  // un año a otro y reimprimir no puede recalcular con las de hoy.
  retentions: text('retentions'),
  retentionsCents: integer('retentions_cents').notNull().default(0),
  // Neto = total - retenciones. Redundante a propósito: es lo que se agrega y
  // se ordena en el panel, y no quiero recalcularlo en cada SELECT.
  netCents: integer('net_cents').notNull().default(0),
  // Planilla PILA declarada (muchos pagadores la exigen como anexo).
  ssPlanilla: text('ss_planilla'),
  ssPeriodo: text('ss_periodo'),
  signatureUrl: text('signature_url'),

  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
}, (t) => ({
  clientIdx: index('invoices_client_idx').on(t.clientId),
  statusIdx: index('invoices_status_idx').on(t.status),
  // El panel y el portal filtran SIEMPRE por tipo: sin este índice, cada
  // listado escanea las dos series juntas (y en Turso se factura por filas
  // escaneadas, no por filas devueltas).
  docTypeIdx: index('invoices_doc_type_idx').on(t.docType),
}))

export const invoiceItems = sqliteTable('invoice_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  invoiceId: integer('invoice_id').notNull().references(() => invoices.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  quantity: real('quantity').notNull().default(1),
  unitCents: integer('unit_cents').notNull().default(0),
  totalCents: integer('total_cents').notNull().default(0),
  sortOrder: integer('sort_order').notNull().default(0),
}, (t) => ({
  invoiceIdx: index('invoice_items_invoice_idx').on(t.invoiceId),
}))

// Hilos de conversación. Opcionalmente atados a un proyecto: un cliente con
// tres proyectos no quiere una bandeja única donde todo se mezcla.
export const portalThreads = sqliteTable('portal_threads', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  subject: text('subject').notNull(),
  status: text('status', { enum: ['open', 'closed'] }).notNull().default('open'),
  lastMessageAt: integer('last_message_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  clientIdx: index('portal_threads_client_idx').on(t.clientId),
}))

export const portalMessages = sqliteTable('portal_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  threadId: integer('thread_id').notNull().references(() => portalThreads.id, { onDelete: 'cascade' }),
  authorType: text('author_type', { enum: ['admin', 'client'] }).notNull(),
  // Null cuando escribo yo (admin): mi identidad no vive en client_users.
  authorUserId: integer('author_user_id').references(() => clientUsers.id, { onDelete: 'set null' }),
  authorName: text('author_name'),
  body: text('body').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  threadIdx: index('portal_messages_thread_idx').on(t.threadId),
}))

// Lecturas por usuario: con varios usuarios por empresa, "leído" no puede ser
// una columna del mensaje - cada persona tiene su propio estado.
export const portalMessageReads = sqliteTable('portal_message_reads', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  threadId: integer('thread_id').notNull().references(() => portalThreads.id, { onDelete: 'cascade' }),
  clientUserId: integer('client_user_id').notNull().references(() => clientUsers.id, { onDelete: 'cascade' }),
  lastReadAt: integer('last_read_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  threadUserIdx: index('portal_message_reads_thread_user_idx').on(t.threadId, t.clientUserId),
}))

// Documentos y entregables. El binario vive en Vercel Blob (privado); aquí solo
// los metadatos y la llave. La descarga pasa siempre por un endpoint que valida
// la sesión y el tenant antes de firmar una URL de vida corta.
export const portalDocuments = sqliteTable('portal_documents', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  category: text('category', { enum: ['contrato', 'entregable', 'factura', 'acta', 'otro'] }).notNull().default('otro'),
  blobUrl: text('blob_url').notNull(),
  blobPathname: text('blob_pathname').notNull(),
  mimeType: text('mime_type'),
  sizeBytes: integer('size_bytes'),
  // Versionado simple: subir una versión nueva encadena a la anterior por
  // `supersedesId` y la vieja queda con `supersededAt` (historial, no borrado).
  version: integer('version').notNull().default(1),
  supersedesId: integer('supersedes_id'),
  supersededAt: integer('superseded_at', { mode: 'timestamp' }),
  uploadedBy: text('uploaded_by', { enum: ['admin', 'client'] }).notNull().default('admin'),
  uploadedByUserId: integer('uploaded_by_user_id').references(() => clientUsers.id, { onDelete: 'set null' }),
  visibleToClient: integer('visible_to_client', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  clientIdx: index('portal_documents_client_idx').on(t.clientId),
}))

// Centro de notificaciones in-app. Una fila por usuario destinatario (no por
// evento): así "leído" y las preferencias son por persona.
export const portalNotifications = sqliteTable('portal_notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientUserId: integer('client_user_id').notNull().references(() => clientUsers.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['invoice', 'message', 'milestone', 'incident', 'document', 'system'] }).notNull(),
  title: text('title').notNull(),
  body: text('body'),
  href: text('href'),
  readAt: integer('read_at', { mode: 'timestamp' }),
  // Cuándo salió el email de esta notificación (null = solo in-app).
  emailedAt: integer('emailed_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  userIdx: index('portal_notifications_user_idx').on(t.clientUserId),
}))

// Preferencias de email por usuario y tipo. Ausencia de fila = valor por
// defecto (activo). Las facturas no son opt-out: son obligación contractual.
export const portalNotificationPrefs = sqliteTable('portal_notification_prefs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientUserId: integer('client_user_id').notNull().references(() => clientUsers.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  emailEnabled: integer('email_enabled', { mode: 'boolean' }).notNull().default(true),
}, (t) => ({
  userTypeIdx: index('portal_notification_prefs_user_type_idx').on(t.clientUserId, t.type),
}))

// Feed de actividad del portal: la línea de tiempo de "qué ha pasado en mi
// proyecto" que el cliente ve sin preguntar. No sustituye a las notificaciones
// (que son por persona y tienen estado de leído): esto es el registro compartido
// del cliente, y una entrada puede existir sin que se le notifique a nadie.
//
// `clientId` está denormalizado a propósito aunque se pueda derivar de
// `projectId`: el feed se lee SIEMPRE filtrando por él, y la consulta más
// caliente del portal no debe depender de un JOIN. Además hay entradas sin
// proyecto (facturas, avisos de cuenta), donde no habría de dónde derivarlo.
export const portalActivity = sqliteTable('portal_activity', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  clientId: integer('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type', {
    enum: ['milestone', 'invoice', 'document', 'message', 'incident', 'deploy', 'system'],
  }).notNull(),
  title: text('title').notNull(),
  detail: text('detail'),
  href: text('href'),
  // Interruptor de seguridad: permite emitir primero y decidir después. Si algo
  // se registra y no debía verse, se apaga desde /admin sin borrar el registro.
  visibleToClient: integer('visible_to_client', { mode: 'boolean' }).notNull().default(true),
  at: integer('at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  // El feed se pagina por cliente y fecha: este índice es la consulta literal.
  clientAtIdx: index('portal_activity_client_at_idx').on(t.clientId, t.at),
  projectAtIdx: index('portal_activity_project_at_idx').on(t.projectId, t.at),
}))

// ── Presentaciones (decks HTML autónomos) ───────────────────────────────────
//
// Convive con las tablas `presentations`/`presentation_slides` de arriba, que
// son del sistema anterior (imágenes PNG por proyecto) y quedan congeladas: sus
// rutas se retiraron, pero borrarlas sería una migración destructiva sobre
// datos de clientes reales. Ver docs/plan-presentaciones.md.
//
// Aquí SOLO vive lo persistente: la biblioteca de decks. El estado vivo de una
// sesión de proyección (PIN, slide actual, secreto del presentador) es efímero
// y vive en Redis con TTL - nunca toca Turso.
export const decks = sqliteTable('decks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  description: text('description'),
  // Ruta del archivo en Vercel Blob. El HTML NO se sirve desde su URL de blob:
  // el control por DOM del deck exige mismo origen, así que se sirve por
  // /decks/<id>.html. Ver src/pages/decks/[id].html.ts.
  blobPath: text('blob_path').notNull(),
  blobUrl: text('blob_url').notNull(),
  fileSize: integer('file_size').notNull().default(0),
  // Total de <section> dentro de <deck-stage>, extraído al subir. El control
  // remoto no carga el iframe, así que necesita esta cifra de la base.
  slideCount: integer('slide_count').notNull().default(0),
  lastSessionAt: integer('last_session_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// Notas y rótulos por slide, extraídos del HTML al subirlo. Se reescriben
// enteros cada vez que se reemplaza el archivo (borrar + insertar), porque el
// deck es la fuente de verdad y editar a mano aquí se desincronizaría.
export const deckSlides = sqliteTable('deck_slides', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  deckId: integer('deck_id').notNull().references(() => decks.id, { onDelete: 'cascade' }),
  idx: integer('idx').notNull(),
  label: text('label'),
  speakerNotes: text('speaker_notes'),
}, (t) => ({
  deckIdxIdx: index('deck_slides_deck_idx').on(t.deckId, t.idx),
}))

// Feedback del público. Anónimo por diseño: no hay identificador de sesión ni
// de dispositivo, solo el deck que vieron. `contact` es opcional y lo escribe
// quien quiera respuesta - es el único campo que puede contener PII.
export const presentationFeedback = sqliteTable('presentation_feedback', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Nullable: alguien puede llegar a /feedback sin venir de una presentación.
  // `set null` y no `cascade`: borrar un deck no debe borrar lo que la gente
  // opinó de él.
  deckId: integer('deck_id').references(() => decks.id, { onDelete: 'set null' }),
  // Título congelado en el momento del envío: si el deck se borra o se
  // renombra, el comentario sigue teniendo contexto.
  deckTitle: text('deck_title'),
  rating: integer('rating'),
  comment: text('comment'),
  contact: text('contact'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  createdAtIdx: index('presentation_feedback_created_idx').on(t.createdAt),
}))

// ── Capacitación en IA ───────────────────────────────────────────────────────
//
// Dos piezas distintas que conviene no confundir:
//
//  · `training_programs` es el CATÁLOGO comercial (qué se puede contratar). Lo
//    consume la landing pública /capacitacion-ia.
//  · `training_resources` es el BANCO de material que se queda con la gente
//    después de la sesión. Es general y reutilizable a propósito: los
//    ejercicios interactivos que se construyen a la medida del negocio de cada
//    cliente viven fuera de este repo y aquí solo entran como enlace.
//
// Las presentaciones NO se duplican aquí: un recurso de tipo `deck` apunta a
// la tabla `decks`, que sigue siendo la única fuente de verdad del material
// proyectable.
export const trainingPrograms = sqliteTable('training_programs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary'),
  // A quién va dirigido: es el eje que más cambia el contenido de una
  // capacitación en IA (no es lo mismo un comité directivo que un equipo de
  // desarrollo), así que es campo propio y no una etiqueta suelta.
  audience: text('audience'),
  format: text('format', { enum: ['charla', 'taller', 'programa'] }).notNull().default('taller'),
  durationHours: real('duration_hours'),
  level: text('level', { enum: ['intro', 'intermedio', 'avanzado'] }).notNull().default('intro'),
  // JSON arrays de strings. Se guardan serializados porque son listas de texto
  // sin identidad propia: nunca se consultan por elemento ni se referencian.
  outcomes: text('outcomes'),
  modules: text('modules'),
  priceNote: text('price_note'),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

export const trainingResources = sqliteTable('training_resources', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary'),
  kind: text('kind', {
    enum: ['guia', 'prompt', 'plantilla', 'checklist', 'video', 'enlace', 'deck'],
  }).notNull().default('guia'),
  // Markdown propio del recurso. Se renderiza con el subconjunto de
  // src/lib/capacitacion/markdown.ts, que escapa el HTML antes de formatear:
  // este texto lo escribe el admin, pero se sirve en una página pública y no
  // hay razón para permitir marcado arbitrario.
  body: text('body'),
  externalUrl: text('external_url'),
  fileUrl: text('file_url'),
  deckId: integer('deck_id').references(() => decks.id, { onDelete: 'set null' }),
  programId: integer('program_id').references(() => trainingPrograms.id, { onDelete: 'set null' }),
  level: text('level', { enum: ['intro', 'intermedio', 'avanzado'] }).notNull().default('intro'),
  topics: text('topics'), // JSON array de strings
  // `con_codigo` no protege secretos: separa lo que se publica al mundo (SEO,
  // captación) de lo que se entrega a quien asistió. El código de grupo es la
  // única barrera y por eso su canje tiene rate limit propio.
  visibility: text('visibility', { enum: ['publico', 'con_codigo', 'borrador'] })
    .notNull()
    .default('borrador'),
  views: integer('views').notNull().default(0),
  sortOrder: integer('sort_order').notNull().default(0),
  publishedAt: integer('published_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
}, (t) => ({
  visibilityIdx: index('training_resources_visibility_idx').on(t.visibility, t.sortOrder),
}))

// Códigos de grupo que se dictan en voz alta al cerrar una sesión. No son
// credenciales de una persona: identifican a un grupo capacitado y caducan.
// Canjearlo entrega una cookie firmada; el código en sí no vuelve a viajar.
export const trainingAccessCodes = sqliteTable('training_access_codes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),
  label: text('label').notNull(),
  note: text('note'),
  expiresAt: integer('expires_at', { mode: 'timestamp' }),
  maxUses: integer('max_uses'),
  uses: integer('uses').notNull().default(0),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  lastUsedAt: integer('last_used_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Suscripción personal (solo admin) a recordatorios por email de la
// calculadora de etapa productiva SENA (/ep). Un cron diario recalcula
// los hitos con `computeHitos` (src/lib/sena-ep.ts) y avisa por
// `sendEmail` los que caen dentro de la ventana de aviso, sin duplicar envíos
// gracias a `notifiedKeys`.
export const senaEpRecordatorios = sqliteTable('sena_ep_recordatorios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tipo: text('tipo', { enum: ['tecnico', 'tecnologo'] }).notNull(),
  inicio: text('inicio').notNull(), // YYYY-MM-DD
  diasAntes: integer('dias_antes').notNull().default(3),
  // Claves `titulo|YYYY-MM-DD` de los hitos ya notificados, como JSON array.
  notifiedKeys: text('notified_keys').notNull().default('[]'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Bitácora de la agenda del instructor de etapa productiva (Microsoft Bookings).
// Una fila por EPISODIO: cada vez que una cita aparece libre se abre una, y se
// cierra cuando deja de estarlo. Una misma cita puede tener varias si alguien
// la reserva y luego cancela. Es la evidencia pública de /ep: cuántas citas se
// ofrecieron y cuánto duraron libres. Nunca guarda quién reservó (Bookings
// tampoco lo expone). Lógica en src/lib/ep-agenda.ts.
export const epAgendaEpisodios = sqliteTable('ep_agenda_episodios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Inicio de la cita (la reunión), no del episodio.
  cita: integer('cita', { mode: 'timestamp' }).notNull(),
  abiertaEn: integer('abierta_en', { mode: 'timestamp' }).notNull(),
  // apertura: apareció al entrar en la ventana de reserva; liberada: apareció
  // después (cancelación o desbloqueo); previa: ya estaba libre al arrancar el monitor.
  como: text('como', { enum: ['apertura', 'liberada', 'previa'] }).notNull(),
  cerradaEn: integer('cerrada_en', { mode: 'timestamp' }),
  // ocupada: alguien la tomó (o el instructor la bloqueó); vencio: llegó al
  // mínimo de anticipación sin que nadie la tomara.
  cierre: text('cierre', { enum: ['ocupada', 'vencio'] }),
}, (t) => ({
  // La página pública lee por rango de fecha de cita: con el índice escanea
  // solo la ventana pedida y no la tabla entera (RNF-25).
  citaIdx: index('ep_agenda_episodios_cita_idx').on(t.cita),
}))

// Bitácora de los crons. Hasta ahora las tareas programadas no dejaban rastro
// propio: se podía ver su EFECTO (un backup nuevo, un sondeo escrito) pero no
// la ejecución, así que un cron que dejaba de dispararse solo se notaba cuando
// alguien echaba de menos el efecto. Eso ya pasó: los sondeos de monitores se
// cortaron del 10 de agosto al 1 de septiembre de 2026 y el hueco se descubrió
// tarde, mirando el historial.
//
// Una fila por ejecución autorizada. Los 401 de escaneo no se registran: la
// tabla describe el calendario real, no el ruido de internet.
export const cronRuns = sqliteTable('cron_runs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Nombre del cron, que es el último segmento de la ruta (`backup`, `uptime-check`).
  job: text('job').notNull(),
  ok: integer('ok', { mode: 'boolean' }).notNull(),
  durationMs: integer('duration_ms'),
  // Resumen corto del resultado, o el mensaje de error si reventó. Nunca lleva
  // secretos ni cuerpos de respuesta completos: esta tabla la lee una página pública.
  detail: text('detail'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
}, (t) => ({
  // La página pública pide las últimas N filas por fecha desc y reduce en
  // memoria a "última de cada job": con este índice son N filas escaneadas y
  // no la tabla entera (Turso factura filas escaneadas, no devueltas).
  createdIdx: index('cron_runs_created_idx').on(t.createdAt),
}))

// ---------------------------------------------------------------------------
// Cómputo por proyecto: medición del consumo de Vercel para poder cobrárselo a
// cada empresa. Plan y advertencias en `docs/plan-computo-clientes.md`.
//
// La fuente de los datos es telemetría propia (un instrumentador desplegado en
// cada proyecto de cliente que reporta a /api/computo/ingest), y no la API de
// Vercel: `/v1/usage` y `vercel metrics` exigen plan Pro y, en el caso de las
// métricas, el add-on Observability Plus. La forma de estas tablas es la misma
// que tendrían alimentadas por esa API, para que el día que se pase a Pro solo
// cambie quién las llena.
// ---------------------------------------------------------------------------

// Consumo agregado por proyecto y hora. Una hora y no un minuto porque la
// factura es mensual y una fila por minuto multiplicaría por 60 una tabla que
// se escanea entera al cerrar el mes (Turso factura filas escaneadas).
//
// El instrumentador envía lotes acumulados en memoria del proceso Fluid, así
// que un mismo lote puede llegar dos veces (reintento) o tarde (proceso que se
// apaga): la escritura es un UPSERT que SUMA sobre `(project_id, hour)` y cada
// lote trae un `batch_id` para descartar duplicados.
export const computeUsageHourly = sqliteTable('compute_usage_hourly', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  // Inicio de la hora en UTC. Se guarda como timestamp y no como texto para
  // poder acotar rangos con comparaciones numéricas al cerrar el periodo.
  hour: integer('hour', { mode: 'timestamp' }).notNull(),
  // Unidades pequeñas y enteras a propósito: sumar miles de flotantes ya
  // convertidos a horas o gigabytes arrastra error. La conversión a la unidad
  // de facturación la hace una sola vez `lib/computo/calculo.ts`.
  cpuMs: real('cpu_ms').notNull().default(0),
  gbMs: real('gb_ms').notNull().default(0),
  invocations: integer('invocations').notNull().default(0),
  transferBytes: real('transfer_bytes').notNull().default(0),
  originTransferBytes: real('origin_transfer_bytes').notNull().default(0),
  edgeRequests: integer('edge_requests').notNull().default(0),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
}, (t) => ({
  // UNIQUE y no solo índice: es lo que hace que el UPSERT acumulativo sea
  // seguro con dos procesos Fluid reportando la misma hora a la vez.
  proyectoHora: uniqueIndex('compute_usage_project_hour_idx').on(t.projectId, t.hour),
  horaIdx: index('compute_usage_hour_idx').on(t.hour),
}))

// Lotes ya aplicados, para que un reintento del instrumentador no cuente dos
// veces el mismo consumo. Sin esto, una red inestable le cobraría de más a un
// cliente, que es el peor error posible en este sistema.
export const computeBatches = sqliteTable('compute_batches', {
  // UUID que genera el instrumentador. PK de texto: el UNIQUE ES la defensa.
  id: text('id').primaryKey(),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  receivedAt: integer('received_at', { mode: 'timestamp' }),
}, (t) => ({
  // La limpieza de lotes viejos borra por fecha; sin índice sería un scan.
  recibidoIdx: index('compute_batches_received_idx').on(t.receivedAt),
}))

// Tarifas de Vercel con fecha de vigencia. Ver el porqué de versionarlas en
// `src/lib/computo/tarifas.ts`: un periodo cerrado tiene que poder recalcularse
// con la tarifa que regía entonces, no con la de hoy.
export const computeRates = sqliteTable('compute_rates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // ISO YYYY-MM-DD. Texto y no timestamp porque se compara con `<=` contra la
  // fecha del periodo, que también es una fecha de calendario sin hora.
  vigenteDesde: text('vigente_desde').notNull().unique(),
  cpuActivaHora: real('cpu_activa_hora').notNull(),
  memoriaGbHora: real('memoria_gb_hora').notNull(),
  invocacionesMillon: real('invocaciones_millon').notNull(),
  transferenciaGb: real('transferencia_gb').notNull(),
  transferenciaOrigenGb: real('transferencia_origen_gb').notNull(),
  edgeRequestsMillon: real('edge_requests_millon').notNull(),
  // De dónde salió el número y cuándo se verificó contra la página de precios.
  // Sin esto, dentro de seis meses nadie sabe si la tarifa sigue siendo válida.
  fuente: text('fuente'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
})

// Condiciones de cobro por proyecto. Nullable en `project_id` no tiene sentido
// aquí: si un cliente tiene varios proyectos, cada uno lleva las suyas, porque
// el consumo se mide por proyecto y el margen puede diferir entre ellos.
export const computeTerms = sqliteTable('compute_terms', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }).unique(),
  margenPct: real('margen_pct').notNull().default(30),
  minimoUsd: real('minimo_usd'),
  // Cuota incluida, en las mismas unidades pequeñas que compute_usage_hourly.
  // Absorbe el ruido de bots y del propio monitoreo sin discutirlo cada mes.
  incluidoCpuMs: real('incluido_cpu_ms').notNull().default(0),
  incluidoGbMs: real('incluido_gb_ms').notNull().default(0),
  incluidoInvocaciones: integer('incluido_invocaciones').notNull().default(0),
  incluidoTransferBytes: real('incluido_transfer_bytes').notNull().default(0),
  // Secreto HMAC del instrumentador de ESTE proyecto, cifrado con AES-256-GCM
  // (lib/crypto.ts), igual que la bóveda de project_services. Por proyecto y no
  // global: filtrar el secreto de un cliente no debe permitir inyectar consumo
  // en la factura de otro.
  ingestSecret: text('ingest_secret'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// Cierre mensual por proyecto. Congela el número que se le cobró al cliente:
// las tarifas, el factor y los términos pueden cambiar después, y la factura
// emitida no puede moverse por eso.
export const computePeriods = sqliteTable('compute_periods', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  // Mes del periodo, ISO YYYY-MM.
  periodo: text('periodo').notNull(),
  // Consumo congelado del periodo, ya agregado desde compute_usage_hourly.
  cpuMs: real('cpu_ms').notNull().default(0),
  gbMs: real('gb_ms').notNull().default(0),
  invocations: integer('invocations').notNull().default(0),
  transferBytes: real('transfer_bytes').notNull().default(0),
  originTransferBytes: real('origin_transfer_bytes').notNull().default(0),
  edgeRequests: integer('edge_requests').notNull().default(0),
  // Resultado del cálculo, congelado junto con sus entradas.
  costoMedidoUsd: real('costo_medido_usd').notNull().default(0),
  factorReconciliacion: real('factor_reconciliacion').notNull().default(1),
  costoUsd: real('costo_usd').notNull().default(0),
  margenPct: real('margen_pct').notNull().default(0),
  totalUsd: real('total_usd').notNull().default(0),
  // Lo que Vercel facturó de verdad ese mes por este proyecto, cargado a mano
  // desde el dashboard. Es lo que convierte la telemetría propia en algo
  // defendible: de aquí sale el factor que corrige los periodos siguientes.
  facturaRealUsd: real('factura_real_usd'),
  estado: text('estado', { enum: ['abierto', 'cerrado', 'facturado'] }).notNull().default('abierto'),
  // Cuenta de cobro donde acabó esta línea, si ya se facturó.
  invoiceId: integer('invoice_id').references(() => invoices.id),
  cerradoAt: integer('cerrado_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
}, (t) => ({
  proyectoPeriodo: uniqueIndex('compute_periods_project_periodo_idx').on(t.projectId, t.periodo),
}))

// Corridas de carga de k6 (LAB Fase 5). Una fila por corrida de `lab/k6/*.js`,
// ingerida por token de máquina desde el workflow o desde una corrida local.
//
// Guarda el resumen ya normalizado por el script y no el JSON crudo de k6: ese
// crudo pesa cientos de KB por corrida, cambia de forma entre versiones de k6 y
// mezcla las métricas de rampa con las de meseta, que es justo lo que el script
// separó. `rawJson` conserva el resumen completo para poder repintar el detalle
// sin volver a correr la prueba.
export const loadTestRuns = sqliteTable('load_test_runs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tool: text('tool').notNull().default('k6'),
  scenario: text('scenario', { enum: ['carga', 'estres'] }).notNull(),
  // URL contra la que se corrió. Nunca producción: lo impide el guardarraíl de
  // lab/k6/lib/perfil.js y, por si alguien se lo salta, la propia ingesta.
  target: text('target').notNull(),
  vusMax: integer('vus_max'),
  durationS: integer('duration_s'),
  requests: integer('requests'),
  rps: real('rps'),
  p50: real('p50'),
  p95: real('p95'),
  p99: real('p99'),
  avgMs: real('avg_ms'),
  maxMs: real('max_ms'),
  errorRatePct: real('error_rate_pct'),
  checksPassed: integer('checks_passed'),
  checksFailed: integer('checks_failed'),
  thresholdsOk: integer('thresholds_ok', { mode: 'boolean' }),
  // Las dos cifras que un percentil agregado no responde: cuánto sostiene el
  // sistema y con cuánta carga se rompe. Null en `breakingPointRps` = nunca se
  // rompió dentro de la escalera medida.
  sustainedRps: real('sustained_rps'),
  breakingPointRps: real('breaking_point_rps'),
  // Segundos hasta el primer tramo sano tras cesar la carga. Null = no se
  // recuperó dentro de la ventana medida, que no es lo mismo que 0.
  recoveredAfterS: integer('recovered_after_s'),
  // Escalones de la corrida (JSON), ya normalizados a la misma forma para los
  // dos escenarios: la gráfica del panel no tiene que saber cuál corrió.
  stepsJson: text('steps_json'),
  // Hallazgos H-01..H-05 escritos a mano tras revisar la corrida. Son la parte
  // que ningún número da solo, y la que se sustenta ante el jurado.
  findingsJson: text('findings_json'),
  rawJson: text('raw_json'),
  // Cuándo corrió la prueba (del summary), distinto de cuándo se ingirió.
  ranAt: integer('ran_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }),
}, (t) => ({
  // El panel lista por fecha de corrida descendente.
  ranAtIdx: index('load_test_runs_ran_at_idx').on(t.ranAt),
  // Identidad de una corrida: su escenario y el instante en que corrió (el
  // summary trae la fecha con milisegundos). Reingerir el mismo archivo no crea
  // una corrida nueva, y eso importa porque el paso de reporte del workflow
  // corre con `always()`: si el job falla antes de k6, vuelve a mandar los
  // resúmenes que el repo versiona. Sin este índice, cada fallo duplicaba el
  // historial del panel.
  corridaUnica: uniqueIndex('load_test_runs_scenario_ran_at_idx').on(t.scenario, t.ranAt),
}))

// Costos de vida: la plantilla de gastos fijos del hogar (arriendo, servicios,
// suscripciones personales). Va aparte de project_services a propósito: aquella
// tabla es inventario de infraestructura con bóveda, cliente y P&L, y mezclar
// ahí el arriendo ensuciaría el margen de cada proyecto.
export const livingCosts = sqliteTable('living_costs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  category: text('category', {
    enum: ['vivienda', 'servicios', 'alimentacion', 'transporte', 'salud', 'seguros', 'educacion', 'suscripciones', 'deudas', 'ocio', 'otros'],
  }).notNull(),
  // Monto esperado. En los fijos que varían (luz, agua) es una estimación: el
  // valor real de cada mes vive en living_expenses.
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('COP'),
  // Bimestral existe porque en Colombia el agua y el gas se facturan así.
  cycle: text('cycle', { enum: ['monthly', 'bimonthly', 'quarterly', 'annual'] }).notNull().default('monthly'),
  // Mes (1-12) en que cae el cobro de los ciclos no mensuales. Entero y no
  // fecha: un "vence en marzo" no es un instante y así no hay zona horaria que
  // lo corra al mes anterior.
  anchorMonth: integer('anchor_month'),
  dueDay: integer('due_day'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
})

// Lo que se gastó de verdad en un mes. Si `livingCostId` apunta a un fijo, la
// fila es el pago real de ese fijo en el periodo; si es null, es un gasto
// variable (mercado, transporte, un imprevisto).
export const livingExpenses = sqliteTable('living_expenses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Mes ISO YYYY-MM al que se imputa el gasto, que no siempre es el de la fecha
  // de pago (el arriendo de octubre se paga el 30 de septiembre).
  periodo: text('periodo').notNull(),
  livingCostId: integer('living_cost_id').references(() => livingCosts.id, { onDelete: 'set null' }),
  category: text('category', {
    enum: ['vivienda', 'servicios', 'alimentacion', 'transporte', 'salud', 'seguros', 'educacion', 'suscripciones', 'deudas', 'ocio', 'otros'],
  }).notNull(),
  description: text('description').notNull(),
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('COP'),
  // Fecha de calendario 'YYYY-MM-DD', texto por la misma razón que anchorMonth.
  spentOn: text('spent_on'),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }),
}, (t) => ({
  // Toda lectura es "los gastos de este mes"; sin índice sería un scan (RNF-25).
  periodoIdx: index('living_expenses_periodo_idx').on(t.periodo),
}))

// ── Analista del micro-SIEM ─────────────────────────────────────────────────
// Una fila por análisis del agente (docs/plan-analista-siem.md). Existe porque
// un análisis puede quedar PAUSADO horas esperando que el administrador apruebe
// un bloqueo, y la función que lo empezó ya no está viva cuando llega la
// decisión: todo lo necesario para retomarlo vive aquí.
export const analistaEjecuciones = sqliteTable('analista_ejecuciones', {
  id: text('id').primaryKey(),
  creada: integer('creada', { mode: 'timestamp' }).notNull(),
  actualizada: integer('actualizada', { mode: 'timestamp' }).notNull(),
  estado: text('estado', { enum: ['corriendo', 'esperando_aprobacion', 'terminada', 'fallida'] }).notNull(),
  pregunta: text('pregunta').notNull(),
  // Historial para la API de Claude, en JSON y solo por anexión (el thinking
  // de Opus 5.5 se invalida si se edita un turno anterior).
  mensajes: text('mensajes').notNull(),
  // Alias → IP real. Solo servidor: nunca se envía al navegador ni al modelo.
  seudonimos: text('seudonimos').notNull().default('{}'),
  // Bloqueo pendiente de aprobación (JSON) o null.
  propuesta: text('propuesta'),
  respuesta: text('respuesta'),
  error: text('error'),
  iteraciones: integer('iteraciones').notNull().default(0),
  tokensEntrada: integer('tokens_entrada').notNull().default(0),
  tokensSalida: integer('tokens_salida').notNull().default(0),
  tokensCacheLectura: integer('tokens_cache_lectura').notNull().default(0),
  tokensCacheEscritura: integer('tokens_cache_escritura').notNull().default(0),
  costoUsd: real('costo_usd').notNull().default(0),
  // Quién lo lanzó: el panel, el cron de la mañana o la terminal (Agent SDK).
  // El historial lo muestra para distinguir lo que corrió sin nadie delante.
  origen: text('origen', { enum: ['panel', 'automatico', 'terminal'] }).notNull().default('panel'),
}, (t) => ({
  // El tope diario suma el gasto de las últimas 24 h y el historial lista por
  // fecha: las dos lecturas barren por `actualizada`/`creada`.
  actualizadaIdx: index('analista_ejecuciones_actualizada_idx').on(t.actualizada),
  creadaIdx: index('analista_ejecuciones_creada_idx').on(t.creada),
}))

// ── Asesor público en vivo ──────────────────────────────────────────────────
// Conversaciones del asesor de la burbuja en las que Mike puede entrar a
// escribir (pedido de Mike, 2 oct 2026). Solo se guardan desde que la persona
// muestra interés de verdad (le dio un precio, preparó el WhatsApp o le ofreció
// el formulario de contacto), y el chat se lo dice en ese momento. Se borran a
// las 48 h: es un canal para atender en caliente, no un archivo de clientes
// (para eso está el buzón de mensajes).
export const asesorConversaciones = sqliteTable('asesor_conversaciones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // SHA-256 del token que guarda el navegador del visitante. El token es la
  // llave para leer lo que escribe Mike; el id numérico es el que viaja en la
  // notificación de ntfy, que no debe abrir nada sin la sesión del panel.
  tokenHash: text('token_hash').notNull(),
  creada: integer('creada', { mode: 'timestamp' }).notNull(),
  actualizada: integer('actualizada', { mode: 'timestamp' }).notNull(),
  locale: text('locale').notNull(),
  pagina: text('pagina'),
  // 'ia' mientras responde el asesor; 'mike' desde que Mike escribe y el
  // asesor se calla.
  estado: text('estado', { enum: ['ia', 'mike'] }).notNull().default('ia'),
  motivo: text('motivo', { enum: ['precio', 'whatsapp', 'contacto'] }).notNull(),
  // Último sondeo del visitante: el panel lo usa para decir si sigue ahí.
  vistoVisitante: integer('visto_visitante', { mode: 'timestamp' }),
  // El asesor le pidió su WhatsApp con la pregunta fija (vivo.ts, PIDE_NUMERO).
  // Sin esa pregunta, un número escrito en el chat se tapa y no se guarda aparte.
  pidioNumero: integer('pidio_numero', { mode: 'boolean' }).notNull().default(false),
  // El número que dejó, en E.164.
  telefono: text('telefono'),
}, (t) => ({
  tokenIdx: uniqueIndex('asesor_conversaciones_token_idx').on(t.tokenHash),
  // La purga de 48 h y el listado del panel barren por fecha.
  creadaIdx: index('asesor_conversaciones_creada_idx').on(t.creada),
}))

export const asesorMensajes = sqliteTable('asesor_mensajes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  conversacionId: integer('conversacion_id').notNull().references(() => asesorConversaciones.id),
  autor: text('autor', { enum: ['visitante', 'asesor', 'mike'] }).notNull(),
  texto: text('texto').notNull(),
  creado: integer('creado', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  // Los dos sondeos piden "lo nuevo de esta conversación": (conversación, id > n).
  conversacionIdx: index('asesor_mensajes_conversacion_idx').on(t.conversacionId, t.id),
}))

// ── Plano: propuestas a la medida ───────────────────────────────────────────
// Ver docs/plan-plano.md. Una propuesta guarda su configuración editable; cada
// versión que se guarda o se envía queda congelada aparte, con su huella.
export const propuestas = sqliteTable('propuestas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Llave del enlace del cliente (/propuesta/<token>): 128 bits aleatorios en
  // base64url. Es lo único que protege la propuesta, como el código de /c/.
  token: text('token').notNull().unique(),
  // Ficha del CRM, si ya existe. La conversión la llena si no.
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  titulo: text('titulo').notNull(),
  estado: text('estado', { enum: ['borrador', 'enviada', 'aceptada', 'convertida', 'descartada'] }).notNull().default('borrador'),
  // ConfigPropuesta en JSON (lib/plano/tipos.ts): lo que edita el constructor.
  config: text('config').notNull(),
  // Último número de versión congelada (0 = ninguna todavía).
  versionActual: integer('version_actual').notNull().default(0),
  // Precio ofrecido en la última versión, en unidades enteras de la moneda.
  // Redundante a propósito: el listado lo muestra y no debe abrir un snapshot
  // de varios KB por fila (en Turso se pagan las filas leídas).
  precio: integer('precio'),
  moneda: text('moneda').notNull().default('COP'),
  // Conversación pegada para "del chat al plano". Privada: nunca sale al
  // enlace del cliente ni al PDF.
  conversacion: text('conversacion'),
  // Última revisión de "el cliente difícil", en JSON.
  revision: text('revision'),
  // Gasto acumulado en la API de Claude por esta propuesta.
  iaUsd: real('ia_usd').notNull().default(0),
  // Enlace abierto por el cliente: primera vez y cuántas.
  vistaPrimera: integer('vista_primera', { mode: 'timestamp' }),
  vistas: integer('vistas').notNull().default(0),
  // ── Aceptación ──────────────────────────────────────────────────────────
  aceptadaVersion: integer('aceptada_version'),
  aceptadaPor: text('aceptada_por'),
  aceptadaDocumento: text('aceptada_documento'),
  aceptadaEl: integer('aceptada_el', { mode: 'timestamp' }),
  // SHA-256 de (huella de la versión + nombre + documento + instante). Es la
  // constancia: cualquiera puede recalcularla con los datos guardados.
  aceptacionHuella: text('aceptacion_huella'),
  // Pago del anticipo (lib/payments.ts, idempotente).
  anticipoPaymentId: integer('anticipo_payment_id').references(() => payments.id, { onDelete: 'set null' }),
  // Proyecto creado al convertir.
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  enviadaEl: integer('enviada_el', { mode: 'timestamp' }),
  creadaEl: integer('creada_el', { mode: 'timestamp' }).notNull(),
  actualizadaEl: integer('actualizada_el', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  estadoIdx: index('propuestas_estado_idx').on(t.estado),
}))

export const propuestaVersiones = sqliteTable('propuesta_versiones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  propuestaId: integer('propuesta_id').notNull().references(() => propuestas.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(),
  // Snapshot completo (lib/plano/tipos.ts): el resultado, no la fórmula.
  // Cambiar el tarifario no reescribe una propuesta ya enviada.
  snapshot: text('snapshot').notNull(),
  // SHA-256 del snapshot canónico.
  huella: text('huella').notNull(),
  // Configuración de la que salió el snapshot. Hace falta para recalcular
  // cuando el cliente mueve una perilla: el enlace parte de LA VERSIÓN ENVIADA,
  // no del borrador que Mike pueda estar editando después.
  config: text('config'),
  // Quién originó la versión: Mike en el panel o el cliente al elegir y aceptar.
  origen: text('origen', { enum: ['panel', 'cliente'] }).notNull().default('panel'),
  creadaEl: integer('creada_el', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  // Numerar dos veces igual sería tener dos "versión 3" distintas de un mismo
  // acuerdo. El UNIQUE lo impide aunque dos guardados lleguen a la vez.
  versionIdx: uniqueIndex('propuesta_versiones_version_idx').on(t.propuestaId, t.version),
}))

// Horas reales por componente de una propuesta convertida (fase "aprende").
export const propuestaHoras = sqliteTable('propuesta_horas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  propuestaId: integer('propuesta_id').notNull().references(() => propuestas.id, { onDelete: 'cascade' }),
  componenteId: text('componente_id').notNull(),
  // Techo estimado (sin colchón) copiado de la versión aceptada al anotar.
  estimadas: real('estimadas').notNull(),
  reales: real('reales').notNull(),
  actualizadaEl: integer('actualizada_el', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  componenteIdx: uniqueIndex('propuesta_horas_componente_idx').on(t.propuestaId, t.componenteId),
}))

// ── Cotiza: consultoría con alcance controlado ──────────────────────────────
// Ver docs/plan-cotiza.md. Un encargo guarda su configuración editable mientras
// es borrador; al congelarse guarda el RESULTADO completo (con las tarifas y
// los cupos del día) y su huella. Desde ahí el precio no se toca: todo lo que
// llegue después vive en las tablas de bitácora y en los adicionales.
export const cotizaEncargos = sqliteTable('cotiza_encargos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  titulo: text('titulo').notNull(),
  clienteNombre: text('cliente_nombre').notNull().default(''),
  clienteEmpresa: text('cliente_empresa'),
  // Correo o teléfono, texto libre: es para que Mike sepa a quién escribir.
  clienteContacto: text('cliente_contacto'),
  moneda: text('moneda').notNull().default('COP'),
  estado: text('estado', { enum: ['borrador', 'enviado', 'aceptado', 'cerrado', 'descartado'] }).notNull().default('borrador'),
  // ConfigEncargo en JSON (lib/cotiza/encargo.ts): lo que edita Mike.
  config: text('config').notNull(),
  // CotizacionConsultoria congelada (lib/cotiza/motor.ts) y su SHA-256
  // canónico. Null mientras es borrador.
  snapshot: text('snapshot'),
  huella: text('huella'),
  // Precio congelado, redundante a propósito: el listado no abre el snapshot.
  precio: integer('precio'),
  enviadoEl: integer('enviado_el', { mode: 'timestamp' }),
  aceptadoEl: integer('aceptado_el', { mode: 'timestamp' }),
  cerradoEl: integer('cerrado_el', { mode: 'timestamp' }),
  creadoEl: integer('creado_el', { mode: 'timestamp' }).notNull(),
  actualizadoEl: integer('actualizado_el', { mode: 'timestamp' }).notNull(),
  // ── Enlace del cliente (/acuerdo/<token>, Fase 4, migración 0046) ─────────
  // Se busca por el SHA-256 del token, nunca por el token: un volcado de la
  // base no abre ningún enlace. El token va además cifrado (AES-GCM, la misma
  // clave de la bóveda) para que Mike pueda volver a copiarlo desde el panel.
  tokenHash: text('token_hash'),
  tokenCifrado: text('token_cifrado'),
  vistaPrimera: integer('vista_primera', { mode: 'timestamp' }),
  vistas: integer('vistas').notNull().default(0),
  // Constancia de aceptación por el cliente: quién, con qué documento y la
  // huella de (propuesta congelada + nombre + documento + instante).
  aceptadoPor: text('aceptado_por'),
  aceptadoDocumento: text('aceptado_documento'),
  aceptacionHuella: text('aceptacion_huella'),
}, (t) => ({
  estadoIdx: index('cotiza_encargos_estado_idx').on(t.estado),
  tokenIdx: uniqueIndex('cotiza_encargos_token_idx').on(t.tokenHash),
}))

// Cada pedido del cliente después de aceptar, con su clasificación. Es la
// respuesta escrita al "eso lo hablamos".
export const cotizaSolicitudes = sqliteTable('cotiza_solicitudes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  encargoId: integer('encargo_id').notNull().references(() => cotizaEncargos.id, { onDelete: 'cascade' }),
  // Cuándo lo pidió el cliente (no cuándo se anotó): decide si fue fuera de horario.
  pedidoEl: integer('pedido_el', { mode: 'timestamp' }).notNull(),
  canal: text('canal', { enum: ['whatsapp', 'correo', 'llamada', 'reunion', 'otro'] }).notNull(),
  texto: text('texto').notNull(),
  clasificacion: text('clasificacion', { enum: ['dentro', 'cupo', 'adicional'] }).notNull(),
  fueraDeHorario: integer('fuera_de_horario', { mode: 'boolean' }).notNull().default(false),
  creadoEl: integer('creado_el', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  encargoIdx: index('cotiza_solicitudes_encargo_idx').on(t.encargoId),
}))

export const cotizaReuniones = sqliteTable('cotiza_reuniones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  encargoId: integer('encargo_id').notNull().references(() => cotizaEncargos.id, { onDelete: 'cascade' }),
  // Día de la reunión en Colombia ('YYYY-MM-DD').
  fecha: text('fecha').notNull(),
  minutos: integer('minutos').notNull(),
  resumen: text('resumen').notNull().default(''),
  // Hasta cuándo puede el cliente corregir el resumen; después vale lo escrito.
  plazoCorreccion: text('plazo_correccion').notNull(),
  creadoEl: integer('creado_el', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  encargoIdx: index('cotiza_reuniones_encargo_idx').on(t.encargoId),
}))

// Una fila por ronda de cambios pedida, en el entregable (posición en la
// propuesta congelada) al que corresponde.
export const cotizaRondas = sqliteTable('cotiza_rondas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  encargoId: integer('encargo_id').notNull().references(() => cotizaEncargos.id, { onDelete: 'cascade' }),
  entregable: integer('entregable').notNull(),
  nota: text('nota').notNull().default(''),
  creadoEl: integer('creado_el', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  encargoIdx: index('cotiza_rondas_encargo_idx').on(t.encargoId),
}))

// Lo que no cabe en el precio pactado. El monto se calcula con las tarifas
// CONGELADAS del encargo y se guarda: aprobar en marzo lo propuesto en enero
// cobra lo que se propuso.
export const cotizaAdicionales = sqliteTable('cotiza_adicionales', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  encargoId: integer('encargo_id').notNull().references(() => cotizaEncargos.id, { onDelete: 'cascade' }),
  origen: text('origen', { enum: ['reunion_extra', 'reunion_larga', 'ronda_extra', 'solicitud', 'manual'] }).notNull(),
  // Qué fila lo originó (reunión, ronda o solicitud), si alguna.
  referenciaId: integer('referencia_id'),
  descripcion: text('descripcion').notNull(),
  horas: real('horas').notNull(),
  nivel: text('nivel').notNull(),
  urgente: integer('urgente', { mode: 'boolean' }).notNull().default(false),
  tarifa: integer('tarifa').notNull(),
  recargo: integer('recargo').notNull().default(0),
  monto: integer('monto').notNull(),
  estado: text('estado', { enum: ['propuesto', 'aprobado', 'rechazado'] }).notNull().default('propuesto'),
  decididoEl: integer('decidido_el', { mode: 'timestamp' }),
  creadoEl: integer('creado_el', { mode: 'timestamp' }).notNull(),
  // Quién decidió: Mike en el panel o el cliente desde su enlace (Fase 4).
  decididoPor: text('decidido_por', { enum: ['mike', 'cliente'] }),
  decididoNombre: text('decidido_nombre'),
  // SHA-256 de (encargo + adicional + monto + decisión + nombre + instante).
  constancia: text('constancia'),
}, (t) => ({
  encargoIdx: index('cotiza_adicionales_encargo_idx').on(t.encargoId),
}))

// ── Asistente del panel (RF-210, fase 7) ────────────────────────────────────
// Conversaciones de la caja "Pregunta o busca algo" del dashboard. Tabla
// propia y no la del analista: el tope de gasto del analista se calcula
// sumando su tabla, y el historial de /admin/analista la lista entera.
// Mismo bucle (lib/analista/bucle.ts): una escritura propuesta deja la fila en
// `esperando_aprobacion` hasta que Mike decide, aunque sea horas después.
export const asistenteConversaciones = sqliteTable('asistente_conversaciones', {
  id: text('id').primaryKey(),
  creada: integer('creada', { mode: 'timestamp' }).notNull(),
  actualizada: integer('actualizada', { mode: 'timestamp' }).notNull(),
  estado: text('estado', { enum: ['corriendo', 'esperando_aprobacion', 'terminada', 'fallida'] }).notNull(),
  // Primera pregunta: es el título de la conversación en "Recientes".
  pregunta: text('pregunta').notNull(),
  // Historial para la API de Claude, en JSON y solo por anexión.
  mensajes: text('mensajes').notNull(),
  // Escritura pendiente de aprobación (JSON) o null.
  propuesta: text('propuesta'),
  respuesta: text('respuesta'),
  error: text('error'),
  // Preguntas de Mike en la conversación (la primera y los seguimientos).
  turnos: integer('turnos').notNull().default(1),
  iteraciones: integer('iteraciones').notNull().default(0),
  tokensEntrada: integer('tokens_entrada').notNull().default(0),
  tokensSalida: integer('tokens_salida').notNull().default(0),
  tokensCacheLectura: integer('tokens_cache_lectura').notNull().default(0),
  tokensCacheEscritura: integer('tokens_cache_escritura').notNull().default(0),
  costoUsd: real('costo_usd').notNull().default(0),
}, (t) => ({
  // "Recientes" lista por fecha y la purga barre por `creada`.
  creadaIdx: index('asistente_conversaciones_creada_idx').on(t.creada),
  actualizadaIdx: index('asistente_conversaciones_actualizada_idx').on(t.actualizada),
}))

// ── Marketing: correos promocionales (docs/plan-marketing.md) ───────────────
// Lista propia, no la de Resend: el consentimiento es un dato legal (Ley 1581
// pide poder demostrar cuándo y cómo aceptó cada persona) y tiene que vivir
// junto al resto de los datos personales, no en un proveedor.
//
// Nadie entra a esta tabla sin pedirlo: ni los clientes, ni los contactos de
// proyecto, ni quien escribió por /contact sin marcar la casilla.
export const marketingSuscriptores = sqliteTable('marketing_suscriptores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // Siempre en minúsculas y sin espacios (normalizarEmail): es la llave.
  email: text('email').notNull().unique(),
  nombre: text('nombre'),
  // Por dónde llegó. El portal entra activo directo (el correo ya está
  // verificado por la invitación); los formularios públicos pasan por doble
  // confirmación, o cualquiera podría suscribir un correo ajeno.
  origen: text('origen', { enum: ['formulario', 'contacto', 'portal'] }).notNull(),
  estado: text('estado', { enum: ['pendiente', 'activo', 'baja'] }).notNull(),
  // Texto exacto que aceptó: si el aviso cambia, el de cada persona sigue
  // siendo el que vio.
  textoConsentimiento: text('texto_consentimiento').notNull(),
  // Hash del token de confirmación (doble opt-in); null una vez usado.
  tokenConfirmacionHash: text('token_confirmacion_hash'),
  // Último correo de confirmación enviado. Frena a quien escribe un correo
  // ajeno en el formulario una y otra vez para llenarle el buzón.
  confirmacionEnviada: integer('confirmacion_enviada', { mode: 'timestamp' }),
  clientUserId: integer('client_user_id'),
  creado: integer('creado', { mode: 'timestamp' }).notNull(),
  confirmado: integer('confirmado', { mode: 'timestamp' }),
  baja: integer('baja', { mode: 'timestamp' }),
  // Campaña desde la que se dio de baja (null si fue desde el portal o a mano).
  bajaCampanaId: integer('baja_campana_id'),
}, (t) => ({
  estadoIdx: index('marketing_suscriptores_estado_idx').on(t.estado),
  tokenIdx: index('marketing_suscriptores_token_idx').on(t.tokenConfirmacionHash),
}))

export const marketingCampanas = sqliteTable('marketing_campanas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  asunto: text('asunto').notNull(),
  // Texto que los clientes de correo muestran junto al asunto.
  preheader: text('preheader'),
  titulo: text('titulo').notNull(),
  // Párrafos separados por línea en blanco; admite **negrita** y
  // [enlaces](https://...). Ver lib/marketing/contenido.ts.
  cuerpo: text('cuerpo').notNull(),
  botonTexto: text('boton_texto'),
  botonUrl: text('boton_url'),
  estado: text('estado', { enum: ['borrador', 'enviando', 'enviada', 'cancelada'] }).notNull(),
  creada: integer('creada', { mode: 'timestamp' }).notNull(),
  actualizada: integer('actualizada', { mode: 'timestamp' }).notNull(),
  disparada: integer('disparada', { mode: 'timestamp' }),
  terminada: integer('terminada', { mode: 'timestamp' }),
  ultimoError: text('ultimo_error'),
})

// Un envío por (campaña, suscriptor). El UNIQUE es lo que hace idempotente
// disparar dos veces la misma campaña: la segunda no encola a nadie.
export const marketingEnvios = sqliteTable('marketing_envios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  campanaId: integer('campana_id').notNull().references(() => marketingCampanas.id, { onDelete: 'cascade' }),
  suscriptorId: integer('suscriptor_id').notNull().references(() => marketingSuscriptores.id, { onDelete: 'cascade' }),
  // 'enviando' = reclamado por un lote que aún no confirma Resend.
  // 'omitido'  = la persona se dio de baja después de que se disparó.
  estado: text('estado', { enum: ['pendiente', 'enviando', 'enviado', 'fallido', 'omitido'] }).notNull(),
  // Lote que lo reclamó. Si la función muere a mitad, el lote se reintenta con
  // la misma llave de idempotencia y Resend no lo duplica.
  lote: text('lote'),
  loteAt: integer('lote_at', { mode: 'timestamp' }),
  resendId: text('resend_id'),
  error: text('error'),
  creado: integer('creado', { mode: 'timestamp' }).notNull(),
  enviado: integer('enviado', { mode: 'timestamp' }),
}, (t) => ({
  unico: uniqueIndex('marketing_envios_campana_suscriptor_uq').on(t.campanaId, t.suscriptorId),
  estadoIdx: index('marketing_envios_estado_idx').on(t.estado),
  loteIdx: index('marketing_envios_lote_idx').on(t.lote),
  // El límite semanal busca "lo último enviado a esta persona".
  suscriptorEnviadoIdx: index('marketing_envios_suscriptor_enviado_idx').on(t.suscriptorId, t.enviado),
}))

// Corridas del vigía del repo (Claude Managed Agents, docs/plan-managed-agents.md).
// Una fila por sesión; la escribe el webhook `/api/managed/webhook`, que llega
// duplicado y sin orden, así que se hace upsert por `session_id` y `desenlace`
// guarda en qué quedó para no anunciar dos veces la misma corrida.
export const vigiaCorridas = sqliteTable('vigia_corridas', {
  sessionId: text('session_id').primaryKey(),
  // informe | tope | aprobacion | error | en_curso (ver lib/vigia/desenlace.ts)
  desenlace: text('desenlace').notNull(),
  // verde | amarillo | rojo; null si no hubo informe válido.
  estado: text('estado'),
  resumen: text('resumen'),
  // informe.json validado entero (hallazgos, revisado, no_revisado).
  informe: text('informe'),
  // informe.md tal cual lo escribió el agente, para leerlo en el panel.
  informeMd: text('informe_md'),
  // Herramientas esperando aprobación: [{ eventId, nombre, entrada }].
  pendientes: text('pendientes'),
  // Gasto a precio de lista que reporta la sesión, en centavos de dólar.
  costoCentavos: integer('costo_centavos'),
  activoSegundos: integer('activo_segundos'),
  creada: integer('creada', { mode: 'timestamp' }).notNull(),
  actualizada: integer('actualizada', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  // El panel pide las últimas N corridas.
  creadaIdx: index('vigia_corridas_creada_idx').on(t.creada),
}))

// Tablero del equipo para la hackatón def/acc (RF-045 a RF-047). Una fila por
// tablero con el estado entero en JSON: lo que se edita es una checklist de un
// solo día, y una fila con versión permite escribir con compare-and-swap sin
// repartir el estado en cinco tablas que nadie volverá a consultar por separado.
export const hackatonTableros = sqliteTable('hackaton_tableros', {
  id: text('id').primaryKey(),
  estado: text('estado').notNull(),
  // Sube en cada escritura; el UPDATE exige la versión leída (compare-and-swap).
  version: integer('version').notNull(),
  actualizado: integer('actualizado', { mode: 'timestamp' }).notNull(),
})

// Enlaces de escritura del equipo. Se guarda el SHA-256 del token, nunca el
// token: quien lea la base no puede reconstruir el enlace.
export const hackatonTokens = sqliteTable('hackaton_tokens', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tablero: text('tablero').notNull(),
  hash: text('hash').notNull(),
  creado: integer('creado', { mode: 'timestamp' }).notNull(),
  revocado: integer('revocado', { mode: 'timestamp' }),
}, (t) => ({
  hashUq: uniqueIndex('hackaton_tokens_hash_uq').on(t.hash),
}))
