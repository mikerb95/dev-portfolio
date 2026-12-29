// GENERADO por scripts/build-micro-siem.mjs desde el micro-SIEM de codebymike.net.
// No editar a mano: se cambian las reglas allá y se corre `npm run micro-siem:build`.
// Lo propio de cada proyecto (rutas, señuelos, reglas apagadas) va en `crearClasificador`.
/* eslint-disable */
// Clasificador de amenazas: función pura que decide si un request es hostil y,
// si lo es, con qué categoría/severidad/regla. Sin dependencias de DB → 100%
// testeable con Vitest. Es el "motor de firmas" del micro-SIEM.
//
// Alineado con OWASP Top 10 para hablar el idioma de la industria en la vitrina.
// Filosofía: preferimos falsos negativos a falsos positivos. Desde RF-614 una
// regla que bloquea le cuesta a la IP un día fuera del sitio, así que hay dos
// clases de regla: las que BLOQUEAN (nadie legítimo pide eso) y las que solo
// OBSERVAN (huele a sondeo, pero un visitante real podría caer). Ante la duda,
// observar.
//
// Las reglas son DATOS (id, campo, patrones), no código, y sus expresiones usan
// solo la parte de regex que comparten JavaScript, Python y Java: el mismo
// catálogo alimenta los sensores de otros lenguajes sin reescribirlo a mano.
//
// Qué NO ve: el cuerpo de las peticiones. Leerlo en el middleware lo consumiría
// antes que el endpoint; un ataque por POST lo tiene que parar la validación de
// ese endpoint. Ver docs/plan-security-observability.md.
export const THREAT_CATEGORY_LABELS = {
    recon_cms: 'Reconocimiento de CMS/paneles',
    secrets_probing: 'Búsqueda de secretos/config',
    path_traversal: 'Path traversal / LFI',
    injection: 'Inyección (SQLi/XSS/cmd)',
    auth_probing: 'Sondeo de autenticación',
    bad_bot: 'Bot ofensivo',
    protocol_anomaly: 'Anomalía de protocolo',
    honeypot: 'Endpoint señuelo tocado',
};
/**
 * Rutas del propio sitio que contienen "backup" y NO son sondeo: el panel de
 * backups, su API y el cron que lo dispara. La regla de backups las marcaba
 * como búsqueda de secretos de severidad alta, así que cada backup nocturno y
 * cada visita al panel quedaban como ataque (lo encontró el analista del
 * micro-SIEM en su primer análisis, 28 sep 2026). Con una regla de autobloqueo
 * por severidad, el sitio habría podido bloquear su propio cron. Lista exacta y
 * no prefijo: `/api/cron/backup.sql` sigue siendo sondeo.
 */
