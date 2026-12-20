import { describe, it, expect } from 'vitest'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { classify, HONEYPOT_PATHS } from '../src/lib/security/classify'
import { isLocalizedPrivateRequest } from '../src/i18n/routing'

// RF-614 bloquea la IP en el primer request que el clasificador marca. Si una
// ruta REAL del sitio (una página, un endpoint, un archivo de public/, el slug
// de una nota) cayera en una firma, cada visitante que la abriera quedaría
// bloqueado un día, empezando por mí. Este test recorre el árbol de rutas y
// exige que ninguna sea un ataque, salvo los señuelos, que lo son a propósito.
//
// Si falla tras añadir una página: no se arregla aquí, se renombra la ruta o
// se afina la firma de classify.ts (como RUTAS_PROPIAS_DE_BACKUP).

const RAIZ = join(__dirname, '..')

function archivos(dir: string): string[] {
  const out: string[] = []
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) out.push(...archivos(ruta))
    else out.push(ruta)
  }
  return out
}

/** `src/pages/api/c/[code].ts` → `/api/c/muestra`. */
function rutaDePagina(archivo: string): string | null {
  const rel = relative(join(RAIZ, 'src/pages'), archivo).replace(/\\/g, '/')
  if (!/\.(astro|ts|js|md|mdx|html)$/.test(rel)) return null
  let r = '/' + rel.replace(/\.(astro|ts|js|md|mdx)$/, '')
  r = r.replace(/\/index$/, '') || '/'
  // Parámetros dinámicos y rest: un valor de muestra inocuo.
  r = r.replace(/\[\.\.\.[^\]]+\]/g, 'a/b').replace(/\[[^\]]+\]/g, 'muestra')
  return r
}

const paginas = archivos(join(RAIZ, 'src/pages'))
  .map(rutaDePagina)
  .filter((r): r is string => !!r && !HONEYPOT_PATHS.has(r))

const estaticos = archivos(join(RAIZ, 'public')).map(
  (f) => '/' + relative(join(RAIZ, 'public'), f).replace(/\\/g, '/')
)

const notas = archivos(join(RAIZ, 'src/content/notes')).flatMap((f) => {
  const slug = f.replace(/\\/g, '/').split('/').pop()!.replace(/\.mdx?$/, '')
  return [`/notes/${slug}`, `/en/notes/${slug}`]
})

describe('ninguna ruta propia es un ataque', () => {
  it('hay rutas que revisar (el recorrido funciona)', () => {
    expect(paginas.length).toBeGreaterThan(100)
    expect(notas.length).toBeGreaterThan(4)
  })

  for (const [grupo, rutas] of [
    ['páginas y endpoints', paginas],
    ['archivos de public/', estaticos],
    ['notas', notas],
  ] as const) {
    it(grupo, () => {
      const marcadas = rutas
        // `/en/` delante de una ruta privada muere en 404 en la primera línea
        // del middleware, antes de que el sensor la vea: no puede bloquear.
        .flatMap((path) => [path, `/en${path}`])
        .filter((path) => !isLocalizedPrivateRequest(path))
        .map((path) => ({ path, c: classify({ method: 'GET', path, userAgent: 'Mozilla/5.0' }) }))
        .filter((x) => x.c)
      expect(marcadas.map((x) => `${x.path} → ${x.c!.ruleId}`)).toEqual([])
    })
  }

  it('los métodos que usa el sitio no son anomalía de protocolo', () => {
    for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      expect(classify({ method, path: '/api/admin/security' })).toBeNull()
    }
  })
})
