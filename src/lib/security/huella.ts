// Huella de un origen: el hash con sal de su RED (ver `claveDeRed`), que es lo
// que se guarda en `security_events.ip_hash`. Sirve para reconocer al mismo
// atacante aunque estrene dirección dentro de su /64, con un índice y sin
// comparar prefijos de texto (una IPv6 comprimida no tiene un prefijo estable).
//
// La sal se lee en cada uso con `serverEnv` y no al cargar el módulo con
// `import.meta.env`: Vercel inyecta las variables en `process.env`, así que
// leída de la otra forma quedaba vacía y los hashes se guardaban SIN sal, es
// decir, reversibles probando las 4.000 millones de IPv4.

import { serverEnv } from '../env'
import { claveDeRed } from './bloqueo-politica'
import { hashIp } from './redact'

export function huellaDeRed(ip: string | null | undefined): string | null {
  return ip ? hashIp(claveDeRed(ip), serverEnv('SECURITY_IP_SALT')) : null
}
