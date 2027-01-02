import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { abrir, ESPERA_ARCHIVO_MS } from '../src/db/abrir'

// El servidor de los e2e y las pruebas escriben en el mismo archivo. Sin esperar
// turno, SQLite responde "database is locked" y el sitio da un error que en
// producción (Turso pone las escrituras en fila) no existe.

const dir = mkdtempSync(join(tmpdir(), 'db-abrir-'))
const url = `file:${join(dir, 'base.db')}`
const abiertos: Client[] = []
const con = (c: Client) => (abiertos.push(c), c)

beforeAll(async () => {
  const db = con(createClient({ url }))
  await db.execute('PRAGMA journal_mode = WAL')
  await db.execute('CREATE TABLE notas (id INTEGER PRIMARY KEY, texto TEXT)')
})

afterAll(() => {
  abiertos.forEach((c) => c.close())
  rmSync(dir, { recursive: true, force: true })
})

const espera = async (c: Pick<Client, 'execute'>) => Number(Object.values((await c.execute('PRAGMA busy_timeout')).rows[0]!)[0])

/**
 * Otro proceso que toma la base, avisa y la suelta un momento después. Tiene que
 * ser otro proceso: esperar detiene a este, y nadie soltaría nada.
 */
function ocuparla(ms: number): Promise<{ fin: Promise<unknown> }> {
  const guion = `
    import { createClient } from '@libsql/client'
    const db = createClient({ url: ${JSON.stringify(url)} })
    const tx = await db.transaction('write')
    await tx.execute("INSERT INTO notas (texto) VALUES ('del otro proceso')")
    console.log('tomada')
    setTimeout(async () => { await tx.commit(); db.close() }, ${ms})
  `
  const hijo = spawn(process.execPath, ['--input-type=module', '-e', guion], { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'inherit'] })
  const fin = new Promise((r) => hijo.once('exit', r))
  return new Promise((listo) => hijo.stdout.once('data', () => listo({ fin })))
}

describe('abrir una base en archivo', () => {
  it('espera su turno cuando otro proceso está escribiendo', async () => {
    const db = con(abrir(url))
    const otro = await ocuparla(250)
    await expect(db.execute("INSERT INTO notas (texto) VALUES ('mía')")).resolves.toBeTruthy()
    await otro.fin
    const { rows } = await db.execute("SELECT count(*) AS n FROM notas WHERE texto = 'mía'")
    expect(Number(rows[0]!.n)).toBe(1)
  })

  // La otra cara: si algún día el cliente espera por su cuenta, esto avisa de que
  // `abrir` ya sobra.
  it('sin abrir(), la misma escritura falla en el acto', async () => {
    const db = con(createClient({ url }))
    const otro = await ocuparla(250)
    await expect(db.execute("INSERT INTO notas (texto) VALUES ('perdida')")).rejects.toThrow(/locked/)
    await otro.fin
  })

  it('la espera sobrevive a una transacción, que estrena conexión', async () => {
    const db = con(abrir(url))
    expect(await espera(db)).toBe(ESPERA_ARCHIVO_MS)
    const tx = await db.transaction('write')
    expect(await espera(tx)).toBe(ESPERA_ARCHIVO_MS)
    await tx.execute("INSERT INTO notas (texto) VALUES ('en transacción')")
    await tx.commit()
    expect(await espera(db)).toBe(ESPERA_ARCHIVO_MS)
  })
})

it('una base remota se devuelve tal cual, sin pedirle nada', () => {
  const db = con(abrir('http://127.0.0.1:1', 'sin-uso'))
  expect(db.protocol).toBe('http')
  expect(Object.hasOwn(db, 'transaction')).toBe(false)
})
