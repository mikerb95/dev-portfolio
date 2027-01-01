#!/usr/bin/env node
/**
 * Puebla una base con datos ficticios: la DEMO del panel, o las bases de los
 * tests e2e.
 *
 *   node scripts/seed-demo.mjs                    # → TURSO_DEMO_URL (la demo)
 *   SEED_TARGET_URL=file:/tmp/x.db \
 *   SEED_PREFIX='CENTINELA ' node scripts/seed-demo.mjs   # → otra base
 *
 * Aplica las migraciones de drizzle/ y siembra clientes, proyectos, costos,
 * finanzas, seguimiento, monitores con 90 días de historial, corridas de CI y
 * experimentos del LAB.
 *
 * `SEED_PREFIX` antepone un texto a los nombres de clientes, proyectos y
 * monitores. Los e2e lo usan para sembrar la base "real" de prueba con nombres
 * marcados y así poder afirmar que la demo NUNCA los muestra.
 *
 * Es IDEMPOTENTE: arrasa el esquema y lo recrea con el migrador de drizzle.
 *
 * Salvaguarda: se niega a correr contra TURSO_DATABASE_URL (la base real). El
 * aislamiento de la demo depende de que sean bases distintas.
 */
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate as drizzleMigrate } from 'drizzle-orm/libsql/migrator'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// El .env es opcional: en CI las bases de prueba llegan por SEED_TARGET_URL.
let env = {}
try {
  env = Object.fromEntries(
    readFileSync(join(root, '.env'), 'utf8')
      .split('\n')
      .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
      })
  )
} catch {
  // Sin .env local; se usa solo el entorno.
}

const url = process.env.SEED_TARGET_URL || process.env.TURSO_DEMO_URL || env.TURSO_DEMO_URL
const authToken =
  process.env.SEED_TARGET_TOKEN || process.env.TURSO_DEMO_AUTH_TOKEN || env.TURSO_DEMO_AUTH_TOKEN
const PREFIX = process.env.SEED_PREFIX || ''

if (!url) {
  console.error('✗ Falta TURSO_DEMO_URL (o SEED_TARGET_URL).')
  process.exit(1)
}
const realUrl = process.env.TURSO_DATABASE_URL || env.TURSO_DATABASE_URL
if (realUrl && url === realUrl) {
  console.error('✗ El destino apunta a la base REAL. Abortado.')
  process.exit(1)
}

const db = createClient({ url, authToken })

const DAY = 86_400_000
const now = Date.now()
const sec = (ms) => Math.floor(ms / 1000)
const daysAgo = (d) => sec(now - d * DAY)
const daysAhead = (d) => sec(now + d * DAY)

// ── Esquema ─────────────────────────────────────────────────────────────────
/**
 * Deja la base como recién creada y aplica las migraciones con el migrador de
 * drizzle (el mismo de producción), que lleva su propio registro de lo aplicado.
 *
 * Se arrasa en vez de migrar incremental a propósito: algunas migraciones
 * incluyen pasos de datos que no toleran re-ejecución, y esta base es
 * desechable por definición. La salvaguarda de arriba ya garantizó que no es
 * la real.
 */
async function resetSchema() {
  const { rows } = await db.execute(
    `select name from sqlite_master where type='table' and name not like 'sqlite_%' and name not like 'libsql_%'`
  )
  if (rows.length) {
    // Todo en UN script con executeMultiple, no en `execute` sueltos: contra
    // Turso por HTTP cada execute viaja en su propia sesión, así que el pragma
    // se apagaba y se perdía antes del primer drop - los drops fallaban por
    // FOREIGN KEY. Tampoco sirve batch(): envuelve en transacción y SQLite
    // ignora `pragma foreign_keys` dentro de una. executeMultiple corre el
    // script seguido en una sola conexión y sin transacción implícita.
    const script = [
      'pragma foreign_keys = off',
      ...rows.map(({ name }) => `drop table if exists "${name}"`),
      'pragma foreign_keys = on',
    ].join(';\n')
    await db.executeMultiple(script)
  }

  await drizzleMigrate(drizzle(db), { migrationsFolder: join(root, 'drizzle') })
  console.log(`✓ Esquema recreado y migrado (${rows.length} tablas previas eliminadas)`)
}