const RUTAS_PROPIAS_DE_BACKUP = ['/admin/backup', '/api/admin/backup', '/api/cron/backup'];
// Rutas señuelo: ningún usuario legítimo las toca. Se sirven como endpoints
// reales en fases posteriores; aquí basta reconocerlas para clasificar como
// honeypot (severidad crítica: intención inequívocamente maliciosa).
export const HONEYPOT_PATHS = new Set([
    '/wp-login.php',
    '/wp-admin',
    '/xmlrpc.php',
    '/admin.php',
    '/api/v1/token',
]);
// Secciones de contenido: ahí "backup" es el tema de un artículo, no un
// directorio olvidado (`/docs/backup`, `/notas/backup-3-2-1`).
const SECCION_DE_CONTENIDO = /^\/(?:[a-z]{2}\/)?(?:docs?|notes?|notas?|blog|wiki|ayuda|help|guias?|guides?|articulos?|articles?|posts?|cursos?|servicios?|services?)\//;
// En las reglas de ruta el fin de nombre se escribe `(?=$|[\/.])` y no `\b`:
// `\b` también casa delante de un guion, y convertía `/pma-colombia` en un
// sondeo de phpMyAdmin.
export const REGLAS = [
    // ── Bloquean ──────────────────────────────────────────────────────────────
    // recon de CMS/paneles ajenos (WordPress, Joomla, phpMyAdmin, etc.). Los
    // escáneres prueban también las instalaciones en subcarpeta (`/blog/wp-login.php`).
    {
        id: 'recon_cms.wordpress',
        category: 'recon_cms',
        severity: 'medium',
        bloquea: true,
        campo: 'ruta',
        patrones: [
            /^\/(?:wp-|wordpress\/)/,
            /\/wp-(?:admin|login|includes|content|json|config|cron|signup|trackback|links-opml|settings|mail|activate)(?=$|[\/.])/,
            /\/(?:xmlrpc\.php|wlwmanifest\.xml)$/,
        ],
    },
    {
        // La API de WordPress pedida por query, que funciona sobre la portada. Salió
        // del tráfico real: `/?rest_route=/wp/v2/users` pasaba sin que nadie la viera.
        id: 'recon_cms.wordpress',
        category: 'recon_cms',
        severity: 'medium',
        bloquea: true,
        campo: 'carga',
        patrones: [/(?:^|&)rest_route=\//],
    },
    {
        id: 'recon_cms.panels',
        category: 'recon_cms',
        severity: 'medium',
        bloquea: true,
        campo: 'ruta',
        patrones: [
            /^\/(?:administrator|pma|cpanel|joomla|drupal|typo3)(?=$|[\/.])/,
            // Estos nombres no significan otra cosa: vale cualquier sufijo de versión.
            /(?:^|\/)(?:phpmyadmin|myadmin|adminer)[^\/]*(?=$|\/)/,
        ],
    },
    // Fallos conocidos de software que este sitio no usa: phpunit, Ignition,
    // Actuator, routers domésticos, VPN corporativas, consolas de administración.
    {
        id: 'recon_cms.exploits',
        category: 'recon_cms',
        severity: 'high',
        bloquea: true,
        campo: 'ruta',
        patrones: [
            /\/phpunit\/|\/eval-stdin\.php$/,
            /^\/_ignition(?=$|\/)/,
            /(?:^|\/)(?:actuator|jolokia)(?=$|\/)/,
            /^\/telescope(?:\/requests.*)?$/,
            /^\/server-(?:status|info)$/,
            /\/cgi-bin\//,
            /^\/(?:boaform|goform|gponform|hnap1)(?=$|\/)/,
            /^\/(?:solr|nacos|geoserver|druid|dana-na|global-protect|sslvpn|ecp)\//,
            /^\/owa\/auth/,
            /^\/remote\/(?:login|fgt_lang)/,
            /\/manager\/(?:html|text)$/,
            /^\/(?:v2\/_catalog|containers\/json|_cat\/[a-z]+|jenkins\/script)$/,
            /\/(?:php[_-]?info|phpversion)\.php$/,
            /\/(?:shell|c99|r57|alfa|alfanew|wso|b374k|webshell|cmd)\d*\.php$/,
        ],
    },
    // Búsqueda de secretos y ficheros de configuración expuestos.
    {
        id: 'secrets_probing.dotfiles',
        category: 'secrets_probing',
        severity: 'high',
        bloquea: true,
        campo: 'ruta',
        patrones: [
            /(?:^|\/)\.(?:env|git|aws|ssh|npmrc|htpasswd|htaccess|svn|hg|bzr|ds_store|vscode|idea|docker|dockercfg|kube|netrc|pgpass|terraform|circleci|bash_history|zsh_history|mysql_history)\b/,
            /(?:^|\/)(?:id_rsa|id_dsa|id_ecdsa|id_ed25519)(?=$|\.)/,
            /\.(?:pem|p12|pfx|ppk|kdbx|jks|keystore|tfstate)$/,
            /(?:^|\/)(?:private|privkey|server|ssl|tls|domain|localhost)\.key$/,
            /(?:^|\/)(?:secrets?|credentials)\.(?:json|ya?ml|ini|toml|txt|xml)$/,
            /(?:^|\/)(?:appsettings(?:\.[a-z]+)?\.json|web\.config|docker-compose(?:\.[a-z]+)?\.ya?ml)$/,
        ],
    },
    {
        id: 'secrets_probing.backups',
        category: 'secrets_probing',
        severity: 'high',
        bloquea: true,
        campo: 'ruta',
        patrones: [
            /\.(?:sql|sqlite3?|mdb|bak|old|backup|dump)(?:\.(?:gz|bz2|xz|zip|7z))?$/,
            // Un comprimido solo delata intención si su nombre parece un volcado; un
            // `/descargas/kit.zip` es una descarga (ver secrets_probing.archivos).
            /(?:^|[\/_.-])(?:backups?|bak|dump|database|sql|public_html|htdocs|wwwroot|respaldo)[\d_-]*(?:[_.-][^\/]*)?\.(?:zip|rar|7z|tgz|tar|gz)$/,
            /\/(?:db|site|www|web|html|old|root|home|config|src)[\d_-]*\.(?:zip|rar|7z|tgz|tar|tar\.gz|gz)$/,
            /^\/backups?(?=$|\/)/,
        ],
    },
    {
        id: 'secrets_probing.backups',
        category: 'secrets_probing',
        severity: 'high',
        bloquea: true,
        campo: 'ruta',
        patrones: [/\/backup(?=$|\/)/],
        salvo: SECCION_DE_CONTENIDO,
    },
    // Path traversal / LFI (OWASP A01/A03).
    {
        id: 'path_traversal',
        category: 'path_traversal',
        severity: 'high',
        bloquea: true,
        campo: 'ruta',
        // El navegador resuelve los `../` antes de enviar: los que llegan en el path
        // venían codificados a propósito. `..;/` es la variante contra Tomcat.
        patrones: [/(?:^|[\/\\])\.\.;?[\/\\]/],
    },
    {
        id: 'path_traversal',
        category: 'path_traversal',
        severity: 'high',
        bloquea: true,
        campo: 'crudo',
        patrones: [
            // En la query un solo `../` puede ser un enlace relativo legítimo.
            /(?:\.\.[\/\\]){2}/,
            /\.\.[\/\\][^&]{0,80}(?:passwd|shadow|win\.ini|boot\.ini|\.env|\.git|wp-config)/,
            /\/etc\/(?:passwd|shadow)\b/,
            /\/proc\/self\//,
            /\b(?:win|boot)\.ini\b/,
            // Byte nulo, y `../` en UTF-8 sobrelargo (dos formas de saltarse un filtro).
            /\0|%00/,
            /[\xc0\xe0][\xae\xaf]/,
            /=\s*(?:file|gopher|dict|phar|expect|php):\/\//,
        ],
    },
    // Inyección (OWASP A03).
    {
        id: 'injection',
        category: 'injection',
        severity: 'high',
        bloquea: true,
        campo: 'carga',
        patrones: [
            // SQLi. `union select` pide algo detrás que parezca una columna: "credit
            // union select committee" es una búsqueda, no un ataque.
            /\bunion (?:all |distinct )?select ?(?:[\d(*'"@]|null\b|concat|char\(|version|[\w.]+ ?(?:,|from\b|--|#))/,
            /\b(?:or|and) \(?['"]?(\w{1,30})['"]? ?(?:=|like) ?\(?['"]?\1(?!\w)/,
            /\bpg_sleep ?\(|\bbenchmark ?\( ?\d+ ?,|\bwaitfor delay ['"]|\bxp_cmdshell\b|\b(?:extractvalue|updatexml) ?\(/,
            /['")\d] ?(?:;|\|\||,|\b(?:or|and)\b) ?\(?(?:select ?\(?)? ?sleep ?\( ?\d/,
            /['"\d)] ?; ?(?:drop|truncate|alter) (?:table|database)\b/,
            /\bfrom information_schema\./,
            // XSS.
            /<\/?script[ >\/]/,
            /<[a-z][^>]{0,300}[ "'\/]on(?:error|load\w*|click|dblclick|mouse\w+|focus\w*|blur|toggle|pointer\w+|key\w+|animation\w+|transition\w+|begin|wheel|input|change|submit|scroll|resize|start|show|play\w*|hashchange|message)\s?=/,
            // Salirse de un atributo: `" autofocus onfocus=alert(1)`. Pide una llamada
            // detrás del igual, porque `'online = si` también empieza por "on".
            /["'][^"'<>&]{0,60}\bon(?:error|load|click|mouse\w+|focus\w*|toggle|pointer\w+|animation\w+) ?= ?["']?[a-z_$][\w$.]*[(`]/,
            /javascript: ?(?:\/\/|\/\*|void\b|(?:document|window|location|top|self|parent)\b ?[.\[=]|[a-z_$][\w$]*[(`])/,
            // Plantillas y objetos: `{{7*7}}`, `${7*7}`, contaminación de prototipos.
            /(?:\{\{|\$\{|#\{|<%=) ?\d{1,6} ?\* ?'?\d{1,6}'? ?(?:\}|%>)/,
            /(?:^|[&\[.])__proto__ ?[\[.\]=]|constructor ?\]?[\[.] ?prototype\b/,
            // Ejecución remota conocida en Java y PHP.
            /class\.module\.classloader|_memberaccess|@java\.lang\.runtime/,
            /\b(?:allow_url_include|auto_prepend_file)\b|function=call_user_func_array/,
            // Comandos de shell pegados a un separador.
            /(?:[;|`]|\$\(|&&) ?(?:wget|curl) (?:-|https?:|ftp:|\d)/,
            /(?:[;|`]|\$\() ?(?:bash|sh|nc|ncat|python\d?|perl|php) -/,
            /(?:[;|`]|\$\() ?(?:cat|head|tail|less) \//,
            /(?:[;|`]|\$\() ?(?:id|whoami|uname(?: -a)?) ?(?:[;|`)&]|$)/,
            /(?:[;|`]|\$\() ?\/bin\/\w*sh\b|\/bin\/\w*sh -/,
            // SSRF: el servicio de metadatos de la nube, que entrega credenciales.
            /https?:\/\/(?:[^\/&]{0,100}@)?(?:169\.254\.169\.254|metadata\.google\.internal|100\.100\.100\.200|\[fd00:ec2::254\])/,
        ],
    },
    {
        id: 'injection.cabeceras_crlf',
        category: 'injection',
        severity: 'high',
        bloquea: true,
        campo: 'crudo',
        // Un salto de línea solo no basta: los mensajes prellenados lo traen.
        patrones: [/[\r\n]\s*(?:set-cookie\s*:|content-(?:type|length)\s*:|transfer-encoding\s*:|location\s*:\s*(?:https?:)?\/\/|http\/\d)/],
    },
    // Log4Shell y Shellshock se ejecutan al registrar o reenviar el valor, así que
    // viajan sobre todo en cabeceras, no en la URL.
    ...['carga', 'cabeceras'].map((campo) => ({
        id: 'injection.log4shell',
        category: 'injection',
        severity: 'high',
        bloquea: true,
        campo,
        patrones: [/\$\{ ?(?:jndi:|(?:lower|upper|env|sys|java|date):|::-|\$\{)/, /\(\) ?\{ ?:; ?\} ?;/],
    })),
    // Bots ofensivos por User-Agent: herramientas de ataque que se anuncian. Palabras
    // distintivas que no aparecen en navegadores ni en rastreadores legítimos.
    {
        id: 'bad_bot.ua',
        category: 'bad_bot',
        severity: 'high',
        bloquea: true,
        campo: 'ua',
        patrones: [
            /\b(?:sqlmap|nikto|nuclei|masscan|zgrab|nmap|acunetix|wpscan|dirbuster|gobuster|feroxbuster|hydra|havij)\b/,
            /\b(?:wfuzz|dirsearch|commix|jaeles|arachni|openvas|nessus|w3af|zmeu|morfeus|netsparker|whatweb|joomscan|l9explore|l9tcpid)\b|fuzz faster u fool/,
        ],
    },
    // Anomalías de protocolo: métodos que este sitio no usa jamás.
    {
        id: 'protocol_anomaly.method',
        category: 'protocol_anomaly',
        severity: 'medium',
        bloquea: true,
        campo: 'metodo',
        patrones: [/^(?:TRACE|CONNECT|TRACK)$/],
    },
    // ── Solo observan ─────────────────────────────────────────────────────────
    // Páginas de otra tecnología. No bloquean: quien migró de un sitio en PHP
    // tiene clientes con enlaces viejos guardados.
    {
        id: 'recon_cms.otra_tecnologia',
        category: 'recon_cms',
        severity: 'low',
        bloquea: false,
        campo: 'ruta',
        patrones: [/\.(?:php\d?|phtml|aspx?|jspx?|cgi)$/],
    },
    {
        id: 'secrets_probing.archivos',
        category: 'secrets_probing',
        severity: 'low',
        bloquea: false,
        campo: 'ruta',
        patrones: [/\.(?:zip|rar|7z|tgz|tar|gz)$/, /^\/(?:config|settings|configuration)\.(?:json|ya?ml|ini|toml|xml)$/],
    },
    {
        // `/?author=1`, `/?author=2`...: así se listan los usuarios de un WordPress.
        // Solo observa: un blog propio puede filtrar por autor igual.
        id: 'recon_cms.autores',
        category: 'recon_cms',
        severity: 'low',
        bloquea: false,
        campo: 'carga',
        patrones: [/^author=\d+$/],
    },
    {
        id: 'recon_cms.graphql',
        category: 'recon_cms',
        severity: 'low',
        bloquea: false,
        campo: 'carga',
        patrones: [/\b__schema\b|\bintrospectionquery\b/],
    },
    {
        id: 'injection.posible',
        category: 'injection',
        severity: 'low',
        bloquea: false,
        campo: 'carga',
        // `"rock" or "jazz"` es una búsqueda avanzada; `' or ''='` no. Sin saber cuál, se anota.
        patrones: [/['"] ?(?:or|and) ['"(]/, /['"] ?(?:or|and) \w{1,30} ?[=<>]/],
    },
    // Escáneres que miden internet entero y se identifican. No atacan, pero su
    // visita dice que el sitio está en sus catálogos.
    {
        id: 'bad_bot.medicion',
        category: 'bad_bot',
        severity: 'low',
        bloquea: false,
        campo: 'ua',
        patrones: [/\b(?:censysinspect|internetmeasurement|internet-measurement|expanse|shodan|binaryedge|netsystemsresearch)\b/],
    },
    // WebDAV: Office y el explorador de Windows lo prueban solos al abrir un enlace.
    {
        id: 'protocol_anomaly.webdav',
        category: 'protocol_anomaly',
        severity: 'low',
        bloquea: false,
        campo: 'metodo',
        patrones: [/^(?:PROPFIND|PROPPATCH|MKCOL|COPY|MOVE|LOCK|UNLOCK|SEARCH|DEBUG)$/],
    },
];
/**
 * Decodifica el porcentaje-encoding tramo a tramo, hasta dos veces. Tramo a
 * tramo y no todo de golpe: `decodeURIComponent` lanza con un solo `%` suelto,
 * y con eso bastaba añadir `?a=%` a cualquier ataque para que el resto llegara
 * sin decodificar y ninguna firma lo reconociera.
 */
function decodificar(s) {
    let out = s;
    for (let i = 0; i < 2 && out.includes('%'); i++) {
        const dec = out.replace(/(?:%[0-9a-f]{2})+/gi, (tramo) => {
            try {
                return decodeURIComponent(tramo);
            }
            catch {
                // UTF-8 inválido: byte a byte, como lo leería un servidor permisivo.
                return tramo.replace(/%([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
            }
        });
        if (dec === out)
            break;
        out = dec;
    }
    return out;
}
/**
 * Deja la carga como la leería un motor SQL: `union/**\/select`, `union+select`
 * y `/*!50000union*\/ select` son todos "union select".
 */
function aplanar(s) {
    return s
        .replace(/\/\*!\d{0,5}/g, ' ')
        .replace(/\/\*[^*]{0,200}\*\//g, ' ')
        .replace(/\*\//g, ' ')
        .replace(/[+\s]+/g, ' ');
}
function normalizar(facts) {
    const ruta = decodificar(facts.path || '/').toLowerCase();
    const query = decodificar(facts.query || '').toLowerCase();
    return {
        // `//xmlrpc.php` llega así a menudo y es la misma ruta.
        ruta: [ruta.replace(/\/{2,}/g, '/')],
        carga: [aplanar(ruta), aplanar(query)],
        crudo: [ruta, query],
        ua: [(facts.userAgent || '').toLowerCase()],
        cabeceras: [facts.userAgent, ...(facts.cabeceras ?? [])]
            .filter((c) => !!c)
            .map((c) => aplanar(decodificar(c).toLowerCase())),
        metodo: [(facts.method || 'GET').toUpperCase()],
    };
}
/**
 * Construye un clasificador para un proyecto. La función resultante devuelve la
 * primera regla que casa (señuelos, luego las que bloquean, luego las que solo
 * observan), o null si el request parece legítimo. NUNCA lanza.
 */
export function crearClasificador(opciones = {}) {
    const propias = new Set((opciones.rutasPropias ?? []).map((r) => r.toLowerCase()));
    const honeypots = opciones.honeypots ?? HONEYPOT_PATHS;
    const apagadas = new Set(opciones.sinReglas ?? []);
    const activas = [...(opciones.reglasExtra ?? []), ...REGLAS].filter((r) => !apagadas.has(r.id));
    const reglas = [...activas.filter((r) => r.bloquea), ...activas.filter((r) => !r.bloquea)];
    return function clasificar(facts) {
        try {
            const textos = normalizar(facts);
            const ruta = textos.ruta[0];
            // Honeypot primero: coincidencia exacta de ruta señuelo = intención clara.
            if (honeypots.has(facts.path) || honeypots.has(ruta)) {
                return { category: 'honeypot', severity: 'critical', ruleId: 'honeypot.exact', bloquea: true };
            }
            const esPropia = propias.has(ruta.replace(/\/+$/, ''));
            for (const regla of reglas) {
                if (regla.campo === 'ruta' && esPropia)
                    continue;
                if (regla.salvo?.test(ruta))
                    continue;
                if (regla.patrones.some((re) => textos[regla.campo].some((t) => re.test(t)))) {
                    return { category: regla.category, severity: regla.severity, ruleId: regla.id, bloquea: regla.bloquea };
                }
            }
            return null;
        }
        catch {
            return null;
        }
    };
}
/** El clasificador de este sitio. */
export const classify = crearClasificador({ rutasPropias: RUTAS_PROPIAS_DE_BACKUP });
const SEVERITY_RANK = { low: 0, medium: 1, high: 2, critical: 3 };
/** Compara severidades (para ordenar/priorizar). */
export function severityRank(s) {
    return SEVERITY_RANK[s];
}

// A quién se le atribuye una petición. Módulo puro y sin imports a propósito:
// viaja con el clasificador en la versión portable (scripts/build-micro-siem.mjs).
/** Expande una IPv6 a sus 8 grupos (sin ceros a la izquierda). null si no es IPv6. */
function gruposIpv6(ip) {
    if (!ip.includes(':'))
        return null;
    const s = ip.split('%')[0].replace(/\/64$/, '').toLowerCase();
    // Con IPv4 embebida (`64:ff9b::1.2.3.4`) se compara la dirección exacta.
    if (s.includes('.'))
        return null;
    const partes = s.split('::');
    if (partes.length > 2)
        return null;
    const a = partes[0] ? partes[0].split(':') : [];
    const b = partes.length === 2 && partes[1] ? partes[1].split(':') : [];
    let grupos = a;
    if (partes.length === 2) {
        const faltan = 8 - a.length - b.length;
        if (faltan < 1)
            return null;
        grupos = [...a, ...Array(faltan).fill('0'), ...b];
    }
    if (grupos.length !== 8 || grupos.some((g) => !/^[0-9a-f]{1,4}$/.test(g)))
        return null;
    return grupos.map((g) => g.replace(/^0+(?=.)/, ''));
}
/** IPv4 mapeada en IPv6 (`::ffff:1.2.3.4`) → `1.2.3.4`; el resto, igual. */
function normalizarIp(ip) {
    const m = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip.trim());
    return m ? m[1] : ip.trim().toLowerCase();
}
/**
 * Con qué clave se bloquea, se cuenta y se recuerda a un origen. En IPv4, su
 * dirección. En IPv6, su red /64 (`2800:e2:1a80:1234::/64`): es lo mínimo que un
 * operador entrega a UN cliente, así que quien tiene una dirección tiene las
 * 2^64 del bloque. Con la dirección exacta, un atacante estrenaba una en cada
 * petición y ni el bloqueo ni el límite de peticiones lo alcanzaban nunca.
 *
 * Aplicarla dos veces da lo mismo, así que acepta tanto una IP como una clave
 * ya guardada. Lo que no reconoce lo devuelve tal cual.
 */
export function claveDeRed(ip) {
    const x = normalizarIp(ip);
    const g = gruposIpv6(x);
    return g ? `${g.slice(0, 4).join(':')}::/64` : x;
}
