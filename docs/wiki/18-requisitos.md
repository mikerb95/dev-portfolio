# 18 · Requisitos (índice completo)

> **Foto del 31 dic 2026.** La fuente de verdad es
> [`src/data/documentacion.ts`](../../src/data/documentacion.ts), que también
> alimenta `/docs/requerimientos-funcionales` y `/docs/requerimientos-no-funcionales`.
> Allí cada requisito trae además `descripcion`, `verificacion` (cómo se
> comprueba), `notas` y `relacionados`. Si esta tabla y el archivo discrepan,
> manda el archivo.
>
> Totales en la foto: **190 implementados, 6 parciales, 3 planeados** (199 en total).

**Cómo leer los IDs.** Los RF se numeran por módulo: `RF-0xx` sitio público,
`RF-1xx` autenticación, `RF-2xx` CRM y comercial, `RF-3xx` finanzas, `RF-4xx`
observabilidad, `RF-5xx` LAB, `RF-6xx` seguridad, `RF-7xx` sistema y
documentación, `RF-8xx` portal de clientes. Los RNF van numerados en orden de
alta (`RNF-01`…`RNF-35`) y agrupados por característica ISO 25010.

**Regla al añadir un feature** (CLAUDE.md §"Al añadir una feature grande"): el
requisito entra en `documentacion.ts` como `planeado` y se promueve a
`implementado` al entregarlo, con `origen` y `verificacion`. Un feature que no
está ahí, para efectos de la sustentación, no existe.