// ── Datos ficticios ─────────────────────────────────────────────────────────
const CLIENTS = [
  ['Cafetería Altiplano', 'gerencia@altiplano.example', 'Altiplano SAS', 'Cliente desde 2024. Pago puntual, decide rápido.'],
  ['Clínica Dental Nova', 'admin@dentalnova.example', 'Dental Nova IPS', 'Requiere facturación electrónica y reportes mensuales.'],
  ['Logística Andes', 'ti@andes.example', 'Andes Cargo Ltda', 'Equipo técnico propio; integramos con su ERP.'],
  ['Estudio Mora', 'hola@estudiomora.example', 'Estudio Mora', 'Proyecto pequeño, alcance cerrado.'],
]

const PROJECTS = [
  ['pedidos-altiplano', 'Portal de pedidos Altiplano', 'Tienda en línea con pagos y despacho por zonas.', 'Astro, Turso, Tailwind, Wompi', 'activo', 1, 120],
  ['agenda-nova', 'Agenda clínica Nova', 'Agendamiento con recordatorios por WhatsApp e historia clínica.', 'Next.js, Postgres, Twilio', 'activo', 2, 200],
  ['rutas-andes', 'Optimizador de rutas Andes', 'Planeación de rutas y seguimiento de flota en tiempo real.', 'Node, PostGIS, Mapbox', 'activo', 3, 90],
  ['portafolio-mora', 'Sitio de Estudio Mora', 'Portafolio con CMS liviano.', 'Astro, Sanity', 'completado', 4, 300],
]

const SERVICES = [
  [1, 1, 'Vercel Pro', 'hosting', 'vercel', 20, 'USD', 'monthly', 'me', 35, 18],
  [1, 1, 'Turso Scaler', 'database', 'turso', 9, 'USD', 'monthly', 'me', 15, 40],
  [1, 1, 'Dominio altiplano.co', 'domain', 'namecheap', 42000, 'COP', 'annual', 'client_reimbursable', null, 210],
  [2, 2, 'Neon Postgres', 'database', 'neon', 19, 'USD', 'monthly', 'me', 30, 12],
  [2, 2, 'Twilio WhatsApp', 'email', 'twilio', 25, 'USD', 'usage', 'client_direct', null, 5],
  [3, 3, 'Mapbox', 'cdn', 'mapbox', 50, 'USD', 'monthly', 'client_reimbursable', 50, 25],
  [3, 3, 'AWS EC2 t3.small', 'hosting', 'aws', 15, 'USD', 'monthly', 'me', 28, 60],
  [null, null, 'GitHub Team', 'repository', 'github', 4, 'USD', 'monthly', 'me', null, 150],
  [null, null, 'Claude Max', 'subscription', 'Anthropic', 100, 'USD', 'monthly', 'me', null, 20],
  [null, null, 'JetBrains All Products', 'subscription', 'JetBrains', 289, 'USD', 'annual', 'me', null, 40],
]

// Costos de vida: [nombre, categoría, monto COP, ciclo, mes ancla, día de pago]
const LIVING_COSTS = [
  ['Arriendo apartamento', 'vivienda', 1_800_000, 'monthly', null, 5],
  ['Administración', 'vivienda', 280_000, 'monthly', null, 5],
  ['Internet fibra', 'servicios', 95_000, 'monthly', null, 12],
  ['Energía', 'servicios', 140_000, 'monthly', null, 20],
  ['Acueducto', 'servicios', 110_000, 'bimonthly', 1, 18],
  ['Plan de celular', 'servicios', 55_000, 'monthly', null, 8],
  ['Medicina prepagada', 'salud', 320_000, 'monthly', null, 1],
  ['SOAT moto', 'seguros', 480_000, 'annual', 3, 15],
  ['Spotify', 'suscripciones', 17_000, 'monthly', null, 3],
]

// Gastos reales del mes en curso: [descripción, categoría, monto COP, día, índice del fijo o null]
const LIVING_EXPENSES = [
  ['Arriendo apartamento', 'vivienda', 1_800_000, 4, 1],
  ['Administración', 'vivienda', 280_000, 4, 2],
  ['Medicina prepagada', 'salud', 320_000, 1, 7],
  ['Spotify', 'suscripciones', 17_000, 3, 9],
  ['Mercado quincena', 'alimentacion', 420_000, 2, null],
  ['Mercado quincena', 'alimentacion', 390_000, 15, null],
  ['Transporte', 'transporte', 160_000, 10, null],
]

