#!/usr/bin/env node
/**
 * Genera `instrumentacion/micro-siem.mjs`: el motor de firmas del micro-SIEM
 * en JavaScript puro, para copiarlo a otros proyectos (docs/plan-skill-micro-siem.md).
 *
 * Se genera y no se escribe a mano por lo mismo que el medidor de cómputo: dos
 * catálogos de reglas mantenidos por separado terminan detectando cosas
 * distintas, y nadie se entera hasta que un ataque pasa por uno solo de los dos.
 *
 * `tests/micro-siem-js.test.ts` vuelve a generar en memoria y falla si el
 * archivo del repo no coincide; también le corre todos los casos compartidos.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const SALIDA = join(raiz, 'instrumentacion', 'micro-siem.mjs')
/** Módulos puros y sin imports: por eso basta con pegarlos uno tras otro. */
const FUENTES = ['src/lib/security/classify.ts', 'src/lib/security/red.ts']

const CABECERA = [
  '// GENERADO por scripts/build-micro-siem.mjs desde el micro-SIEM de codebymike.net.',
  '// No editar a mano: se cambian las reglas allá y se corre `npm run micro-siem:build`.',
  '// Lo propio de cada proyecto (rutas, señuelos, reglas apagadas) va en `crearClasificador`.',
  '/* eslint-disable */',
  '',
].join('\n')

/** Devuelve el contenido del archivo, sin escribir nada. */
export function generarMicroSiemJs() {
  const partes = FUENTES.map((ruta) => {
    const fuente = readFileSync(join(raiz, ruta), 'utf8')
    if (/^import /m.test(fuente)) throw new Error(`${ruta} importa otro módulo: ya no se puede copiar suelto`)
    return ts.transpileModule(fuente, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, removeComments: false },
      fileName: ruta,
    }).outputText
  })
  return CABECERA + partes.join('\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(SALIDA, generarMicroSiemJs())
  console.log('✓ instrumentacion/micro-siem.mjs generado')
}
