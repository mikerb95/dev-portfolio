import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { adelantarFechas, diasDeAtraso } from '../src/lib/demo-fechas'

const DIA = 86_400
const AHORA = Date.UTC(2026, 11, 31, 9) // ms
const s = (dias: number) => AHORA / 1000 - dias * DIA

describe('diasDeAtraso', () => {
  it('cuenta días completos y nunca hacia atrás', () => {
    expect(diasDeAtraso(s(0.9), AHORA)).toBe(0)
    expect(diasDeAtraso(s(3.4), AHORA)).toBe(3)
    expect(diasDeAtraso(s(-2), AHORA)).toBe(0)
    expect(diasDeAtraso(null, AHORA)).toBe(0)
  })
})

describe('adelantarFechas', () => {
  const client = createClient({ url: `file:${join(tmpdir(), `demo-fechas-${process.pid}-${Date.now()}.db`)}` })
  const db = drizzle(client) as never
  const uno = async (q: string) => Object.values((await client.execute(q)).rows[0])[0]

  beforeAll(async () => {
    await client.executeMultiple(`
      create table monitors (last_checked_at integer, ssl_expires_at integer);
      create table monitor_checks (at integer);
      create table monitor_incidents (started_at integer, resolved_at integer, created_at integer);
      create table ci_runs (created_at integer);
      create table security_events (at integer);
      create table lab_experiments (ran_at integer);
      create table interactions (occurred_at integer, due_date integer, created_at integer);
      insert into monitors values (${s(10.25)}, null);
      insert into monitor_checks values (${s(10.25)}), (${s(40)});
      insert into interactions values (${s(13)}, ${s(6)}, ${s(13)}), (${s(70)}, null, ${s(70)});
    `)
  })

  it('corre todo lo mismo, conserva la hora y deja quieto lo que no tenía fecha', async () => {
    expect(await adelantarFechas(db, AHORA)).toBe(10)
    expect(await uno('select last_checked_at from monitors')).toBe(s(0.25))
    expect(await uno('select max(at) from monitor_checks')).toBe(s(0.25))
    expect(await uno('select min(at) from monitor_checks')).toBe(s(30))
    // Lo pendiente a futuro sigue estando a la misma distancia del último sondeo.
    expect(await uno('select max(due_date) from interactions')).toBe(s(-4))
    expect(await uno('select count(*) from interactions where due_date is null')).toBe(1)
  })
  it('correrlo dos veces el mismo día no lo mueve otra vez', async () => {
    expect(await adelantarFechas(db, AHORA)).toBe(0)
  })
})