const FINANCES = [
  [1, 1, 'Anticipo 50% portal de pedidos', 4_500_000, 'cobrado', -60],
  [1, 1, 'Saldo final portal de pedidos', 4_500_000, 'pendiente', 12],
  [2, 2, 'Mensualidad soporte agenda', 1_200_000, 'cobrado', -20],
  [2, 2, 'Mensualidad soporte agenda', 1_200_000, 'pendiente', 8],
  [3, 3, 'Fase 1 optimizador de rutas', 6_800_000, 'cobrado', -35],
  [3, 3, 'Fase 2 optimizador de rutas', 7_500_000, 'proyectado', 45],
  [4, 4, 'Sitio Estudio Mora (cierre)', 2_100_000, 'cobrado', -90],
]

const INTENTOS = [
  ['recon_cms', 'low', '/tienda-vieja/panel', 'NL', 46],
  ['secrets_probing', 'medium', '/copia-2019/config.txt', 'US', 31],
  ['auth_probing', 'medium', '/intranet/entrar', 'BR', 18],
  ['bad_bot', 'low', '/catalogo-2018', 'SG', 12],
  ['injection', 'high', '/buscar-producto', 'DE', 5],
]

const INTERACTIONS = [
  ['meeting', 1, 1, 'Revisión de despacho por zonas', 'Piden agregar zona norte y franja horaria de entrega.', -3, 'Cotizar zona norte', 4, false],
  ['call', 2, 2, 'Recordatorios por WhatsApp', 'Confirman plantilla aprobada por Meta. Arrancamos el lunes.', -5, 'Configurar plantilla en Twilio', -1, false],
  ['note', 3, 3, 'Integración con ERP', 'Su ERP expone SOAP; evaluamos capa de traducción a REST.', -8, null, null, true],
  ['email', 1, 1, 'Envío de factura de anticipo', 'Factura enviada y radicada.', -60, null, null, true],
  ['task', 3, 3, 'Renovar certificado del staging', 'Vence pronto; renovar antes de la demo con el cliente.', -1, 'Renovar TLS staging', 2, false],
  ['meeting', 4, 4, 'Cierre de proyecto', 'Entregado y aceptado. Pendiente caso de estudio.', -88, null, null, true],
]

const MONITORS = [
  ['Portal Altiplano', 'https://pedidos.altiplano.example', 1, 'up', 180],
  ['Agenda Nova', 'https://agenda.dentalnova.example', 2, 'up', 240],
  ['API Rutas Andes', 'https://api.andes.example/health', 3, 'degraded', 1400],
  ['Estudio Mora', 'https://estudiomora.example', 4, 'up', 120],
]

