# Pendientes - CodeByMike

> **Última revisión: 2 nov 2026** (rotación de `ANTHROPIC_API_KEY` del 29 oct y
> vencimientos de llaves en §1, migración `0048` comprobada en las dos bases).
>
> Historia: estado al **29 jul 2026**, con lo añadido el **17 sep 2026** en §4 (tres e2e en
> rojo heredados y los límites del simulador de infra) y la revisión del
> **6 oct 2026** (variables de Vercel y monitores consultados de verdad, ítems
> ya resueltos cerrados, pendientes del Plano y del hero), más el vigía del repo
> con Managed Agents y sus arreglos (noche del 6 oct, PRs #4 y #5), y la revisión
> del **28 oct 2026** (auditoría del 20 oct: seis hallazgos cerrados el 20 y el 28 oct, dos
> abiertos y uno bloqueado en §4; rendimiento de la portada). Este archivo es el
> inventario vivo de lo que falta:
> acciones manuales (variables de entorno, altas en servicios externos,
> verificaciones en producción) y trabajo de código todavía sin hacer. Lo ya
> resuelto se resume al final, sin detalle, para no confundir historia con
> pendientes.
>
> Los planes de cada módulo viven en `docs/plan-*.md` y se actualizan al
> implementar. El roadmap general está en `docs/plan-roadmap-2026-07.md`.

---

## 1. Variables de entorno faltantes en producción

Estado real de `dev-portfolio` (proyecto de Vercel que sirve `codebymike.net`)
consultado el 6 oct 2026 con `vercel env ls production`. **Todo lo que falta
degrada en silencio** - ese es el diseño, pero conviene saber qué está apagado:

| Variable | Qué pasa sin ella | Prioridad |
|---|---|---|
| `PSI_API_KEY` | El analizador de sitios (`/lab/site-check`) pierde los datos de PageSpeed Insights. | Baja |
| `ANTHROPIC_WEBHOOK_SIGNING_KEY` | El webhook del vigía (`/api/managed/webhook`) responde 503 y las corridas no llegan al panel ni a `cron_runs`. Es el `whsec_` que da la Console al registrar el endpoint. Sigue sin estar (comprobado el 2 nov 2026). | Media (el vigía ya está en `main`) |

Ya están puestas y verificadas: `ENCRYPTION_KEY`, `CRON_SECRET`, `NTFY_TOPIC`,
`LAB_INGEST_TOKEN`, `COBRO_HISTORY_SECRET`, `SECURITY_IP_SALT`,
`TRAINING_ACCESS_SECRET`, `ANTHROPIC_API_KEY`, las tres de Wompi, las de GitHub
OAuth y las de Turso (principal y demo).

### Llaves de la API de Claude: vencimientos

La llave del sitio venció el 29 oct 2026 y tumbó todo lo que usa IA (asesor,
analista, Plano, asistente, resumen semanal, vigía) hasta rotarla. Ese mismo
día se creó la nueva (`analista-siem`, vence el **29 oct 2027**), se puso en
`.env` y en Vercel Production, y se comprobó con una pregunta real al asesor
en `codebymike.net`. La Console propone 30 días por defecto: elegir siempre
"Custom" a un año.

- [ ] **Antes del 21 nov 2026**: rotar `antidoto-web` y `GTI-Smartsoft`
      (llaves de otros proyectos, vencen ese día).
- [ ] **Antes del 29 oct 2027**: rotar `analista-siem` (la de este sitio).

### ✅ Correo con Resend (6 oct 2026)

`RESEND_API_KEY` (clave `dev-portfolio-produccion` en Resend: solo envío,
solo `codebymike.net`), `ALERT_EMAIL_TO` y `PORTAL_EMAIL_REPLY_TO` puestas en
producción. El dominio estaba verificado desde el 16 sep. Prueba real con el
remitente del portal: entregada a `mikedrb@proton.me`.

- [ ] **Cuando Google Workspace esté pagado**, pasar `ALERT_EMAIL_TO` y
      `PORTAL_EMAIL_REPLY_TO` a `mike@codebymike.net`. Hoy ese buzón no existe:
      la primera prueba rebotó y Resend lo dejó en *Suppressions*, así que
      además hay que **quitarlo de esa lista** (resend.com → Emails →
      Suppressions) o Resend no le volverá a enviar.

### Correos promocionales `/admin/marketing` (6 oct 2026, RF-225)

Código, migración 0047 (aplicada en principal y demo) y `MARKETING_SECRET` en
producción listos. Plan en `docs/plan-marketing.md`.

- [ ] **Cron en cron-job.org**: `GET https://codebymike.net/api/cron/marketing-envio`
      cada hora, con `Authorization: Bearer <CRON_SECRET>`. Sin él, una campaña
      solo avanza con "Enviar lo pendiente ahora" del panel.
- [ ] **Primera campaña real con 2+ suscriptores**: el envío por lotes usa
      `/emails/batch` de Resend, que solo se probó con un Resend falso en los
      tests. "Enviarme una prueba" usa el endpoint de un solo correo, así que
      no lo cubre.
- [ ] **Artículo en `/notes`** sobre los correos promocionales (regla de
      "cada etapa mayor termina con su artículo"). Material: las decisiones de
      `docs/plan-marketing.md` (lista vacía por Ley 1581, horario de la Ley
      2300, una por semana, idempotencia por lote, por qué no hay baja con un
      clic de Gmail). Recordar el `decision` en el frontmatter, en es y en.

### ✅ Demo pública encendida (29 jul 2026)

`TURSO_DEMO_URL` y `TURSO_DEMO_AUTH_TOKEN` subidas a **Production y Preview**
(Preview a propósito: permite ver la demo en una URL de preview antes de que
toque el dominio). La base demo ya existía; se re-sembró porque su historial
moría el 17 jul - con 12 días de retraso las gráficas de monitores se veían
muertas. Ahora: 51 tablas (migraciones al día), 90 días de historial que
terminan hoy, 4 clientes/proyectos/monitores ficticios.

Al re-sembrar apareció un bug real en `scripts/seed-demo.mjs`: `resetSchema()`
apagaba las FK con `pragma foreign_keys = off` en un `execute` suelto, pero
contra Turso por HTTP cada `execute` viaja en su propia sesión, así que el
pragma se perdía y los `drop table` fallaban por FOREIGN KEY. Arreglado con
`executeMultiple` (una sola conexión, sin transacción implícita - dentro de una
transacción SQLite ignora ese pragma). Verificado en los dos backends: Turso y
base de archivo, dos corridas seguidas.

- [x] `/demo` responde 200 en producción (comprobado el 6 oct 2026). Sigue
      sin comprobar a mano el resto: el POST
      deja la cookie `demo_session` y redirige a `/admin` con datos ficticios, y
      el revelador de secretos (`…/secrets`) da 403 aunque sea GET.
      `demoAvailable` se evalúa al cargar `src/db/index.ts`, así que la demo
      aparece con el build, no al guardar la variable.

- [ ] Limpieza opcional: `DEV_USER` y `DEV_PASSWORD` siguen en Vercel (Preview y
      Production) desde antes de que el login pasara a GitHub OAuth. Ya no las
      lee nadie.

## 2. Acciones manuales fuera del repo

### 🟠 Vigía del repo con Managed Agents: activarlo (6 oct 2026)

Código ya en `main` (PR #4); agente, memoria y corrida nocturna ya aplicados en
Anthropic, con la corrida **pausada** (`depl_01LkirG8vctAohi2Jn282Jmk`, nunca
disparó). Detalle y orden exacto en `docs/plan-managed-agents.md`.

- [x] Revisar y mergear **#5 primero** (arreglos) y luego #4 (vigía): los dos
      están en `main` desde el 8 oct 2026.
- [x] Aplicar la migración `0048` (tabla `vigia_corridas`) en las dos bases Turso
      (comprobado el 2 nov 2026: la tabla existe en principal y demo).
- [ ] Console → Manage → Webhooks: `https://codebymike.net/api/managed/webhook`,
      eventos `session.status_idled` y `session.status_terminated`; el `whsec_`
      va a Vercel como `ANTHROPIC_WEBHOOK_SIGNING_KEY` (ver §1).
- [ ] Ya en producción: corrida manual
      (`ant beta:deployments run --deployment-id depl_01LkirG8vctAohi2Jn282Jmk`),
      comprobar que llega el push y aparece en `/admin/lab/security#vigia`.
- [ ] Despausar (`ant beta:deployments unpause --deployment-id depl_01LkirG8vctAohi2Jn282Jmk`).
      Gasta hasta US$3 por noche.
- [ ] Después de despausar: añadir `vigia-nocturno` a `CRONS` en
      `src/data/automatizaciones.ts`. Antes no, o el detector de silencio avisa
      cada día que el job "nunca apareció".
- [ ] Fase 4 (abrir issues/PRs con aprobación): token de GitHub de grano fino
      en el vault, nunca en el chat ni en el repo. Pasos en el plan.
- Si `ant` responde 403 `scope requirement`: el token se renovó sin permisos,
  `ant auth login` otra vez.

### 🟠 Workshop de Managed Agents (sábado 24 oct 2026)

> **Falta que Mike confirme** (sigue igual en la revisión del 2 nov): la fecha
> ya pasó y no se sabe qué se hizo. Marcar lo hecho y quitar lo que ya no
> aplica. Desde el repo solo se puede comprobar el último punto: no hay
> artículo del taller en `/notes`.

- [ ] **Antes del domingo 11 oct:** mandar la propuesta al organizador por
      privado. Texto listo en `docs/propuesta-workshop-managed-agents.md`.
- [ ] Resolver con el organizador los créditos de API de los asistentes (es el
      bloqueo principal) y confirmar duración (se supuso 3 h) y wifi.
- [ ] Publicar `workshop/managed-agents/` como repo propio para compartirlo
      antes del taller.
- [ ] Ensayo completo el 22 o 23 oct (la API es beta).
- [ ] Artículo en `/notes` después del taller.

### 🔴 SEO tras dar de baja `codebymike.tech` (decidido: no se renueva)

El `.tech` vencía el 6 sep 2026 23:59:59 UTC (registrador **Namify**) y se dejó
caer. Se contaba con una ventana de 308 mientras el registrador mantuviera el
DNS; **duró un día**: el 7 sep la zona pasó a los nameservers de retención
(`*.suspended-domain.com`), que responden 127.0.0.1 para el dominio y todos sus
subdominios. Sin dominio viejo vivo no existe mecanismo de traspaso de
autoridad, así que lo que queda es reemplazar backlinks a mano, uno por uno.

Dos daños colaterales que la zona suspendida arrastró y no estaban previstos:

- [x] **`capacitaciones.codebymike.tech` dejó de resolver** al caer la zona.
      Resuelto el 8 sep 2026: el aula ya vive en
      `capacitaciones.codebymike.net` (verificado: `/ingresar` y `/empresa`
      responden 200) y todo lo que la enlazaba desde este repo quedó repuntado
      - `src/pages/capacitacion-ia.astro`, `src/pages/capacitacion/index.astro`,
      el monitor de respaldo de `src/data/respaldo-monitores.ts` y el nodo del
      grafo de `/engineering`. Queda por revisar **dentro del proyecto
      `capacitaciones-ia`**, que es otro repo: enlaces absolutos, `metadata`/OG
      y cualquier callback de OAuth que siguiera en `.tech`.
- [x] **Correo** (cerrado el 6 oct 2026: ninguna de las dos variables existe en
      Vercel, así que rigen los defaults `.net` del código). Era: si
      `PORTAL_EMAIL_FROM` o `ALERT_EMAIL_FROM` siguen puestos en
      Vercel con una dirección `@codebymike.tech`, sus envíos vienen fallando
      desde el 7 sep - el dominio verificado en Resend perdió SPF/DKIM con la
      zona. Los defaults del código ya son `.net`, así que la corrección es
      **borrar** esas dos variables. No hay alerta que avise: `notify.ts` es
      fail-open a propósito.

Prioridad, de más a menos urgente:

- [ ] ~~**Search Console, mientras el 308 siga vivo.**~~ La ventana se cerró el
      7 sep, un día después de la baja: el *Cambio de dirección* exige el
      dominio viejo verificado y respondiendo, y ya no responde. Queda solo dar
      de alta `codebymike.net` y recuperar backlinks a mano (abajo).
      Texto original: verificar propiedad de
      `codebymike.net` (propiedad de DOMINIO, verificación por TXT en el DNS de
      Vercel, que cubre www y subdominios) y, si `codebymike.tech` sigue
      verificado, usar *Cambio de dirección* desde su propiedad. Es lo único
      que le dice a Google explícitamente que el sitio se mudó.
- [ ] Enviar `https://codebymike.net/sitemap.xml` y pedir indexación manual de
      la portada, `/notes`, `/docs`, `/status`, `/tools`, `/paginas-web` y las
      notas con tráfico.
- [ ] **Bing Webmaster Tools**: alta de `codebymike.net` (se puede importar la
      configuración desde GSC). IndexNow no necesita nada: el cron diario ya
      manda el sitemap del dominio nuevo y el archivo de clave responde 200.
- [ ] **Recuperar backlinks a mano**, que es lo que sustituye al 301 perdido.
      Cada sitio de terceros que enlace al `.tech` hay que editarlo: perfil de
      LinkedIn, cross-posts en dev.to / Hashnode / Medium (su `canonical_url`
      apunta al `.tech`, ver `instrucciones-redes.md`), firmas, directorios,
      material de Platzi. El campo *blog* del perfil de GitHub hoy tiene un
      correo, no la web: es un enlace gratis que conviene aprovechar.
      Ya hecho: `homepage` del repo `dev-portfolio` en GitHub → `.net`.
- [ ] Vigilar cobertura e impresiones en GSC las primeras semanas. Un desplome
      sostenido tras la baja del `.tech` es esperable; lo que hay que detectar
      es que el `.net` no suba.
- [x] Quitado de `HOSTS_A_REDIRIGIR` (`src/lib/canonical-host.ts`) el 8 sep
      2026, con sus tests. Ya no resolvía: la zona está delegada a
      `*.suspended-domain.com` y responde 127.0.0.1 para el dominio y todos sus
      subdominios, así que el 308 no se servía, solo constaba.
      **Ojo con lo que se creía:** el dominio NO quedó libre. RDAP lo pone en
      `auto renew period` con expiración 2027-09-06 - el registrador lo tiene
      retenido y podría reactivarlo; nadie más puede registrarlo mientras tanto.
- [x] Fila 5 de `project_services` (el `.tech`) marcada como **inactiva** el 10
      sep 2026, conservando el histórico de costo: `domainAlertState` devuelve
      `null` para las inactivas, así que sale de `/admin/domains` como alerta y
      el cron ya no la cuenta. Se borró también su marca `domain_alert:5` en
      `app_settings`, que había quedado en `overdue`.
- [ ] Queda fuera del repo: quitar el `.tech` del proyecto en Vercel.
- [ ] Si alguien registra el `.tech` después, no hay acción técnica: solo dejar
      de referenciarlo en cualquier material propio.

### Resto del cambio de dominio

- [ ] **Callback de GitHub OAuth** → `https://codebymike.net/api/auth/callback/github`
      (y *Homepage URL* → `https://codebymike.net`). No se puede verificar desde
      fuera: GitHub difiere la validación del `redirect_uri` hasta después del
      login, así que la comprobación es entrar a `/admin`.
- [ ] **Passkeys**: volver a registrarlas en `.net`. El `rpID` de WebAuthn es el
      host, así que el autenticador no ofrece las del `.tech`. La puerta de
      GitHub sigue funcionando mientras tanto.
- [x] **Repuntar los jobs de cron-job.org** a
      `https://codebymike.net/api/cron/*`. Dejó de ser opcional el 7 sep: al
      vencer el `.tech` su registrador retiró los NS (una consulta pública ya no
      devuelve ningún NS del dominio), los dos jobs empezaron a fallar por DNS y
      el scheduler los deshabilitó solo. La bitácora lo fecha: ni `uptime-check`
      ni `security-rollup` vuelven a aparecer en `cron_runs` después de las
      05:00 UTC del 7 sep (00:00 Bogotá), mientras los siete crons de
      `vercel.json` siguieron corriendo (esos van por la URL del despliegue, no
      por el dominio). Mientras siga así, el monitoreo baja de un sondeo cada
      5 min a uno diario y el micro-SIEM se queda sin auto-block por ráfaga, sin
      rollups, sin baseline y sin purga.

      Los dos jobs a editar, ambos `GET` con `Authorization: Bearer <CRON_SECRET>`:
      - `https://codebymike.net/api/cron/uptime-check` cada 5 min
      - `https://codebymike.net/api/cron/security-rollup` cada 15 min
        (`5,20,35,50 * * * *`)

      Los dos endpoints quedaron verificados contra `.net` con el secreto de
      producción el 7 sep: `200 {"ok":true,"monitors":9,"events":0}` y
      `200 {"ok":true,"candidates":1,...}`. El fallo estaba solo en la URL
      guardada en el scheduler, no en el sitio ni en `CRON_SECRET`.

      **Hecho el 7 sep**: las dos URLs repuntadas a `.net`, jobs habilitados de
      nuevo, header `Authorization` confirmado intacto en los dos (el valor
      guardado coincide con `CRON_SECRET`) y el método sigue en `GET` con zona
      America/Bogota. El scheduler ya muestra próxima ejecución para ambos.

- [x] **`sena-recordatorio` no estaba dado de alta en ninguna parte.** Lo
      destapó el detector de silencio antes incluso de estar desplegado: el
      catálogo lo declaraba diario desde cron-job.org, pero no existía como job
      allí (solo había dos), no estaba en `vercel.json` y no tenía ni una fila en
      `cron_runs`. Nunca corrió, y por eso ninguna de las 0 suscripciones activas
      había fallado todavía: el fallo estaba armado para el día que se creara la
      primera.

      **Resuelto el 7 sep**: job dado de alta en cron-job.org, diario a las 07:00
      America/Bogota (12:00 UTC, sin choque con los crons de Vercel, que caen
      entre las 03:00 y las 09:00 UTC). Se creó clonando `security-rollup`, así
      que el header `Authorization` es literalmente el mismo valor ya probado.
      Endpoint verificado antes de agendarlo: 401 sin cabecera y
      `200 {"ok":true,"suscripciones":0,"avisados":0}` con ella.
- [ ] Repuntar la URL de eventos de **Wompi** a `.net`. El mismo vencimiento se
      llevó la red de seguridad que hacía esto opcional (`/api` estaba exento del
      redirect para que un 308 no degradara un POST firmado): ahora un webhook
      que siga apuntando al `.tech` no llega a ninguna parte.
- [ ] **Search Console / Bing**: alta de `codebymike.net` y herramienta de
      *cambio de dirección* desde la propiedad `.tech` (depende de que el `.tech`
      siga vivo).
- [x] `mikerb95.vercel.app` servía una copia indexable del sitio: añadido a
      `HOSTS_A_REDIRIGIR`, redirige 308 desde el siguiente despliegue.
- [ ] Menor: ni `.net` ni `.tech` están en la lista de **HSTS preload**, pese a
      que la cabecera declara `preload`. Viene de antes del cambio de dominio.
- [x] Ajeno al dominio, detectado de paso: `tests/present-pin.test.ts` estaba
      en rojo porque `present-tablet` no estaba en `RESERVED_ROOT_SEGMENTS`.
      En verde al 6 oct 2026.

- [x] **`VERCEL_TOKEN` en GitHub Secrets.** Cargado el 18 sep 2026 con scope
      del team `codebymike`, y verificado contra la API de Vercel (200 en
      `/v2/user` y sobre el proyecto con el mismo `teamId` que usa el workflow).
      `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID` no hacen falta como secretos: van
      escritos en duro en `.github/workflows/ci.yml`.

      Queda una verificación que ningún push sano puede dar: el paso de rollback
      solo corre si el health check post-deploy falla dos de tres intentos.
      Hasta entonces, lo probado es la credencial, no el rollback completo.
- [x] **Cron `security-rollup` en cron-job.org** - `GET
      https://codebymike.net/api/cron/security-rollup` con header
      `Authorization: Bearer <CRON_SECRET>`, **cada 15 min** (`5,20,35,50 * * * *`).

      **Ya estaba dado de alta**: `cron_runs` lo registra corriendo cada 15 min
      desde que existe la bitácora (1 sep 2026), 521 ejecuciones sin un solo
      fallo, hasta que el vencimiento del `.tech` lo deshabilitó el 7 sep.
      Repuntarlo a `.net` es el punto de §2 de arriba, no un alta nueva.

      Se deja escrito por qué importa, que es lo que hace urgente ese repunte:
      es el único disparador de seis tareas del micro-SIEM (verificado por grep:
      nada más en el repo las ejecuta). Sin él quedan sin correr: el auto-block
      por **ráfaga** high/critical ≥ umbral, los rollups horarios/diarios que
      alimentan `/admin/security` y `/security`, la baseline sin la cual no hay
      detección de anomalías, las alertas push/email, y la purga (eventos > 90 d,
      buckets y bloqueos vencidos).

      Dos cosas que **no** se rompen, para no sobredimensionarlo: los honeypots
      sí se bloquean sin cron (inline en el middleware desde el 19 jul, que se
      añadió justo porque este cron nunca se dio de alta), y los TTL de bloqueo
      sí se respetan (`isBlocked` filtra por `gt(expiresAt, now)`) - la purga es
      higiene de tabla, no corrección funcional.

      Cada 15 min es seguro aunque los rollups sean horarios: `writeRollups`
      hace delete-then-insert por `(bucket, at)` sobre una hora ya cerrada
      (idempotente) y `persistAnomalies` solo devuelve las nuevas, así que no
      re-alerta. Ya no está en `vercel.json` (se removió por el límite de crons
      del plan), así que cron-job.org es el único disparador posible - y por eso
      un job deshabilitado allí apaga el micro-SIEM entero sin producir un solo
      error.

      Antes de agendarlo se puede probar el pipeline completo con el botón de
      disparo manual de `/admin/security` (el `PUT` del mismo endpoint, bajo
      sesión admin): si devuelve `{ok:true, anomalies:N}`, solo falta agendarlo.
- [x] **3 reglas custom del WAF** (detalle en `docs/plan-security-observability.md`,
      Fase 6): reglas del WAF de Vercel publicadas el 2026-09-27 por CLI (`vercel firewall`, proyecto
      `dev-portfolio`): (1) **Deny: scanner user agents**, bloqueo en el borde de las herramientas
      de ataque del clasificador (misma lista que `BAD_BOT_UA` de `classify.ts`, con variantes de
      mayúsculas porque el motor de regex de Vercel no admite `(?i)`); verificado en producción:
      sqlmap y Nikto reciben 403 con `x-vercel-mitigated: deny` y un navegador normal, 200.
      (2) **Rate limit: auth endpoints**, 30 peticiones/60 s por IP con respuesta 429 en los
      endpoints de login, restablecimiento e invitación del portal y de WebAuthn (llevaba más de
      una semana en modo registro sin un solo exceso). (3) **Log: exploit probe paths** se queda
      en modo registro A PROPÓSITO: registra ~5 peticiones al día, bloquearla no ahorraba casi
      nada, dejaba al sensor propio sin ver esos sondeos y su lista incluye `/wp-login.php`, que
      es un señuelo del sitio. Consecuencia aceptada de (1): esas herramientas ya no llegan al
      clasificador, así que la categoría "bot ofensivo" de `/security` cuenta menos. Límite del
      plan Hobby: 3 reglas, todas en uso.
- [ ] **Altas en Google Search Console y Bing Webmaster Tools.** La capa técnica
      de SEO (JSON-LD, sitemap, RSS, IndexNow, manifest, `hreflang`) está
      completa desde jul 2026; falta el alta manual que ningún código puede
      hacer. Incluye dar de alta también la versión en inglés.
- [ ] **App de ntfy en el celular** suscrita al topic. Las alertas se envían
      igual; sin suscripción no se ven.
- [x] Confirmar en el EDIT del job de uptime en cron-job.org que el header
      `Authorization` quedó guardado (si falta, el HISTORY muestra 401 en rojo).
      Quedó bien: 1570 ejecuciones anotadas en `cron_runs` entre el 1 y el 7 sep,
      todas HTTP 200. Al repuntar la URL hay que conservar ese header.

## 3. Verificaciones pendientes en producción

- [ ] Bóveda de credenciales: crear un servicio con secreto en
      `/admin/projects/[id]` y confirmar que cifra y revela correctamente.
- [ ] P&L: comprobar que un costo en COP suma bien al total en `/admin/costs`.
- [ ] Cobros de campo: hacer un cobro real de punta a punta (`/cobrar` → mensaje
      de WhatsApp → `/c/[code]` → pago → `/mis-pagos`).

## 4. Trabajo de código pendiente

### ✅ Tres e2e en rojo, resueltos (18 sep 2026)

Aparecieron el 14 sep al montar la suite del simulador de infra. **Escribí aquí
que eran heredados y era falso**: los tres eran regresiones de esta misma
semana. El error de método importa más que el bug, así que queda anotado.

**Por qué me equivoqué.** Comprobé el "baseline" levantando un worktree del
commit anterior y corriendo Playwright allí. Pero `playwright.config.ts` trae
`reuseExistingServer: !process.env.CI`, así que al encontrar el 4331 ocupado
reusó el dev server del árbol ACTUAL en vez de arrancar el del worktree: medí
dos veces el mismo código y concluí "ya fallaba antes". Rehecho con el puerto
libre, en `519da69` los 29 tests pasan. **Antes de culpar al pasado, comprobar
que el servidor del baseline es el del baseline** (`ss -ltnp | grep 4331`).

**1. El deck privado servido como archivo estático.** `/docs/presentacion`
llevaba `export const prerender = true`, añadido el 12 sep en `22c424a`. El
middleware sale en `if (context.isPrerendered) return next()` antes de tocar
ningún gate, y en producción la página ni siquiera pasa por él: es un archivo
que sirve el CDN. El deck de sustentación quedaba público para quien acertara
la URL. Arreglado quitando el prerender, con el porqué escrito en la página.
De las 51 páginas prerenderizadas del repo esa era la única privada.

**2. La demo leyendo la base real.** Esta era la buena, y no reproducía: 95
intentos en un día, en serie, en paralelo, con `request.get` y con navegación
real, todos limpios. Reprodujo 20 de 20 al recrear la condición que faltaba:
**editar un fuente mientras el dev server corre**, que es exactamente lo que
pasaba el 14 sep (otra sesión estaba tocando archivos mientras mi suite
corría). El mecanismo: `demoContext` era un `AsyncLocalStorage` de módulo, y al
re-evaluar `src/db/index.ts` cada copia trae su propia instancia, así que el
middleware abría el contexto en una y la página lo leía en otra. Sin store,
`activeDb()` cae a la base REAL. Sin un error, sin un aviso, con datos de
clientes de verdad pintados en el panel de demostración. Arreglado moviendo los
dos contextos (demo y respaldo del portal) a `globalThis`, que sobrevive a la
recarga. **Era un artefacto de desarrollo: en producción el módulo se evalúa una
vez y esto nunca pudo pasar.** Lo que arregla es que el aislamiento se pueda
verificar de verdad en dev, que es donde se comprueba.

`tests/contexto-recarga.test.ts` lo cubre sin navegador: simula la recarga con
`vi.resetModules()` y comprueba que el contexto abierto por una copia lo ve la
otra. Verificado que falla con el bug puesto.

**3. El botón de la demo en `/tools`.** Nunca volvió a fallar: solo cayó en las
corridas en paralelo del 14 sep, junto a otros tests de puerta que también
expiraron por carga del dev server. Queda una cosa que esa suite no puede ver:
`/tools` sí está prerenderizada, y su `demoAvailable` se evalúa en el BUILD, no
por request. Hoy funciona porque `TURSO_DEMO_URL` está dada de alta en
Production y Preview; si algún día se quita de una de las dos, el botón
desaparecerá en silencio y ningún test lo dirá.

> Estado al 18 sep 2026: los 55 e2e en verde en serie, 2070 unitarios y build
> completo.

### Simulador de costos de infra - lo que queda blando (17 sep 2026)

`/admin/infra` (Fase 46) está entregado y con precios contrastados contra las
páginas de tarifas de Vercel, Turso y Workspace el 17 sep. Quedan dos números
que no son firmes, y la página enseña la fecha de verificación de cada tarjeta
justo para que se note:

- [ ] **Workspace va convertido a 4.000 COP/USD.** Google cobra en pesos en
      Colombia (Starter 29.200, Standard 58.400, Plus 90.900 por usuario al mes
      con compromiso anual), así que esa columna en dólares se mueve con el
      dólar aunque la factura en pesos no. Se puede convertir con la tasa real
      de `app_settings` (`fx_COP_per_USD`), que la página ya lee para el total
      en pesos, en vez de con la de referencia del catálogo.
- [ ] **Los precios de Claude no se contrastaron en el navegador** (su tarjeta
      dice 12 sep, no 17). Salieron de la referencia oficial de modelos, no de
      abrir la página de precios como con los otros tres.
- [ ] Opcional: caso propio en `/tools` con su mock visual. Hoy el simulador
      entra como un detalle del caso 02 (Costos y P&L), que es la misma pregunta
      de negocio; un caso 08 pediría además su ilustración en `ToolMock.astro`.


### ✅ Portal en tiempo real - Fase A entregada (30 jul 2026)

El portal ya se actualiza solo. `src/lib/portal/live.ts` (digest sobre los
helpers existentes, cero SQL nuevo) + `GET /api/portal/live` (10/min por sesión,
`no-store`) + un único ciclo de 20 s en `PortalLayout` que emite
`CustomEvent('portal:live')`. Lo escuchan tres suscriptores compartiendo una
sola petición: campana, dashboard y hilo abierto. Pausa con la pestaña oculta,
backoff 20→300 s y fail-open silencioso. Detalle y decisiones en
`docs/plan-portal-tiempo-real.md`.

**Fase B entregada el 30 jul 2026**: migración `0024` aplicada a producción,
`recordActivity()` cableado en los 5 puntos que notifican, columna en `/portal`,
página `/portal/actividad` con filtro y paginación por cursor, `activityLastAt`
en el digest y `/admin/portal/actividad` para apagar entradas sin borrarlas.

- [ ] **Entradas de tipo `deploy`**: bloqueadas por el modelo - `ci_runs` no
      tiene `projectId` (es el CI de este repo, no el de los proyectos de
      clientes). Hace falta decidir entre añadir esa columna y que cada proyecto
      reporte su CI, o derivar "hay movimiento" de `monitors`, que sí lo tienen.
- [ ] (Sin fuente todavía, no es trabajo del feed.) **Documentos e incidentes en el feed**: no hay dónde cablearlos todavía
      porque ninguno de los dos notifica hoy (no existe endpoint de subida de
      documentos ni emisión de incidentes al cliente).
- [ ] e2e del anuncio en vivo (`aria-live`) - los specs nuevos de
      `e2e/portal.spec.ts` cubren el 401 y el digest sobre la base de demo, pero
      no se pudieron correr localmente (ver nota de puertos abajo).

> **Nota de entorno:** el e2e no corre en esta máquina por dos choques ajenos al
> código: el puerto 4331 (`playwright.config.ts`) lo ocupa un proceso del
> proyecto `github.com/eko`, y con `reuseExistingServer` Playwright lanza la
> suite contra ese servidor, que devuelve 404 a todo (fallan hasta los tests
> preexistentes). Además Astro no levanta un segundo `astro dev` si ya hay uno.
> Verificado a mano contra un dev server real: `/api/portal/live` → 401 sin
> sesión, `/portal` → 302, `/api/portal/health` → 200.

Los dos puntos de higiene del mismo plan ya están cubiertos:
- [x] Artículo en `/notes`: **"Dos logins en el mismo sitio, y ninguno conoce al
      otro"** (24 jul), sobre por qué el portal no reutiliza la auth del admin.
      Junto con "El clientId nunca viene de la URL" cubre las dos decisiones de
      diseño del portal que valía la pena contar.
- [x] **Monitor propio** (24 jul): endpoint público `/api/portal/health` que
      ejerce el join real de tres tablas del portal, más
      `scripts/register-portal-monitor.mjs` para darlo de alta. Ver el paso
      pendiente justo abajo.

### ✅ Alta del monitor del portal (24 jul 2026)

Dado de alta con `node scripts/register-portal-monitor.mjs` **después** de que
el endpoint estuviera desplegado - ese orden importa: al revés, el primer
chequeo habría dado 404 → caída → incidente y push a ntfy por un servicio sano.
Verificado que `https://codebymike.net/api/portal/health` responde 200 con el
`"ok":true` que el monitor espera.

Al hacerlo aparecieron **dos** monitores del portal: otra sesión ya había creado
uno apuntando a `/portal/login`. Se conservaron ambos con nombres distintos
porque cazan fallos distintos, y `/status` es público:

| id | Nombre | URL | Qué caza |
|---|---|---|---|
| 10 | `Portal (página de login)` | `/portal/login` | que esa página concreta renderice con su contenido |
| 11 | `Portal de clientes` | `/api/portal/health` | que la cadena de datos del portal funcione |

- [x] (6 oct 2026: `last_status = 'up'` en Turso.) Confirmar en `/status` que el id 11 pasa de `unknown` a verde tras el
      primer disparo del cron (~5 min).
- [x] Cifra de monitores sincronizada en `README.md`, `src/data/testing.ts`,
      `src/data/documentacion.ts` y `plan-testing-docs.md`. **Son 9 visibles**
      (10 filas menos el id 5, pausado).

### Monitor `ResidentialAccess` (id 5) - pausado, no borrado (24 jul 2026)

Llevaba en `down` desde el 20 jul con un incidente sin resolver. Comprobado a
mano: `https://residential-access.vercel.app` devuelve **HTTP 500**, así que el
monitor no daba un falso positivo - el servicio está realmente roto.

Se **pausó** (`paused=1`) en vez de borrarse: desaparece de `/status` (la página
filtra por monitor visible, así que su incidente abierto tampoco se muestra) y
conserva sus **6.447 chequeos y 6 incidentes** desde el 2 jul. El monitor está
atado al proyecto 5 del CRM, así que su historial es el registro de
disponibilidad de ese proyecto.

- [ ] Decidir si se borra la fila. El proyecto de Vercel se eliminó a
      propósito en sep 2026 (limpieza por cuota), así que ya no hay nada que
      retomar: la fila sigue en Turso con `paused=1` solo como historial.
      Borrarla es `delete from monitors where id=5`, que arrastra chequeos e
      incidentes por cascada (destructivo, decisión de Mike).

### ✅ Versión en inglés (cerrada; revisado el 6 oct 2026)

Esta sección llevaba desde jul 2026 describiendo el plan como si siguiera en
la Fase 1. El estado real (`docs/plan-i18n-en.md` y el código): Fases 0 a 5, 7,
8 y 9 entregadas, 22 rutas en `TRANSLATED_ROUTES`, las 21 notas con su versión
en inglés, columnas `_en` en la base, OG en inglés. La Fase 6 (`/docs`) se
descartó el 30 jul 2026. El artículo sobre los guardas ciegos al prefijo ya
está publicado ("Traducir un sitio sin abrirle una puerta trasera").

- [ ] Alta de la propiedad en inglés en Search Console y Bing (ver §2).

### Asistente del panel (`docs/plan-asistente.md`)

Todas las fases cerradas el 6 oct 2026, incluido el banco de casos con el
modelo real (`scripts/asistente-banco-casos.ts`) y su nota en `/notes`.
Queda:

- [ ] Decidir si completar un hito visible desde el asistente debe avisar al
      cliente (hoy sí, igual que desde el panel, y la tarjeta lo dice).
- [x] Asesor público: el resumen queda como propuesta en borrador en Plano
      con aviso por ntfy al tocar "Enviarle esto a Mike" (6 oct 2026).
- [ ] El temario de la capacitación se escribió para 4 h; ahora son 8.
      Borrador de 8 módulos listo en `docs/plan-capacitacion.md` ("Temario
      de 8 h"), sin aplicar: falta que Mike lo revise y lo pegue en el panel.

### Skill del micro-SIEM para otros proyectos (`docs/plan-skill-micro-siem.md`, 28 dic 2026)

Hecho: el motor de este sitio corregido, su versión portable en JavaScript y la
recepción de avisos "solo aviso" de otros proyectos. Falta:

- [ ] Aplicar la migración `0052` (un índice en `security_rollups`) en las dos
      bases Turso. Sin ella todo funciona, solo se leen más filas.
- [ ] Aplicar la migración `0053` (dos tablas) en las dos bases. Sin ella no se
      puede generar la clave de un proyecto ni recibir avisos; el resto del panel
      abre igual.
- [ ] Motores de Python y Java, los demás adaptadores, la skill, el nivel "con
      detalle", una semana de piloto y el artículo.
- [ ] Decisión de Mike: precio y tiempo de respuesta del soporte.
- [ ] Hacia finales de enero de 2027: revisar los umbrales de anomalías con un
      mes de tráfico real (se eligieron con una semana).

### SIEM multiproyecto (`docs/plan-siem-multiproyecto.md`)

Fases 0 y 1 hechas (la 1 es el `waitUntil` del sensor, 6 oct 2026), y la
recepción firmada con alta de proyectos, en su nivel "solo aviso" (28 dic 2026).
Lo que falta se sigue en el apartado de arriba, salvo la lista de bloqueo
compartida (RF-611).

### ✅ Tests que fallaban por reloj (6 oct 2026)

`tests/latency.test.ts` («supera el techo de 50 términos…») y
`tests/portal-isolation.test.ts` («bloquea la cuenta tras 10 intentos
fallidos», once scrypt seguidos) rozaban los 5 s por defecto con la suite en
paralelo. Los dos llevan ahora timeout explícito de 30 s. `npm test`: 170
archivos, 2756 tests en verde.

### ✅ Errores de `astro check` heredados (corregidos en el PR #5, en `main` desde el 8 oct)

22 errores al 6 oct 2026, ninguno nuevo de esta revisión: 12 en
`scripts/asistente-prueba-panel.ts`, 5 en `tests/indexnow.test.ts`, y uno en
`src/pages/api/payments/webhook.ts`, `src/pages/docs/presentacion.astro`,
`src/pages/en/notes/[slug].astro`, `tests/canonical-redirect.test.ts` y
`tests/presentacion-guion.test.ts`. No rompen el build (Vite no tipa), pero
esconden los errores nuevos entre los viejos.

- [x] Limpiados en el PR #5 (0 errores) y `astro check` pasa a ser paso del
      CI. Al entrar en el CI atrapó uno más que venía de `main`: un `as` de
      TypeScript en un `<script define:vars>` de `/portal/cuenta` que tumbaba
      todo el JavaScript de la página. También corregido en #5.

### E2E en rojo en `main` (6 oct 2026)

Las últimas cuatro corridas del CI de `main` fallan en el job E2E.

- [ ] `e2e/public.spec.ts` › "/lab publica datos reales del laboratorio": falla
      en `main` y en el PR #5, así que no viene de ese PR.
- [ ] `e2e/cotizador-hero.spec.ts` › "un estimado con precio…": intermitente,
      un 502 del asesor en el primer intento que pasa en el reintento.

### `@auth/core` con un aviso crítico sin parche aplicable

`npm audit` lo marca crítico (GHSA-7rqj-j65f-68wh), pero solo afecta al
proveedor de email/magic link, que este sitio no usa. La versión parcheada
(0.41.x) queda fuera del peer de `auth-astro@4.2.0`, y `legacy-peer-deps=true`
en `.npmrc` escondería el choque.

- [ ] Actualizar cuando `auth-astro` acepte `@auth/core` 0.41. No forzarlo.
      Revisado el 28 oct 2026: `auth-astro` sigue en 4.2.0 con peer
      `@auth/core ^0.37.3`. Cuando se pueda subir, quitar también el parche de
      `issuer` de `auth.config.ts`, que existe solo por la 0.37. Es el hallazgo
      7 de la auditoría del 20 oct (ver abajo).

### Auditoría de las superficies públicas (20 oct 2026): lo que sigue abierto

Ocho hallazgos, ninguno crítico. Cerrados el mismo 20 oct: **SSRF del
analizador público** (`fetchPublico`, RNF-34), **carrera del PIN de Cotiza**
(intento reservado antes de verificar, RF-220) y **honeypot disparable desde
otra web** (RF-607). Cerrados el 28 oct (detalle en `documentacion.ts` y en
`docs/wiki/08-seguridad-micro-siem.md`):

- [x] **`/decks/<id>.html` sin control de acceso** (RF-208): exige sesión
      admin, el id de una presentación viva de ese deck o un recurso visible
      del banco de capacitación. Queda sin probar de punta a punta con un deck
      real (en e2e no hay Blob); la regla tiene tests unitarios.
- [x] **Historial del asesor falsificable** (RF-212): respuestas firmadas; lo
      que llega sin firma se guarda con la marca `[No verificado]`.
- [x] **Menores**: login del portal con intento atómico antes de verificar y
      bloqueo igual para correos inexistentes (RF-801); `/api/portal/demo` ya
      no pisa una sesión real (RF-810); el guardia de impersonación de
      `mock/pay` usa la ruta canónica y `mock/pay.ts` rechaza la sesión
      impersonada (RF-806).

Lo que sigue abierto:

- [ ] **`/mis-pagos` confirma si un teléfono tiene cobros** (RF-307). El
      comentario que decía lo contrario ya se corrigió; quitar la consulta solo
      por número (y dejar únicamente el link firmado) es decisión de Mike.
- [ ] **`SUSTENTACION_PASSWORD` sigue en producción**: abre
      `/admin/sustentacion` sin GitHub. Acción manual: quitarla de Vercel si la
      sustentación ya pasó.
- [ ] **`@auth/core` 0.37.4** con avisos: ver la sección anterior.

### Rendimiento de la portada en celular (20-21 oct 2026)

Medido con Playwright (Pixel 7, CPU x4, GPU real): el hilo principal está al
95-99 % en reposo porque cualquier animación visible obliga a Chrome a rehacer
las capas de toda la página. Ya se pausan las animaciones fuera de vista (sin
bajar ese porcentaje).

- [ ] Decidir `content-visibility: auto` en las secciones bajo el hero: probado
      inyectándolo en producción, baja a 77-82 %. Riesgo: el pipeline fijado de
      ScrollTrigger calcula con alturas estimadas.
- [ ] Decidir si los fantasmas de octubre se quitan en celular (solos ocupan el
      hilo en el hero). Se apagan solos el 1 nov.

### IA del Plano y del hero contra la API real (6 oct 2026)

- [x] **Cotizador del hero** (RF-037): probado con el modelo real
      (`scripts/asesor-prueba-portada.ts`); destapó voseo, preguntas donde no
      tocaban y texto previo al cálculo, corregidos. Ver
      `docs/plan-asistente.md`.
- [x] **Plano, del chat al plano**: corrió de verdad siete veces dentro del
      banco de casos del asistente (`scripts/asistente-banco-casos.ts`), de una
      panadería a un cliente en inglés en USD.
- [ ] **Plano, el cliente difícil** (la revisión con IA): sigue sin corrida
      real.
- [ ] **Plano**: revisión de las cláusulas por un abogado y versión en inglés.
      Detalle en `docs/plan-plano.md`.

### LAB - Fase 5: load testing con k6 ✅ (18 sep 2026)

Cerrada. Tabla `load_test_runs` (migración 0033, en las dos bases), parser puro
con 21 tests sobre corridas reales, ingesta `kind:'load_test'`,
`/admin/lab/load`, `load-test.yml` y tarjeta pública en `/lab`. El bloqueo que
esta lista atribuía a `VERCEL_TOKEN` era en realidad de diseño: un preview de
Vercel lee Turso y el guardarraíl de k6 exige base local, así que la carga corre
contra un servidor efímero levantado en el runner. Detalle en
`docs/plan-lab-fases-pendientes.md`.

Queda una verificación que solo da una corrida real: disparar `load-test.yml`
desde Actions y confirmar tiempos de arranque del servidor efímero en el runner.
Los scripts y la ingesta sí se probaron de punta a punta en local.

### Panel de briefings - Fases 2 a 5

La Fase 1 (checklist de ítems, soft delete, timeline de actividad) se entregó el
6 jul. Faltan, en el orden de valor acordado en `docs/plan-briefings.md`:

- **Fase 3** - link público `/briefing/[token]` con aprobación firmada
  (nombre + email + timestamp), comentarios del cliente y versionado.
- **Fase 2** - kanban, filtros y prioridad en el panel.
- **Fase 4** - intake público y conversión de briefing a proyecto.
- **Fase 5** - recordatorios por cron y funnel de conversión.

> Nota: parte de lo que la Fase 3 imaginaba como "portal del cliente" ya existe
> de otra forma (`/portal`, con cuentas reales) así que conviene releer el plan
> antes de implementarlo y decidir qué se comparte con el portal y qué sigue
> siendo un link público sin sesión.

### Paleta vieja `zinc-*` en seis páginas del panel

No es la mejora menor que parecía: al 6 oct 2026 quedan ~200 clases `zinc-*` en
`src/pages/admin/projects/[id].astro` y también en `aprendizaje.astro` (131),
`education.astro` (96), `briefings.astro` (65), `certifications.astro` (49) y
`backup.astro` (13). Las páginas ya migradas no se pasaron con un reemplazo
mecánico (la escala `ink-*` no es 1:1 con `zinc-*`): `projects/index.astro` se
rediseñó a mano con `glass`, tipografía mono y botones cian. Hacerlo bien es
rediseño con capturas por página, no un `sed`.

- [ ] Migrar página por página, con captura antes y después.

---

## 5. Cómo retomar (entorno)

- **Node ≥22.12.** El shell por defecto puede traer v20, que rompe Astro:
  ```sh
  source ~/.nvm/nvm.sh && nvm use 22
  ```
- Build / dev: `npm run build` · `npm run dev` (localhost:4321).
- Migraciones (solo aditivas):
  ```sh
  export $(grep -E '^TURSO_' .env | xargs) && npx drizzle-kit generate   # y luego migrate
  ```
- Antes de depurar algo raro en dev (sobre todo el aislamiento de la demo),
  revisar `ps aux` por sesiones de agente concurrentes sobre este mismo checkout
  y reiniciar `astro dev` desde cero: el HMR no es fiable para verificar
  aislamiento.

## 6. Lo ya resuelto (resumen, sin detalle)

Panel de control completo (costos y P&L multi-moneda, bóveda AES-256-GCM,
seguimiento comercial, backups) · monitoreo propio con 8 monitores y alertas
push · micro-SIEM completo (clasificador, rate limit durable, blocklist con
escalado, anomalías por z-score, vitrina pública) · LAB Fases 0–4, 6 y 7
(CI/CD con rollback, pagos idempotentes, chaos, SLOs, SAST, DAST, a11y,
mutation testing y contratos) · demo read-only del panel · portal de clientes
Fases 0–7 · cobros de campo por WhatsApp · suite e2e con Playwright en CI ·
documentación pública en `/docs` (requisitos, UML, kanban, testing, V&V,
pipeline en vivo, diagramas BPMN con versión imprimible) · landing comercial
`/paginas-web` · infraestructura de internacionalización con `/en` y 7 páginas
de marca traducidas · optimización de las consultas de latencia de `/status`
(índices compuestos en `monitor_checks` y `ci_runs`, lectura por lotes que
respeta el techo de 50 ramas por compound SELECT de Turso) · etapas 9 a 11 del
roadmap (`/changelog`, `/architecture` como tour guiado, briefing semanal) ·
sensor del micro-SIEM con `waitUntil` de `@vercel/functions` (6 oct 2026: antes
la escritura del evento quedaba suelta y Vercel podía congelar la función antes
de llegar a Turso, perdiendo eventos justo en los picos; cubierto por
`tests/security-sensor.test.ts`).

El historial narrado de cada iteración vive en
`src/data/iteraciones-portfolio.ts` y se ve en `/docs/kanban`.
