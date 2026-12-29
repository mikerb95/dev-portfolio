import { describe, expect, it } from 'vitest'
import { hayErrores, leerDatos, tomarDelChat } from '../src/lib/asistente/escrituras/campos'
import { extraerDatosPersonales, limpiarDatosPersonales } from '../src/lib/asistente/limpieza'
import { causaSinDatos } from '../src/lib/db-errores'

describe('datos que llegan de la tarjeta', () => {
  it('solo deja pasar textos y casillas', () => {
    expect(leerDatos({ correo: ' a@b.co ', invitar: true, otro: { $ne: 1 }, n: 3, nada: null })).toEqual({ correo: 'a@b.co', invitar: true })
    for (const malo of [null, undefined, 'x', 7, ['a'], true]) expect(leerDatos(malo)).toEqual({})
  })

  it('no recorta a la medida: un texto larguísimo llega de más para que la validación lo rechace', () => {
    const d = leerDatos({ direccion: 'x'.repeat(5_000) })
    expect(String(d.direccion).length).toBe(1_000)
    expect(Object.keys(leerDatos(Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`c${i}`, 'x']))))).toHaveLength(20)
  })

  it('sin errores es lo mismo que sin objeto', () => {
    expect([hayErrores(null), hayErrores(undefined), hayErrores({}), hayErrores({ correo: 'mal' })]).toEqual([false, false, false, true])
  })
})

describe('lo que Mike ya pegó en el chat', () => {
  it('lo toma si solo hay un candidato de cada tipo', () => {
    expect(tomarDelChat(['Cliente nuevo: Norte SAS, laura@norte.co, 310 464 1228, NIT 900.123.456-7', 'es para una página'])).toEqual({
      correo: 'laura@norte.co',
      telefono: '310 464 1228',
      documento: '900.123.456-7',
    })
  })

  it('con dos distintos no adivina; el mismo escrito dos veces sí cuenta como uno', () => {
    expect(tomarDelChat(['a@norte.co y b@norte.co'])).toEqual({})
    expect(tomarDelChat(['Laura@Norte.co', 'laura@norte.co 3104641228 o +57 310 464 1228'])).toEqual({ correo: 'Laura@Norte.co', telefono: '3104641228' })
  })

  it('no confunde el dinero ni un NIT con un celular', () => {
    expect(tomarDelChat(['vale 3.000.000 y paga 1.500.000 el 2027-01-15'])).toEqual({})
    expect(tomarDelChat(['NIT 3104641228'])).toEqual({ documento: '3104641228' })
  })

  it('reconoce exactamente lo mismo que se le oculta al modelo', () => {
    const texto = 'Escríbeme a ana@x.co o al 601 555 1234, cédula 1.020.304.050 y también a otra@y.com'
    const { ocultos } = limpiarDatosPersonales(texto)
    const d = extraerDatosPersonales(texto)
    expect([d.correos.length, d.telefonos.length, d.documentos.length]).toEqual([ocultos.correos, ocultos.telefonos, ocultos.documentos])
    expect(d.documentos).toEqual(['1.020.304.050'])
  })
})

describe('errores de la base sin los datos de la consulta', () => {
  it('baja hasta la causa y nunca devuelve los parámetros', () => {
    const real = new Error('SQLITE_CONSTRAINT_UNIQUE: UNIQUE constraint failed: projects.slug')
    const deDrizzle = new Error('Failed query: insert into clients values (?)\nparams: ana@x.co,900123456')
    deDrizzle.cause = real
    expect(causaSinDatos(deDrizzle)).toBe(real.message)
    const sinCausa = new Error('Failed query: insert...\nparams: ana@x.co')
    expect(causaSinDatos(sinCausa)).toBe('error de la base de datos')
    expect(causaSinDatos('ana@x.co')).toBe('error de la base de datos')
    expect(causaSinDatos(new Error('no se pudo asignar número'))).toBe('no se pudo asignar número')
  })
})