async function seed() {
  await db.batch(
    CLIENTS.map((c) => ({
      sql: 'insert into clients (name, email, company, notes, created_at) values (?, ?, ?, ?, ?)',
      args: [PREFIX + c[0], ...c.slice(1), daysAgo(400)],
    }))
  )

  await db.batch(
    PROJECTS.map(([slug, title, description, stack, status, clientId, startedDaysAgo]) => ({
      sql: `insert into projects
        (slug, title, description, tech_stack, status, client_id, visible, start_date, created_at, internal_notes)
        values (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      args: [slug, PREFIX + title, description, stack, status, clientId, daysAgo(startedDaysAgo), daysAgo(startedDaysAgo), 'Datos de demostración.'],
    }))
  )

  await db.batch(
    SERVICES.map(([projectId, clientId, name, category, provider, cost, currency, cycle, payer, billed, renewIn]) => ({
      sql: `insert into project_services
        (project_id, client_id, name, category, provider, cost, currency, billing_cycle, payer,
         billed_to_client, renewal_date, active, auto_renew, created_at, notes)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)`,
      args: [projectId, clientId, name, category, provider, cost, currency, cycle, payer, billed,
             renewIn ? daysAhead(renewIn) : null, daysAgo(300), 'Servicio ficticio de la demo.'],
    }))
  )

  await db.batch(
    FINANCES.map(([projectId, clientId, description, amount, status, dueInDays]) => ({
      sql: 'insert into finances (project_id, client_id, description, amount, status, due_date, created_at) values (?, ?, ?, ?, ?, ?, ?)',
      args: [projectId, clientId, description, amount, status, daysAhead(dueInDays), daysAgo(Math.abs(dueInDays) + 5)],
    }))
  )

  await db.batch(
    INTERACTIONS.map(([type, clientId, projectId, title, body, occurredDaysAgo, nextAction, dueInDays, done]) => ({
      sql: `insert into interactions
        (type, client_id, project_id, title, body, occurred_at, next_action, due_date, done, created_at)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [type, clientId, projectId, title, body, daysAgo(Math.abs(occurredDaysAgo)), nextAction,
             dueInDays === null ? null : daysAhead(dueInDays), done ? 1 : 0, daysAgo(Math.abs(occurredDaysAgo))],
    }))
  )

  await db.batch(
    MONITORS.map(([name, url, projectId, status, ms]) => ({
      sql: `insert into monitors
        (name, url, project_id, last_status, last_response_ms, last_checked_at, ssl_expires_at,
         active, paused, created_at)
        values (?, ?, ?, ?, ?, ?, ?, 1, 0, ?)`,
      args: [PREFIX + name, url, projectId, status, ms, sec(now - 120_000), daysAhead(60), daysAgo(120)],
    }))
  )

  // 90 días × 24 checks por monitor. Uptime alto con una caída sembrada en el
  // monitor 3 para que el error budget y los incidentes no salgan vacíos.
  const checks = []
  for (let m = 1; m <= MONITORS.length; m++) {
    const baseMs = MONITORS[m - 1][4]
    for (let d = 89; d >= 0; d--) {
      for (let h = 0; h < 24; h += 2) {
        const at = sec(now - d * DAY - h * 3_600_000)
        const downtime = m === 3 && d === 12 && h >= 6 && h <= 10
        const ok = !downtime && Math.random() > 0.004
        checks.push({
          sql: 'insert into monitor_checks (monitor_id, at, ok, status_code, response_ms, error) values (?, ?, ?, ?, ?, ?)',
          args: [m, at, ok ? 1 : 0, ok ? 200 : 503, ok ? Math.round(baseMs * (0.7 + Math.random() * 0.8)) : null,
                 ok ? null : 'connection timeout'],
        })
      }
    }
  }
  for (let i = 0; i < checks.length; i += 200) await db.batch(checks.slice(i, i + 200))

  await db.execute({
    sql: `insert into monitor_incidents (monitor_id, started_at, resolved_at, duration_sec, cause, created_at)
          values (?, ?, ?, ?, ?, ?)`,
    args: [3, sec(now - 12 * DAY - 10 * 3_600_000), sec(now - 12 * DAY - 6 * 3_600_000), 4 * 3600,
           'Timeout del proveedor de mapas', sec(now - 12 * DAY)],
  })

  // Intentos inventados para la pantalla de seguridad. Las IP son las reservadas
  // para documentación (RFC 5737) y las rutas no existen: la demo es pública y no
  // puede servir de pista de qué vigila el sitio de verdad.
  await db.batch(
    INTENTOS.flatMap(([category, severity, path, country, hits], i) =>
      [0.1, 0.55, 1.6, 3.2, 5.4].map((dias, j) => ({
        sql: `insert into security_events (at, ip, ip_hash, method, path, country, category, severity, action, status_code, hits)
              values (?, ?, ?, 'GET', ?, ?, ?, ?, ?, ?, ?)`,
        args: [sec(now - (dias + i * 0.03) * DAY), `203.0.113.${10 + i * 7 + j}`, `demo-${i}-${j}`, path, country, category, severity,
               j === 1 ? 'blocked' : 'logged', j === 1 ? 403 : 404, Math.max(1, Math.round(hits * (1 - j * 0.15)))],
      }))
    )
  )

  const shas = ['a1b2c3d', '4e5f6a7', '8b9c0d1', '2e3f4a5', '6b7c8d9', '0e1f2a3', '4b5c6d7']
  await db.batch(
    shas.map((sha, i) => ({
      sql: `insert into ci_runs (sha, branch, conclusion, tests_passed, tests_failed, coverage_pct,
            duration_ms, health_ok, created_at)
            values (?, 'main', ?, ?, ?, ?, ?, ?, ?)`,
      args: [sha + 'e8f9a0b1c2d3', i === 4 ? 'rolled_back' : 'success', 286, i === 4 ? 2 : 0,
             55 + i * 0.2, 90_000 + i * 12_000, i === 4 ? 0 : 1, daysAgo(i * 2 + 1)],
    }))
  )

  await db.batch([
    ['chaos:db_fail_midtx', 1, -1],
    ['payments:double_click', 1, -3],
    ['payments:duplicate_webhook', 1, -3],
    ['payments:out_of_order', 1, -3],
    ['payments:race_condition', 1, -3],
  ].map(([kind, ok, d]) => ({
    sql: 'insert into lab_experiments (kind, ok, result, ran_at) values (?, ?, ?, ?)',
    args: [kind, ok, JSON.stringify({ demo: true }), daysAgo(Math.abs(d))],
  })))

  await db.batch([
    { sql: 'insert into app_settings (key, value, updated_at) values (?, ?, ?)', args: ['fx_COP_per_USD', '3401.62', sec(now)] },
    { sql: 'insert into app_settings (key, value, updated_at) values (?, ?, ?)', args: ['fx_EUR_per_USD', '0.8783', sec(now)] },
  ])

  await db.batch(
    LIVING_COSTS.map(([name, category, amount, cycle, anchor, day]) => ({
      sql: `insert into living_costs (name, category, amount, currency, cycle, anchor_month, due_day, active, created_at, updated_at)
            values (?, ?, ?, 'COP', ?, ?, ?, 1, ?, ?)`,
      args: [PREFIX + name, category, amount, cycle, anchor, day, daysAgo(200), daysAgo(200)],
    }))
  )
  // El mes en curso en Colombia, igual que lo calcula el panel: en UTC, la
  // noche del último día ya sería el mes siguiente y el registro saldría vacío.
  const hoyCO = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(now))
  const periodo = hoyCO.slice(0, 7)
  const diaHoy = Number(hoyCO.slice(8, 10))
  await db.batch(
    LIVING_EXPENSES.filter(([, , , day]) => day <= diaHoy).map(([description, category, amount, day, fijo]) => ({
      sql: `insert into living_expenses (periodo, living_cost_id, category, description, amount, currency, spent_on, created_at)
            values (?, ?, ?, ?, ?, 'COP', ?, ?)`,
      args: [periodo, fijo, category, PREFIX + description, amount, `${periodo}-${String(day).padStart(2, '0')}`, sec(now)],
    }))
  )

  console.log(`✓ Datos sembrados: ${CLIENTS.length} clientes · ${PROJECTS.length} proyectos · ` +
              `${SERVICES.length} servicios · ${MONITORS.length} monitores · ${checks.length} checks`)
}