Para regenerar esta tabla, ver el script descrito en
[16 · Desarrollo y operación](16-desarrollo-y-operacion.md#regenerar-el-índice-de-requisitos).

## Requisitos funcionales (RF)

### Sitio público

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-001 | Listado de proyectos | implementado | alta | src/pages/index.astro, src/components/home/ProyectosIndice.astro |
| RF-002 | Detalle de proyecto | implementado | alta | src/pages/projects/[slug].astro |
| RF-003 | Formulario de contacto | implementado | alta | src/pages/api/contact.ts |
| RF-004 | Página de estado del sistema | implementado | alta | src/pages/status, src/pages/api/status |
| RF-005 | Vitrina de herramientas y notas | implementado | media | src/pages/tools, src/pages/notes |
| RF-006 | Certificaciones y evolución académica | implementado | media | src/pages/certifications, EvolutionTimeline.astro |
| RF-007 | SEO técnico | implementado | media | src/pages/rss.xml, scripts/indexnow |
| RF-008 | Demo read-only del panel admin | implementado | baja | src/pages/demo.astro, src/lib/demo.ts, AsyncLocalStorage en src/db/index.ts |
| RF-009 | Descarga de CV con verificación de dispositivo | implementado | media | src/pages/api/cv, cv_downloads |
| RF-010 | Rutas de aprendizaje con progreso persistente | implementado | baja | src/lib/education-paths.ts, education_lab_progress |
| RF-011 | Landing comercial de diseño web | implementado | media | src/pages/paginas-web.astro; los precios salen de src/data/tarifario.ts (desde el 1 oct 2026), el mismo que usa el cotizador (RF-211) |
| RF-012 | Agenda directa de reunión | implementado | baja | src/pages/contact.astro |
| RF-013 | Versión en inglés del sitio público | implementado | media | src/i18n/ (config, routing, format, localize, bilingual, es, en), src/pages/en/, src/content/notes/{es,en}/, src/lib/notes.ts, src/middleware.ts |
| RF-014 | Sugerencia de idioma no intrusiva | implementado | baja | src/components/LanguageSuggestModal.astro |
| RF-015 | Landing comercial de capacitación en IA | implementado | media | src/pages/capacitacion-ia.astro, training_programs (isPublic), src/lib/capacitacion/repo.ts |
| RF-016 | Banco público de recursos de capacitación | implementado | media | src/pages/capacitacion/, src/lib/capacitacion/{repo,markdown,tipos}.ts, training_resources |
| RF-017 | Acceso por código de grupo al material restringido | implementado | media | src/lib/capacitacion/{access,pase}.ts, src/pages/api/capacitacion/acceso.ts, training_access_codes, TRAINING_ACCESS_SECRET |
| RF-018 | Evaluación pre/post de una capacitación | planeado | media | docs/plan-capacitacion.md (Fase 2); reutilizaría training_access_codes como identificador de cohorte. |
| RF-019 | Catálogo público de automatizaciones | implementado | media | src/pages/automatizaciones.astro, src/data/automatizaciones.ts, cron_runs |
| RF-020 | Analizador público de sitios (/lab/site-check) | implementado | media | src/lib/diagnostics.ts (la batería, sin dependencias externas: fetch + node:tls + node:dns), src/pages/api/lab/site-check.ts (endpoint público), src/pages/lab/site-check/index.astro y su cascarón en src/pages/en/ |
| RF-021 | Laboratorio de fingerprinting con salas efímeras | implementado | media | src/lib/fingerprint.ts (salas y registro), src/pages/api/lab/fp/, src/pages/lab/fingerprint/ y su cascarón en src/pages/en/, tablas fp_rooms y fp_devices |
| RF-022 | Portada interactiva con motion propio | implementado | media | src/pages/index.astro, src/components/home/ (ProyectosIndice, ProcesoPipeline, ExpertiseVivo, LabHuella), src/lib/motion/ (camara, isolineas, portadas, portadas-gl, pipeline, expertise, huella, huella-gl, glsl, efectos), src/styles/portada.css |
| RF-023 | /engineering con motion: la página se mide delante del visitante | implementado | media | src/pages/engineering.astro, src/components/engineering/InstrumentoVisita.astro, src/lib/motion/ (medicion, instrumento, engineering, landing, efectos), src/components/CardPopover.astro, src/lib/presentacion/puntero.ts (desplazamientoPanel) |
| RF-024 | /security con motion: la defensa se ve ocurrir | implementado | media | src/pages/security.astro, src/components/security/ (FiltroCapas, HallazgosCommits, ControlesVivos), src/lib/motion/ (filtro, filtro-lienzo, security, landing, efectos), src/lib/security/vitrina.ts, src/data/hallazgos-seguridad.ts |
| RF-025 | /tools con motion: las herramientas trabajan delante del visitante | implementado | media | src/pages/tools.astro, src/components/tools/ (CircuitoOperacion, EscenaCaso), src/lib/motion/ (circuito, circuito-vivo, tools-escenas, tools-datos, landing), src/lib/crypto.ts (encryptWith, decryptWith) |
| RF-026 | /lab con motion: cada experimento se ve ocurrir | implementado | media | src/pages/lab/index.astro, src/components/lab/ (BancoEnsayo, PistaPipeline, CicloHallazgos, EscaleraCarga), src/lib/motion/ (ensayo, ensayo-vivo, pista, lab-datos, lab, efectos) |
| RF-027 | /notes con motion: las decisiones se ven tomar | implementado | media | src/pages/notes/index.astro, src/pages/notes/[slug].astro, src/components/notes/ (FichaDecision, BitacoraNotas, DecisionCorta), src/lib/notes-meta.ts, src/lib/notes.ts (notaVista), src/lib/motion/ (notas, ficha-viva, bitacora, lectura, portadas-gl), campo decision en src/content.config.ts |
| RF-028 | /log con motion: las horas de trabajo se ven sumar | implementado | media | src/pages/log.astro, src/components/log/ (RelojSesiones, BitacoraCommits), src/lib/actividad.ts (reglas compartidas con el endpoint), src/lib/motion/ (reloj, reloj-lienzo, log, log-datos, landing), src/pages/api/github/activity.ts |
| RF-029 | /automatizaciones con motion: el silencio se ve | implementado | media | src/pages/automatizaciones.astro, src/components/automatizaciones/ (Partitura, DisparadoresCI, EscenaAutomatismo), src/lib/motion/ (partitura, partitura-viva, disparos, automatizaciones, automatizaciones-escenas), etapas e id de escena en src/data/automatizaciones.ts |
| RF-030 | /lab/fingerprint con motion: la huella se ve leer y reconocer | implementado | media | src/pages/lab/fingerprint/index.astro, src/pages/lab/fingerprint/[room]/board.astro, src/components/HuellaVisor.astro (marco compartido con la portada), src/components/lab/HuellaCrestas.astro, src/lib/motion/ (fingerprint-sala, fingerprint-entrada, fingerprint-svg, fingerprint-defensas), collectBasicSignals en src/lib/fingerprint-client.ts |
| RF-031 | Fantasmas de Halloween en la portada | implementado | baja | src/components/Fantasmas.astro, src/lib/temporada.ts, src/layouts/BaseLayout.astro (solo en la portada, en los dos idiomas) |
| RF-032 | /ep con motion: la etapa productiva como una cinta de 180 días | implementado | media | src/pages/ep.astro, src/components/ep/ (CintaEtapa, BandejaInstructor, CarpetaCierre), src/lib/motion/ (cinta-ep, ep, ep-datos) |
| RF-033 | /contact con motion sobre el diseño existente | implementado | baja | src/pages/contact.astro (solo atributos data-*), src/lib/motion/contacto.ts |
| RF-034 | Changelog público (/changelog) | implementado | baja | src/lib/changelog.ts (puro), src/lib/changelog-github.ts, src/pages/changelog.astro, src/pages/en/changelog.astro, src/components/changelog/Fila.astro |
| RF-035 | /architecture renovada: el índice narrativo del sitio | implementado | baja | src/pages/architecture.astro, src/pages/en/architecture.astro, bloque architecture de src/i18n/es.ts y en.ts |
| RF-036 | /architecture con motion: trazador de peticiones | implementado | baja | src/components/architecture/TrazadorPeticiones.astro, src/lib/motion/trazado.ts (guion, solo servidor), src/lib/motion/trazado-html.ts (marcado compartido), src/lib/motion/arquitectura.ts (motion), src/pages/architecture.astro, bloque architecture.trazador de src/i18n/es.ts y en.ts |
| RF-037 | Hero que vende, con cotizador de IA | implementado | alta | src/pages/index.astro (hero y script del cotizador), src/styles/portada.css, src/lib/asesor/prompt.ts (página "inicio"), src/lib/asesor/traspaso.ts (puro, isomorfo), src/components/WhatsappFab.astro (oyente del traspaso), src/data/trabajos-reales.ts (clientes compartidos con /paginas-web), fuente @fontsource-variable/archivo, bloques home.hero y home.cotizador de src/i18n/es.ts y en.ts |
| RF-038 | Titular rotativo por servicios | implementado | alta | src/pages/index.astro (marcado y script del hero), src/lib/hero-servicios.ts (cuadros con cifras del tarifario, puro), src/lib/motion/rotacion.ts (reloj con pausas acumuladas, puro), src/styles/portada.css, APP_NATIVA_SEMANAS en src/data/tarifario.ts, bloque home.hero de src/i18n/es.ts y en.ts, src/lib/asesor/conocimiento.ts (el asesor recibe los cinco cuadros) |
| RF-039 | Visibilidad en asistentes de IA (AEO) | implementado | media | src/lib/aeo/ (agentes.ts lista única de agentes y asistentes, robots.ts, llms.ts, jsonld.ts, conteo.ts, resumen.ts), src/pages/robots.txt.ts, src/pages/llms.txt.ts, src/pages/llms-full.txt.ts, src/pages/api/aeo/referido.ts, src/components/ReferidoIA.astro, src/pages/admin/aeo.astro, tabla aeo_diario (drizzle/0049) |
| RF-040 | Vigía de la agenda del instructor de etapa productiva | implementado | alta | src/lib/ep-agenda.ts (puro: lectura de Bookings, citas libres, cadencia, comparación entre consultas, resumen semanal, resumen de vigilancia), src/lib/ep-agenda-db.ts, src/pages/api/cron/ep-agenda.ts, src/pages/api/ep-agenda.ts, src/components/ep/AgendaInstructor.astro, workers/ep-agenda-vigia (Worker de cada minuto), ep_agenda_episodios, topic de los aprendices fijo en AVISO_APRENDICES |
| RF-041 | Marcas para las que he trabajado: franja de logos en la portada | implementado | media | src/components/home/MarcasFranja.astro, src/lib/marcas-logos.ts (tamaño óptico), src/data/marcas.ts, public/assets/marcas/, textos en home.marcas de src/i18n/es.ts y en.ts |
| RF-042 | Qué te resuelvo: servicios en el idioma del cliente en la portada | implementado | alta | src/lib/servicios-portada.ts (reutiliza valoresTarifario y destinosServicio de src/lib/hero-servicios.ts, MARCAS y tamOptico de la franja), marcado en src/pages/index.astro (#bento), textos en home.resuelvo de src/i18n/es.ts y en.ts |
| RF-043 | Modo claro ("neón sobre blanco") | parcial | media | src/styles/global.css (bloque :root[data-tema="claro"] y variables --rgb-*), src/lib/tema.ts (puro), src/components/TemaScript.astro (script en línea del head), src/components/TemaBoton.astro, prop temaClaro de BaseLayout y Navbar, uniform uClaro en src/lib/motion/isolineas.ts, huella-gl.ts y portadas-gl.ts, paleta() para canvas 2D y GSAP, src/lib/mermaid-tema.ts, tintaClara en src/data/marcas.ts |
| RF-044 | Página de apoyo para la hackatón def/acc (/hackaton) | implementado | media | src/pages/hackaton.astro, src/data/hackaton.ts |
| RF-045 | Cronograma de la hackatón con la hora de Bogotá | implementado | media | src/lib/hackaton/reloj.ts (módulo puro), src/lib/hackaton/cliente.ts (tic), HORARIO_OFICIAL y BLOQUES_EQUIPO de src/data/hackaton.ts |
| RF-046 | Reparto de frentes del equipo por horas | implementado | media | src/lib/hackaton/reparto.ts (función pura), operación "repartir" de src/lib/hackaton/tablero.ts |
| RF-047 | Checklist compartida del equipo con progreso | implementado | media | src/lib/hackaton/tablero.ts (reductor puro e isomorfo), src/lib/hackaton/validacion.ts (zod), src/lib/hackaton/store.ts, src/lib/hackaton/acceso.ts, GET/POST /api/hackaton/tablero, POST /api/admin/hackaton/enlace, tablas hackaton_tableros y hackaton_tokens (migración 0051) |
| RF-048 | Ayuda en las páginas públicas y en los enlaces de cliente | implementado | media | src/data/ayuda/publico.ts, publico-es.ts, publico-en.ts, cliente.ts y ep.ts, src/components/ayuda/PistaPublica.astro, PistaCliente.astro y PistaEp.astro, src/lib/motion/notacion.ts, src/components/docs/NotacionViva.astro |

### Autenticación y sesiones

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-101 | Login con GitHub OAuth | implementado | alta | auth.config.ts, src/lib/auth.ts |
| RF-102 | Protección de rutas /admin | implementado | alta | src/middleware.ts, src/lib/security/paths.ts (withoutTrailingSlash) |
| RF-103 | Gestión de dispositivos/sesiones | implementado | media | src/pages/admin/sessions.astro, admin_sessions, src/lib/device-sessions.ts (recordSession, sesionVigente), src/lib/auth-cookies.ts, src/lib/auth.ts (SESION_ADMIN_DIAS), src/pages/login.astro, src/middleware.ts |
| RF-104 | Cierre de sesión | implementado | media | src/pages/api/auth |

### CRM (proyectos, clientes, seguimiento)

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-201 | Gestión de proyectos | implementado | alta | src/pages/admin/projects, projects |
| RF-202 | Gestión de clientes | implementado | alta | src/pages/admin/clients.astro, clients |
| RF-203 | Bandeja de mensajes | implementado | alta | src/pages/admin/messages.astro, messages |
| RF-204 | Seguimiento comercial (interacciones) | implementado | alta | src/pages/admin/seguimiento.astro, interactions |
| RF-205 | Briefings de cliente | implementado | media | src/pages/admin/briefings, briefings, briefing_items |
| RF-206 | Contactos por proyecto | implementado | baja | project_contacts |
| RF-207 | Decisiones de arquitectura (ADRs) | implementado | media | project_adrs |
| RF-208 | Presentaciones proyectadas con público en sincronía | implementado | media | src/lib/present/*, src/pages/admin/presentaciones, src/pages/present/[sessionId], src/pages/remote/[sessionId], src/pages/[pin], decks/deck_slides |
| RF-209 | Gestión del módulo de capacitación | implementado | media | src/pages/admin/capacitacion/, src/pages/api/admin/capacitacion/, training_programs, training_resources, training_access_codes |
| RF-210 | Asistente del panel | implementado | media | docs/plan-asistente.md. Fase 2 (6 oct 2026, terminal, solo consulta): agents/asistente/ (npm run asistente) y las consultas de src/lib/asistente/herramientas/, con el analista de RF-613 como subagente sin bloqueo. Fases 4 y 7 (6 oct 2026): tres consultas nuevas (pagos_recibidos, vencimientos, buscar_en_panel); la escritura crear_cuenta_cobro en src/lib/asistente/escrituras/ (prepara con computeCuentaCobro y validateCuentaCobro, crea con createCuentaCobro, siempre en borrador); el motor del panel src/lib/asistente/motor-api.ts sobre el bucle del analista (lib/analista/bucle.ts), generalizado para varias escrituras con aprobación; conversaciones en asistente_conversaciones (migración 0044) y rutas /api/admin/asistente y /api/admin/asistente/decision. Fase 5 (6 oct 2026): cuatro escrituras más en src/lib/asistente/escrituras/ (actualizar_proyecto, actualizar_hito, registrar_seguimiento, marcar_mensaje_leido) con una tarjeta común de antes y después (escrituras/cambio.ts); la regla de hitos que avisa al cliente pasó a src/lib/portal/hitos.ts, compartida con PATCH /api/admin/portal/hitos. |
| RF-211 | Cotizador para toda la oferta | implementado | media | docs/plan-asistente.md (Capacidad 1). Fase 1 entregada el 1 oct 2026: src/data/tarifario.ts, src/lib/asistente/calculo-cotizacion.ts, guardia.ts y limpieza.ts (tests/asistente-*.test.ts). Fase 3 (6 oct 2026): la escritura crear_propuesta en src/lib/asistente/escrituras/propuesta.ts, sobre crearPropuesta, la lectura del chat y armarPropuesta de src/lib/plano/. Decisión de Mike del 6 oct 2026: en vez del subagente cotizador y el briefing que proponía el plan, un solo lugar para cotizar. |
| RF-212 | Asesor público con IA en la burbuja de WhatsApp | implementado | media | src/components/WhatsappFab.astro, src/lib/asesor/ (conocimiento, herramientas, bucle, prompt, costo, presupuesto, motor), src/pages/api/asesor.ts, isAsesorPath en src/lib/security/paths.ts y src/middleware.ts. Plan: docs/plan-asistente.md (Capacidad 3 y Fase 8). |
| RF-213 | Asesor en vivo: Mike entra a la conversación | implementado | media | src/lib/asesor/vivo.ts (puro) y vivo-db.ts, src/pages/api/asesor.ts, src/pages/api/asesor/conversacion.ts, src/pages/admin/asesor/ y src/pages/api/admin/asesor/[id].ts, src/components/WhatsappFab.astro; tablas asesor_conversaciones y asesor_mensajes (migraciones 0039 y 0040). Plan: docs/plan-asistente.md, "Asesor en vivo". |
| RF-214 | Plano: constructor de propuestas a la medida | implementado | alta | src/pages/admin/plano/, src/components/plano/constructor.ts, src/lib/plano/ (propuesta, incertidumbre, encaje, diff, pdf, db), src/data/plano.ts, src/data/clausulas.ts, propuestas, propuesta_versiones |
| RF-215 | Reglas de pago por monto, cuotas con recargo y fechas hábiles | implementado | alta | src/lib/plano/pagos.ts, src/lib/plano/fechas.ts, src/data/plano.ts, src/pages/admin/plano/ajustes.astro, app_settings (plano_reglas) |
| RF-216 | Del chat al plano y el cliente difícil (IA) | implementado | media | src/lib/plano/ia/ (motor, chat, revision), src/pages/api/admin/plano/[id]/ia.ts |
| RF-217 | Propuesta viva para el cliente | implementado | alta | src/pages/propuesta/[token].astro, src/components/plano/vista-render.ts, src/lib/plano/publico.ts, src/lib/plano/aceptacion.ts, src/pages/api/propuesta/[token]/ |
| RF-218 | De sí a proyecto y calibración de la tabla | implementado | media | src/lib/plano/conversion.ts, src/lib/plano/aprende.ts, src/pages/api/payments/webhook.ts, src/pages/api/admin/plano/[id]/horas.ts, propuesta_horas |
| RF-219 | Dashboard con caja para preguntar y buscar | implementado | media | src/components/admin/AsistenteCaja.astro, asistente-cliente.ts y buscador-cliente.ts; PaletaPanel.astro (Ctrl+K) en AdminLayout; menú compartido en src/data/panel-nav.ts; búsqueda en src/lib/asistente/buscar.ts (puro) y buscar-db.ts, expuesta en GET /api/admin/buscar; conversaciones recientes desde asistente_conversaciones, purgadas a los 30 días por el cron de seguridad. |
| RF-220 | Acceso a Cotiza con PIN aislado | implementado | alta | docs/plan-cotiza.md (Fase 0, 6 oct 2026): src/lib/cotiza/acceso.ts (alcance, cookie, frenos), src/lib/cotiza/pin-db.ts (hash en app_settings, contadores en rate_limit_buckets), gate en src/middleware.ts, /cotiza, /cotiza/entrar, /api/cotiza/{pin,salir}, CotizaLayout y la sección del PIN en /admin/settings (/api/admin/settings/cotiza-pin). |
| RF-221 | Motor de alcance, cupos y adicionales | implementado | alta | docs/plan-cotiza.md. Fase 1 (6 oct 2026): src/lib/cotiza/motor.ts, puro e isomorfo, con reglas en src/data/cotiza.ts; plan de pagos con tramoPara/repartir de lib/plano/pagos.ts. Fase 2: congelado con huella en src/lib/cotiza/db.ts (cotiza_encargos, migración 0045). |
| RF-222 | Bitácora del encargo | implementado | media | docs/plan-cotiza.md (Fase 2, 6 oct 2026): src/lib/cotiza/{encargo,db}.ts, /api/admin/cotiza/encargos, /admin/cotiza y /admin/cotiza/<id>; tablas cotiza_solicitudes, cotiza_reuniones, cotiza_rondas y cotiza_adicionales (migración 0045). Dictado por voz en los campos largos: src/lib/cotiza/dictado.ts, con micrófono permitido solo en las páginas de Cotiza. |
| RF-223 | IA de alcance para consultoría | implementado | media | docs/plan-cotiza.md (Fase 3, 6 oct 2026): src/lib/cotiza/ia.ts (prompts, esquemas, validación) y /api/admin/cotiza/encargos/<id>/ia, sobre pedirJson de src/lib/plano/ia/motor.ts. |
| RF-224 | Enlace del cliente con aprobación de adicionales | implementado | media | docs/plan-cotiza.md (Fase 4, 6 oct 2026): src/lib/cotiza/enlace.ts, /acuerdo/<token>, /api/acuerdo/<token>, acción enlace en /api/admin/cotiza/encargos/<id>; columnas de la migración 0046. |
| RF-225 | Correos promocionales con consentimiento | implementado | media | src/lib/marketing (reglas.ts, contenido.ts, tokens.ts, envio.ts, db.ts), src/pages/admin/marketing, src/pages/novedades, src/pages/api/marketing, src/pages/api/admin/marketing, src/pages/api/cron/marketing-envio.ts; tablas marketing_suscriptores, marketing_campanas, marketing_envios (migración 0047) |
| RF-227 | Ayuda guiada del panel y de su demo | implementado | media | src/data/ayuda/admin/ (un archivo por tema), src/components/ayuda/PistaAdmin.astro, src/lib/asistente/buscar-guias.ts, src/lib/demo-fechas.ts, atributos data-ayuda en src/pages/admin/ |

### Finanzas

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-301 | Registro de ingresos | implementado | alta | src/pages/admin/finances.astro, finances |
| RF-302 | Costos y P&L por proyecto | implementado | alta | src/pages/admin/costs.astro, project_services, src/lib/pnl.ts |
| RF-303 | Bóveda cifrada de credenciales | implementado | alta | src/lib/crypto.ts, project_services.secrets |
| RF-304 | Variables de entorno por proyecto | implementado | media | project_env_vars |
| RF-305 | Avisos antes de que algo venza | implementado | media | src/pages/api/cron/domain-check.ts, src/lib/vencimientos/chequeo.ts, src/lib/vencimientos/avisos.ts y rdap.ts (puros), src/lib/domains.ts |
| RF-306 | Cobros de campo por WhatsApp | implementado | alta | src/pages/cobrar.astro, src/pages/c/[code].astro, src/lib/cobros*.ts |
| RF-307 | Histórico de pagos del cliente | implementado | media | src/pages/mis-pagos.astro, src/lib/mis-pagos.ts |
| RF-308 | Emisión de cuentas de cobro | implementado | alta | src/pages/admin/cuentas-cobro/, src/pages/api/admin/cuentas-cobro/, src/lib/cuentas-cobro.ts, src/lib/cuentas-cobro-db.ts, src/lib/cuenta-cobro-pdf.ts, migración 0030 |
| RF-311 | Alta de deudor sin salir del flujo de creación | implementado | media | src/pages/admin/cuentas-cobro/index.astro, /api/admin/clients |
| RF-309 | Cálculo parametrizable de retenciones | implementado | alta | src/lib/cuentas-cobro.ts (computeRetentions, parseCuentaCobroConfig), /admin/settings, app_settings |
| RF-310 | Semáforo del tope de responsabilidad de IVA | implementado | media | src/lib/cuentas-cobro.ts (topeIva), src/lib/cuentas-cobro-db.ts (topeIvaDelAnio), /admin/cuentas-cobro |
| RF-312 | Simulador de costos de la infraestructura básica | implementado | media | src/lib/infra-stack.ts (catálogo de planes y cálculo, módulo puro e isomorfo), src/pages/admin/infra.astro; las tarifas de excedente de Vercel se reutilizan de src/lib/computo/tarifas.ts |
| RF-313 | Resumen mensual de costos: infraestructura, suscripciones y vida | implementado | media | src/lib/resumen-mensual.ts (cálculo, módulo puro), src/lib/vida.ts (catálogo y validación), living_costs y living_expenses (migración 0034), categoría subscription en project_services, src/pages/admin/resumen.astro, src/pages/admin/vida.astro, src/pages/api/admin/vida/{fijos,gastos}.ts |
| RF-314 | Medidor de cómputo para proyectos de cliente | implementado | media | instrumentacion/medidor.ts, instrumentacion/medidor.mjs y medidor.cjs (versiones JavaScript generadas por scripts/build-medidor.mjs), src/pages/api/computo/ingest.ts, src/lib/computo/lote.ts, src/lib/computo/firma.ts, compute_usage_hourly y compute_batches (migración 0031) |
| RF-315 | Cuota gratis de Vercel compartida y avisos antes del tope | implementado | media | src/lib/computo/cuota.ts (módulo puro), src/lib/computo/avisos.ts, src/lib/computo/store.ts (consumoDelMes), src/pages/api/cron/computo-rollup.ts, src/pages/api/admin/computo/proyectos.ts, src/pages/admin/computo.astro |
| RF-316 | Cotizador de hosting fijo para clientes nuevos | implementado | media | src/lib/computo/cotizador.ts (módulo puro e isomorfo), src/pages/admin/computo.astro |

### Portal de clientes

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-801 | Acceso autenticado del cliente | implementado | alta | src/lib/portal/*, portal_sessions, src/pages/portal |
| RF-802 | Aislamiento entre clientes (multi-tenant) | implementado | alta | src/lib/portal/projects.ts, requirePortalSession() |
| RF-803 | Facturas y descarga en PDF | implementado | alta | src/pages/portal/facturas, src/pages/api/portal/facturas |
| RF-804 | Mensajería con el cliente | implementado | media | src/pages/portal/mensajes, src/pages/admin/portal, src/pages/api/portal/mensajes (avisos vía sendPush y sendEmail de src/lib/notify.ts) |
| RF-805 | Documentos y avance del proyecto | implementado | media | src/pages/portal/documentos, src/pages/portal/index.astro |
| RF-806 | Impersonación de soporte read-only | implementado | media | src/middleware.ts, src/pages/admin/portal |
| RF-807 | Actualización en vivo del portal | implementado | media | src/lib/portal/live.ts · src/pages/api/portal/live.ts · script de PortalLayout.astro |
| RF-808 | Feed de actividad del proyecto | implementado | media | src/lib/portal/activity.ts · src/components/portal/ActivityFeed.astro · src/pages/portal/actividad.astro · src/pages/admin/portal/actividad.astro |
| RF-810 | Portal de demostración | implementado | baja | src/pages/api/portal/demo.ts, src/pages/api/cron/portal-demo-reseed.ts |
| RF-811 | Entrada única para clientes y administrador | implementado | media | src/pages/login.astro, src/components/portal/LoginForm.astro (compartido con /portal/login), src/components/Navbar.astro |
| RF-812 | Ayuda guiada del portal por rol | implementado | media | src/data/ayuda/portal.ts y pistas-portal.ts, src/lib/portal/permisos.ts, src/lib/portal/ayuda.ts, src/lib/portal/primeros-pasos.ts, src/components/ayuda/PrimerosPasos.astro, atributos data-ayuda en src/pages/portal/ |
| RF-809 | Vigilancia del propio portal | implementado | media | src/lib/portal/health.ts, src/pages/api/portal/health.ts, scripts/register-portal-monitor.mjs |

### Observabilidad

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-401 | Monitoreo de disponibilidad | implementado | alta | monitors, src/pages/api/cron |
| RF-402 | Historial de incidentes | implementado | alta | monitor_incidents |
| RF-403 | SLO / error budget | implementado | media | src/pages/admin/lab/slo.astro, src/lib/slo.ts |
| RF-404 | Notificaciones push | implementado | media | src/lib/notify.ts, src/lib/destino-panel.ts |
| RF-405 | Web Vitals (RUM) | implementado | baja | web_vitals, src/lib/vitals.ts |
| RF-406 | Certificados TLS | implementado | baja | monitors.sslExpiresAt, src/pages/api/cron/uptime-check.ts, src/lib/vencimientos/reglas.ts |
| RF-407 | Bitácora de ejecuciones de crons | implementado | media | src/lib/cron-runs.ts (conRegistro, registrarCronRun), cron_runs, src/pages/api/cron/* |
| RF-408 | Aviso cuando una tarea programada deja de correr | implementado | alta | src/lib/cron-silencio.ts (módulo puro: tolerancia, deduplicación de avisos y throttling), src/lib/cron-runs.ts (ultimasCorridas, silenciosPorAvisar), enganchado en src/pages/api/cron/uptime-check.ts; cadencia declarada en src/data/automatizaciones.ts (campo cadaMin) |
| RF-409 | Resumen semanal de operación con IA | implementado | media | src/lib/resumen-semanal.ts (puro), src/lib/resumen-semanal-db.ts, src/lib/resumen-semanal-ia.ts, src/lib/resumen-semanal-servicio.ts, src/pages/api/cron/resumen-semanal.ts, src/pages/api/admin/semana.ts, src/pages/admin/semana.astro, src/lib/cron-largos.ts |
| RF-410 | Vencimientos: una sola vista de lo que puede fallar por una fecha | implementado | media | docs/plan-vencimientos.md. src/pages/admin/vencimientos.astro, src/components/vencimientos/, src/lib/vencimientos/ (reglas, avisos, simulacion, horizonte, armar y textos son puros; db y chequeo, solo servidor; ui/, solo navegador), src/data/vencimientos.ts |

### LAB (SENA)

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-501 | Pipeline CI/CD con rollback | implementado | alta | ci_runs, src/pages/admin/lab/pipeline.astro |
| RF-502 | Pasarela de pagos con idempotencia | implementado | alta | payments, payment_events, src/lib/payments.ts |
| RF-503 | Chaos engineering | implementado | media | chaos_flags, src/lib/chaos.ts |
| RF-504 | Historial de experimentos | implementado | baja | lab_experiments |
| RF-505 | Pruebas de carga y estrés (k6) | implementado | media | lab/k6/carga.js (ítem 5 del checklist), lab/k6/estres.js (ítem 6), lab/k6/lib/perfil.js, src/pages/api/lab/proceso.ts, src/lib/lab/load-test.ts (parser puro), load_test_runs, src/pages/api/lab/ingest.ts (kind load_test), src/pages/admin/lab/load.astro, .github/workflows/load-test.yml |
| RF-506 | SAST y accesibilidad automatizadas | implementado | media | security_findings, src/lib/lab/findings.ts, .github/workflows/security.yml y a11y.yml |
| RF-507 | Mutation testing y pruebas de contrato | implementado | baja | stryker.config.json, src/lib/lab/mutation.ts, src/lib/contracts.ts |
| RF-508 | DAST con OWASP ZAP | implementado | media | .github/workflows/dast.yml, parseZapReport en src/lib/lab/findings.ts |
| RF-509 | Checkout público orientado al cliente | implementado | media | src/pages/pay.astro, src/pages/pay/gracias.astro, src/lib/pay-form.ts, src/lib/pay-result.ts, src/pages/api/payments/resultado.ts, payments.payer_name y payer_message (migración 0032) |
| RF-510 | Vigía nocturno del repositorio con Claude Managed Agents | implementado | media | agents/vigia/ (agente, entorno, memoria y deployment versionados con ant apply; IDs en claude-lock.json), src/lib/vigia/ (informe y desenlace puros, sesion.ts), src/pages/api/managed/webhook.ts, src/pages/api/admin/vigia/decision.ts, sección #vigia de src/pages/admin/lab/security.astro, tabla vigia_corridas (migración 0048) |
| RF-511 | Ayuda guiada del laboratorio con explicadores interactivos | implementado | media | src/data/ayuda/lab.ts, lab-es.ts y lab-en.ts, src/lib/motion/ayuda/, src/components/ayuda/AyudaPublica.astro y PistaLab.astro, atributos data-ayuda en src/pages/lab/ |

### Seguridad (micro-SIEM)

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-601 | Sensor de requests hostiles | implementado | alta | src/lib/security/sensor.ts, classify.ts |
| RF-602 | Blocklist de IPs | implementado | alta | blocked_ips, src/lib/security/blocklist.ts |
| RF-603 | Rate limiting durable | implementado | alta | rate_limit_buckets, src/lib/security/ratelimit-durable.ts |
| RF-604 | Agregación y rollups | implementado | media | security_rollups, src/lib/security/rollup.ts, src/pages/api/cron/security-rollup.ts |
| RF-605 | Detección de anomalías | implementado | media | security_anomalies, src/lib/security/anomaly.ts |
| RF-606 | Panel de seguridad consolidado | implementado | media | src/pages/admin/security.astro, src/pages/api/admin/security.ts |
| RF-607 | Bloqueo escalado con enforcement inline de honeypots | implementado | alta | src/lib/security/blocklist.ts (blockIpEscalated), src/middleware.ts, src/lib/security/sensor.ts (vieneDeNavegador), src/lib/security/autoblock.ts (esIpPropia) |
| RF-608 | Bloqueo masivo con protección del operador | implementado | alta | src/lib/security/autoblock.ts (selectBulkBlockIps, blockAllAttackerIps), src/pages/api/admin/security.ts |
| RF-609 | Sensor portable para proyectos vigilados | planeado | media | docs/plan-siem-multiproyecto.md (Fase 2); instrumentacion/sensor.ts, hermano de instrumentacion/medidor.ts. |
| RF-610 | Recepción de avisos de seguridad de otros proyectos | parcial | media | src/pages/api/security/ingest.ts, src/lib/security/reporte.ts, src/pages/api/admin/security/sitios.ts, src/pages/admin/security.astro (Otros proyectos), tablas security_sites y security_reports (migración 0053). |
| RF-611 | Blocklist compartida entre proyectos vigilados | planeado | media | docs/plan-siem-multiproyecto.md (secciones 6 y 7, Fase 7); blocked_ips ya tiene la IP como clave primaria, así que la tabla es global sin cambios. |
| RF-612 | Rastro de auditoría del panel, separado de las amenazas | implementado | alta | src/lib/security/audit.ts (AUDIT_CATEGORIES), src/lib/security/events.ts (recordAdminEvent), src/pages/admin/security.astro, src/pages/security.astro, src/lib/pulso-publico.ts, src/lib/security/rollup.ts, src/lib/security/autoblock.ts |
| RF-613 | Analista de IA del micro-SIEM con aprobación humana | implementado | media | src/lib/analista/ (bucle.ts: bucle propio con pausa ante bloquear_origen; herramientas.ts: las seis herramientas sin atarse a un motor; motor-api.ts; ejecuciones.ts: tabla analista_ejecuciones, reclamo atómico y tope de 24 h; seudonimos.ts; credencial.ts; detalle-origen.ts: la IP real y su detalle para quien decide), src/pages/admin/analista.astro, src/pages/api/admin/analista/*, prototipo con la Claude Agent SDK en agents/analista-siem/ (npm run analista), análisis de cada mañana en src/pages/api/cron/analista-matutino.ts, migraciones drizzle/0037_free_darkhawk.sql y 0038_curvy_pretty_boy.sql (origen de cada análisis) |
| RF-614 | Bloqueo inmediato por ataque: 24 h a la primera ruta, 7 días a la segunda | implementado | alta | src/lib/security/bloqueo-politica.ts (resolverAcceso, respuestaDeBloqueo), src/lib/security/bloqueo-ataque.ts (bloquearPorAtaque), src/lib/security/buscadores.ts, src/lib/security/autoblock.ts (esIpPropia), src/middleware.ts, src/lib/security/rollup.ts (estadoBloqueos) |
| RF-615 | Skill para instalar el micro-SIEM en cualquier proyecto | parcial | alta | docs/plan-skill-micro-siem.md. Entregados el motor corregido (RF-601, RF-602, RF-604, RF-605), su versión JavaScript portable (instrumentacion/micro-siem.mjs, generada por scripts/build-micro-siem.mjs) y la recepción de avisos (RF-610). Faltan los motores de Python y Java, los demás adaptadores y la skill. |

### Sistema

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RF-701 | Backups automáticos | implementado | alta | src/lib/backup.ts, src/pages/api/cron/backup.ts (automático), src/pages/api/admin/backup.ts y src/pages/admin/backup.astro (manual y listado) |
| RF-702 | Ajustes de la aplicación | implementado | baja | app_settings, src/pages/admin/settings.astro |
| RF-703 | Documentación de ingeniería | implementado | media | src/pages/docs, src/data/documentacion.ts, testing.ts, vyv.ts, iteraciones-portfolio.ts |
| RF-705 | Estado del pipeline en vivo | implementado | baja | src/pages/docs/pipeline-en-vivo.astro, src/lib/lab/pipeline-live.ts, src/pages/api/lab/pipeline-live.ts |
| RF-706 | Diagramas BPMN de los procesos de negocio | implementado | media | src/pages/docs/diagrama-bpmn.astro, src/pages/docs/bpmn-imprimible.astro, src/data/bpmn.ts, src/lib/bpmn-layout.ts, src/components/Bpmn{Diagram,Shape}.astro, scripts/export-bpmn.mjs |
| RF-707 | Diagramas UML de despliegue, comunicación y actividades | implementado | media | src/pages/docs/diagrama-{despliegue,comunicacion,actividades,componentes}.astro, src/data/{despliegue,comunicacion,actividades,componentes}.ts, src/lib/uml-{deployment,communication,activity,component}.ts, src/components/uml/*.astro |
| RF-708 | Tracker de especialización técnica | implementado | baja | src/pages/admin/aprendizaje.astro, src/lib/skills.ts, src/data/track-dotnet.ts, skill_tracks/skill_sessions/skill_milestones, src/pages/api/admin/skills/* |
| RF-704 | Historial de descargas del CV | implementado | baja | src/pages/admin/lab/cv-downloads.astro, cv_downloads |
| RF-709 | Informe de ejecución de pruebas | implementado | media | scripts/report-tests.mjs, src/data/ejecucion-pruebas.{json,ts}, src/pages/docs/ejecucion-pruebas.astro; consumido también por METRICAS_REFERENCIA, NIVELES y PIRAMIDE en src/data/testing.ts |
| RF-710 | Referencia de reportes de pruebas | implementado | baja | src/data/reportes-pruebas.ts, src/pages/docs/reportes-pruebas.astro |
| RF-711 | Diagrama de red por zonas de confianza | implementado | media | src/pages/docs/diagrama-red.astro, src/data/red.ts, src/lib/red-layout.ts, src/components/uml/NetworkDiagram.astro |
| RF-712 | Control remoto de la sustentación desde el celular | implementado | media | src/pages/sustentacion/control.astro, src/lib/sustentacion/mando.ts, src/lib/sustentacion/control.ts, src/lib/sustentacion/obedecer.ts, src/pages/api/sustentacion/comando.ts, src/pages/api/sustentacion/estado.ts, src/pages/api/sustentacion/guion.ts |
| RF-713 | Escenario proyectado de la sustentación | implementado | media | src/pages/sustentacion.astro, src/lib/sustentacion/escena.ts, src/data/sustentacion-escena.ts, src/data/sustentacion-datos.json, src/pages/admin/sustentacion.astro |
| RF-714 | Mando del mazo proyectado desde el celular | implementado | media | src/pages/presentacion.astro, src/pages/remote/index.astro, src/pages/api/presentacion.ts, src/lib/presentacion/mapa.ts, src/lib/presentacion/estado.ts |
| RF-715 | Desplazamiento del iframe de un beat desde el mando | implementado | baja | src/lib/presentacion/desplazamiento.ts, src/pages/api/presentacion.ts, src/pages/presentacion.astro, src/pages/remote/index.astro |
| RF-716 | Planteamiento, justificación y objetivos del proyecto | implementado | media | src/data/planteamiento.ts, src/pages/docs/planteamiento.astro, docs/planteamiento-del-problema.md |
| RF-717 | Conducción de la presentación con lienzo tocable (/present-admin) | parcial | alta | src/pages/present-admin.astro, src/pages/presentacion.astro (el seguidor, que aplica espejo y puntero), src/lib/presentacion/lienzo.ts, src/lib/presentacion/espejo.ts, src/lib/presentacion/puntero.ts, src/lib/presentacion/eco.ts, src/pages/lab/site-check/index.astro (implementa el contrato ESPEJO_VIVO), src/components/CardPopover.astro, src/lib/presentacion/cronometro.ts, src/lib/presentacion/desplazamiento.ts, src/pages/api/presentacion.ts |
| RF-719 | Panel retráctil del ponente en /present-admin | implementado | media | src/lib/presentacion/panel.ts (modos, índice del mazo, ritmo, salud del enlace y atajos), src/pages/present-admin.astro (la vista y el cableado), src/lib/presentacion/guion.ts |
| RF-720 | Salida automática a la página de cierre al terminar el mazo | implementado | baja | src/lib/presentacion/cierre.ts (las reglas), src/pages/present-admin.astro (el temporizador y el aviso), src/lib/presentacion/panel.ts (el estado cerrando de la salud del enlace) |
| RF-718 | Página de cierre para compartir tras la sustentación | parcial | baja | src/pages/presentacion-end.astro, src/pages/en/presentacion-end.astro, src/i18n/es.ts, src/i18n/en.ts (presentacionEnd), src/i18n/routing.ts (TRANSLATED_ROUTES), src/lib/present/reserved.ts |
| RF-721 | Wiki del sistema dentro del panel | implementado | baja | src/lib/wiki.ts (puro: reescritura de enlaces, título, orden), colección wiki en src/content.config.ts, src/pages/admin/wiki/[...slug].astro, estilos .prose-wiki en src/styles/global.css, entrada en src/data/panel-nav.ts |
| RF-722 | Motor de ayuda guiada | implementado | media | src/lib/ayuda/ (estado, logica y geometria, puros; ui/ solo navegador), src/lib/motion/ayuda/, src/components/ayuda/, src/data/ayuda/tipos.ts, src/styles/ayuda.css y ayuda-escenas.css |

## Requisitos no funcionales (RNF)

### Seguridad

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RNF-01 | Cifrado de secretos en reposo | implementado | alta | src/lib/crypto.ts |
| RNF-02 | Autorización por allowlist | implementado | alta | src/lib/auth.ts (ALLOWED_GITHUB_IDS, ALLOWED_GITHUB_LOGINS), auth.config.ts |
| RNF-03 | Fail-open en enforcement de seguridad | implementado | alta | src/middleware.ts |
| RNF-04 | Sin bloqueos eternos | implementado | media | blocked_ips.expiresAt, chaos_flags.expiresAt |
| RNF-05 | Minimización de PII en la vitrina pública | implementado | media | security_events.ipHash |
| RNF-20 | Los guardas de ruta son ciegos al idioma | implementado | alta | src/i18n/routing.ts (delocalizePath, isLocalizedPrivateRequest), src/middleware.ts |
| RNF-31 | Las llaves de seguridad no se pueden repetir ni plantar | implementado | alta | src/lib/webauthn.ts (storeChallenge, consumeChallenge, notifyPasskeyChange), webauthn_challenges, src/lib/auth.ts (isRecentAuth), auth.config.ts (authTime), src/pages/api/admin/webauthn/* |
| RNF-32 | Lo privado cuenta, pero no se publica | implementado | alta | src/pages/api/github/activity.ts (esPublico) |
| RNF-33 | Lo que sale de la base no puede convertirse en código | implementado | media | src/lib/json-script.ts (jsonEnScript, en 25 páginas y layouts), src/lib/safe-url.ts (urlSegura), src/pages/api/lab/ingest.ts, src/middleware.ts (Cache-Control privado), src/lib/demo.ts (DemoScope), src/lib/webauthn.ts (firmaProof) |
| RNF-34 | El servidor no sondea su propia red interna (SSRF) | implementado | alta | src/lib/ssrf-guard.ts (assertPublicHost, lookupPublico, agentePublico sobre undici, fetchPublico); src/lib/monitors.ts (probe con redirecciones manuales, fetchSslExpiry); src/lib/diagnostics.ts (todo el analizador sale por fetchPublico); src/pages/api/admin/monitors/diagnose.ts; src/pages/api/lab/site-check.ts |

### Confiabilidad y disponibilidad

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RNF-06 | Idempotencia de pagos | implementado | alta | payments.idempotencyKey |
| RNF-07 | Máquina de estados sin retrocesos | implementado | alta | src/lib/payments.ts |
| RNF-08 | Rollback automático de deploy | implementado | alta | ci_runs.healthOk |
| RNF-09 | Objetivo de disponibilidad (SLO) | implementado | media | src/lib/slo.ts |
| RNF-10 | Rate limiting resistente a redeploys | implementado | media | rate_limit_buckets |
| RNF-26 | Las páginas públicas sobreviven a una base caída | implementado | alta | src/lib/safe-query.ts, usado en src/pages/index.astro, status.astro, security.astro, certifications.astro y engineering.astro |
| RNF-27 | Datos reales desde fuentes alternas con la base caída | implementado | alta | src/lib/fallback/ (rastreador.ts, instantanea.ts, sondeo-vivo.ts), src/data/instantanea.json, src/data/respaldo-monitores.ts, scripts/capturar-instantanea.mjs |
| RNF-28 | Los crons declarados son verificables sin desplegar | implementado | alta | vercel.json (crons), src/lib/cron-auth.ts, tests/crons.test.ts |
| RNF-29 | Las fechas se anclan a la zona de Colombia, y las dos clases se tratan distinto | implementado | alta | src/lib/fecha-co.ts, src/lib/cuentas-cobro.ts, src/lib/portal/format.ts, src/pages/api/admin/portal/hitos.ts, src/pages/api/admin/portal/facturas.ts |

### Eficiencia de desempeño

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RNF-11 | Latencia del sensor de seguridad | implementado | alta | src/lib/security/sensor.ts |
| RNF-12 | Core Web Vitals dentro de "good" | parcial | media | web_vitals |
| RNF-13 | Cache de lecturas frecuentes | implementado | media | src/lib/security/blocklist.ts |

### Mantenibilidad

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RNF-14 | Datos de documentación como código | implementado | media | src/data/documentacion.ts |
| RNF-15 | Registro de decisiones de arquitectura | implementado | media | project_adrs |
| RNF-22 | Entorno de desarrollo reproducible en contenedor | implementado | media | .devcontainer/ (Dockerfile, compose.yaml, devcontainer.json), compose.yaml |
| RNF-23 | Pruebas de integración contra libSQL real | implementado | media | compose.yaml, playwright.config.ts (E2E_DB_MODE), scripts/wait-libsql.mjs, scripts/seed-e2e.mjs |
| RNF-24 | Separación de niveles de autoridad verificable | implementado | media | src/data/gobernanza.ts, src/lib/gobernanza-estilos.ts, src/pages/docs/roles.astro, src/pages/docs/raci.astro; mecanismos: .github/workflows/ci.yml (health check + rollback), regla de deploys en CLAUDE.md, allowlist en src/middleware.ts, política de migraciones aditivas en drizzle/ |
| RNF-16 | Retención y purga de datos operativos | implementado | baja | monitor_checks, security_events |
| RNF-25 | Coste de lectura acotado en las páginas públicas | implementado | alta | monitor_daily, src/lib/monitor-rollup.ts, src/pages/api/cron/monitor-rollup.ts, src/pages/status.astro, src/lib/db-target.ts, lab/k6/lib/perfil.js |

### Usabilidad y accesibilidad

| ID | Requisito | Estado | Prioridad | Dónde vive |
|---|---|---|---|---|
| RNF-17 | Panel operable desde móvil | implementado | media | src/layouts/AdminLayout.astro |
| RNF-18 | Auditoría de accesibilidad automatizada | implementado | media | scripts/a11y-scan.mjs, .github/workflows/a11y.yml |
| RNF-19 | Navegación por teclado y anuncios en el portal | implementado | media | src/layouts/PortalLayout.astro |
| RNF-35 | La ayuda no estorba: accesible, liviana y prescindible | implementado | media | src/lib/ayuda/ui/lanzador.ts (importaciones diferidas con captura), src/lib/ayuda/ui/pistas.ts, src/lib/motion/ayuda/escenas.ts (cuadro final quieto) |
| RNF-30 | Cambio de dominio sin enlaces rotos | implementado | alta | src/lib/canonical-host.ts (lista única de hosts), src/middleware.ts (destinoCanonico, antes de los guardas) para lo SSR, integrations/canonical-redirect.mjs para lo prerenderizado, src/lib/site.ts (SITE_ORIGIN para enlaces armados fuera de un request), astro.config.mjs (site) |
| RNF-21 | Paridad de traducciones verificable | implementado | media | src/i18n/en.ts (satisfies typeof es), src/i18n/routing.ts (TRANSLATED_ROUTES, translatedAlternates) |

## Actores

- **Visitante público**: Cualquier persona que navega el sitio público sin autenticarse: recluta, cliente potencial, buscador.
- **Administrador (Mike)**: Único usuario con acceso al panel /admin, autenticado con GitHub OAuth vía allowlist.
- **Cliente**: Persona de negocio de un proyecto gestionado. Entra al portal con cuenta propia (facturas, documentos, mensajes, avance) y además recibe links de cobro y presentaciones compartidas sin necesidad de sesión.
- **Cron externo (cron-job.org / Vercel Cron)**: Disparador automático periódico que golpea endpoints de sondeo, backup y rollups.
- **Pasarela de pagos (Wompi)**: Sistema externo que envía webhooks de eventos de pago.
- **Buscador (Google/Bing)**: Rastreador que consume sitemap, RSS y recibe notificaciones IndexNow.

## Casos de uso

- **CU-01** Explorar proyectos públicos
- **CU-02** Enviar mensaje de contacto
- **CU-03** Consultar estado del sistema
- **CU-04** Iniciar sesión como administrador
- **CU-05** Gestionar sesiones de dispositivo
- **CU-06** Registrar y dar seguimiento a un proyecto
- **CU-07** Elaborar un briefing de cliente
- **CU-08** Registrar costos y calcular P&L
- **CU-09** Recibir alerta de monitor caído
- **CU-10** Evaluar SLO de un servicio
- **CU-11** Ejecutar backup manual
- **CU-12** Procesar un pago con idempotencia
- **CU-13** Inyectar un fallo de chaos engineering
- **CU-14** Bloquear una IP maliciosa
- **CU-15** Aplicar rate limiting durable
- **CU-16** Proyectar una presentación con el público en sincronía
- **CU-17** Indexar contenido nuevo en buscadores
- **CU-19** Consultar el sitio en inglés
- **CU-18** Consultar documentación del proyecto
- **CU-20** Comprobar que lo automático siguió corriendo
- **CU-21** Repartir tareas del equipo