// ── Portal de clientes (demo pública) ───────────────────────────────────────
// Solo el primer cliente (Cafetería Altiplano / Portal de pedidos Altiplano)
// tiene el portal habilitado: ya trae finanzas y un monitor con 90 días de
// historial, así que el dashboard del portal muestra números coherentes con
// lo que se ve en el panel de admin durante el mismo recorrido.
//
// El usuario de la demo (PORTAL_DEMO_EMAIL) no tiene contraseña: el acceso es
// por el pase anónimo de /api/portal/demo (ver lib/portal/demo.ts), que crea
// la sesión directamente contra esta fila.
async function seedPortalDemo() {
  await db.execute({
    sql: `update clients set portal_enabled = 1, billing_info = ? where id = 1`,
    args: [JSON.stringify({ NIT: '900.123.456-7', Dirección: 'Cra 45 #12-30, Bogotá' })],
  })

  const {
    rows: [{ id: demoUserId }],
  } = await db.execute({
    sql: `insert into client_users
      (client_id, email, name, role, status, failed_attempts, created_at)
      values (1, 'demo@codebymike.tech', 'Visitante demo', 'owner', 'active', 0, ?)
      returning id`,
    args: [daysAgo(30)],
  })

  await db.batch([
    {
      sql: `insert into project_milestones
        (project_id, title, description, status, due_at, completed_at, visible_to_client, sort_order, created_at)
        values (1, 'Descubrimiento y alcance', 'Entrevistas, requisitos y arquitectura del catálogo.', 'completado', ?, ?, 1, 0, ?)`,
      args: [daysAgo(118), daysAgo(120), daysAgo(120)],
    },
    {
      sql: `insert into project_milestones
        (project_id, title, description, status, due_at, completed_at, visible_to_client, sort_order, created_at)
        values (1, 'Diseño de interfaz', 'Sistema de diseño y pantallas del catálogo y checkout.', 'completado', ?, ?, 1, 1, ?)`,
      args: [daysAgo(90), daysAgo(93), daysAgo(120)],
    },
    {
      sql: `insert into project_milestones
        (project_id, title, description, status, due_at, completed_at, visible_to_client, sort_order, created_at)
        values (1, 'Catálogo y checkout', 'Desarrollo del núcleo transaccional y pagos.', 'en_curso', ?, null, 1, 2, ?)`,
      args: [daysAhead(15), daysAgo(120)],
    },
    {
      sql: `insert into project_milestones
        (project_id, title, description, status, due_at, completed_at, visible_to_client, sort_order, created_at)
        values (1, 'Zona de despacho norte', 'Ampliación de cobertura de entrega.', 'pendiente', ?, null, 1, 3, ?)`,
      args: [daysAhead(45), daysAgo(120)],
    },
  ])

  // Tres facturas: pagada, pendiente próxima a vencer y vencida - así el
  // dashboard y la lista de facturas muestran los tres estados de una vez.
  const invoiceSeeds = [
    {
      number: 'INV-2026-101',
      status: 'paid',
      subtotal: 450_000_00,
      tax: 0,
      issuedDaysAgo: 60,
      dueDaysAgo: 45,
      paidDaysAgo: 50,
      notes: 'Anticipo del 50% del proyecto.',
      items: [['Anticipo de proyecto (50%)', 1, 450_000_00]],
    },
    {
      number: 'INV-2026-102',
      status: 'sent',
      subtotal: 320_000_00,
      tax: 60_800_00,
      issuedDaysAgo: 5,
      dueDaysAhead: 9,
      notes: 'Segundo hito: catálogo y checkout.',
      items: [
        ['Desarrollo de catálogo', 80, 3_000_00],
        ['Integración de pagos', 20, 4_000_00],
      ],
    },
    {
      number: 'INV-2026-103',
      status: 'overdue',
      subtotal: 80_000_00,
      tax: 15_200_00,
      issuedDaysAgo: 40,
      dueDaysAgo: 12,
      notes: 'Horas de soporte adicional.',
      items: [['Horas de soporte adicional', 20, 4_000_00]],
    },
  ]

  for (const inv of invoiceSeeds) {
    const total = inv.subtotal + inv.tax
    const {
      rows: [{ id: invoiceId }],
    } = await db.execute({
      sql: `insert into invoices
        (client_id, project_id, number, status, currency, subtotal_cents, tax_cents, total_cents,
         issued_at, due_at, paid_at, notes, created_at)
        values (1, 1, ?, ?, 'COP', ?, ?, ?, ?, ?, ?, ?, ?)
        returning id`,
      args: [
        inv.number,
        inv.status,
        inv.subtotal,
        inv.tax,
        total,
        daysAgo(inv.issuedDaysAgo),
        inv.dueDaysAgo != null ? daysAgo(inv.dueDaysAgo) : daysAhead(inv.dueDaysAhead),
        inv.paidDaysAgo != null ? daysAgo(inv.paidDaysAgo) : null,
        inv.notes,
        daysAgo(inv.issuedDaysAgo),
      ],
    })

    await db.batch(
      inv.items.map(([description, quantity, unitCents], i) => ({
        sql: `insert into invoice_items (invoice_id, description, quantity, unit_cents, total_cents, sort_order)
              values (?, ?, ?, ?, ?, ?)`,
        args: [invoiceId, description, quantity, unitCents, Math.round(quantity * unitCents), i],
      }))
    )
  }

  // Un hilo con una conversación ya resuelta: enseña cómo se ve el intercambio
  // sin dejar la bandeja "esperando respuesta" en el primer vistazo del visitante.
  const {
    rows: [{ id: threadId }],
  } = await db.execute({
    sql: `insert into portal_threads (client_id, project_id, subject, status, last_message_at, created_at)
          values (1, 1, 'Zona de despacho norte', 'open', ?, ?)
          returning id`,
    args: [daysAgo(2), daysAgo(6)],
  })

  await db.batch(
    [
      ['client', 'Visitante demo', '¿Podemos sumar la zona norte a las franjas de entrega antes de fin de mes?', 6],
      ['admin', 'Mike', 'Sí, la agrego al siguiente sprint. Te aviso por aquí cuando quede en el catálogo.', 5],
      ['client', 'Visitante demo', 'Perfecto, muchas gracias.', 2],
    ].map(([authorType, authorName, body, ago], i) => ({
      sql: `insert into portal_messages (thread_id, author_type, author_name, body, created_at) values (?, ?, ?, ?, ?)`,
      args: [threadId, authorType, authorName, body, daysAgo(ago) + i], // +i evita empates de orden en el mismo segundo
    }))
  )

  console.log(`✓ Portal demo: cliente 1 habilitado · usuario ${demoUserId} · ${invoiceSeeds.length} facturas · 1 hilo`)
}

await resetSchema()
await seed()
await seedPortalDemo()
console.log(`✓ Demo lista en ${url.replace(/\/\/.*@/, '//')}`)
db.close()
