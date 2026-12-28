import GitHub from '@auth/core/providers/github'
import Credentials from '@auth/core/providers/credentials'
import { defineConfig } from 'auth-astro'
import { isAllowedGithubId, isAllowedLogin, SESION_ADMIN_DIAS } from './src/lib/auth'
import { serverEnv } from './src/lib/env'
import { verifyPasskeyProof } from './src/lib/webauthn'
import { recordSecurityEvent } from './src/lib/security/events'

export default defineConfig({
  session: { maxAge: SESION_ADMIN_DIAS * 24 * 60 * 60 },
  providers: [
    GitHub({
      // serverEnv y no process.env: el dev server de Astro carga el .env en
      // import.meta.env, así que leer solo process.env dejaba el proveedor con
      // client_id=undefined en local y GitHub devolvía un error de configuración.
      clientId: serverEnv('GITHUB_CLIENT_ID'),
      clientSecret: serverEnv('GITHUB_CLIENT_SECRET'),
      // GitHub ya devuelve el parámetro `iss` del RFC 9207 en el callback, y
      // @auth/core 0.37 no declara issuer para este proveedor: cae a su
      // placeholder "https://authjs.dev", la comparación falla y el login
      // muere con CallbackRouteError. Lo declaramos aquí con el mismo valor
      // que trae @auth/core 0.41; al subir esa dependencia esto sobra.
      issuer: 'https://github.com/login/oauth',
    }),
    // Login alternativo con llave de seguridad (passwordless). La ceremonia
    // FIDO2 ya corrió en /api/auth/webauthn/*; aquí solo se valida el proof
    // firmado que certifica el resultado, sin repetir esa criptografía.
    Credentials({
      id: 'passkey',
      name: 'Llave de seguridad',
      credentials: { proof: { label: 'proof', type: 'text' } },
      async authorize(credentials) {
        const login = verifyPasskeyProof(credentials?.proof as string | undefined)
        if (!login || !isAllowedLogin(login)) return null
        return { id: login, name: login, login } as unknown as { id: string; name: string }
      },
    }),
  ],
  callbacks: {
    async signIn({ profile, user, account }) {
      if (account?.provider === 'passkey') {
        return isAllowedLogin((user as { login?: string } | undefined)?.login)
      }
      // El id decide (no cambia nunca); el login se sigue exigiendo porque es
      // la identidad con la que el resto del panel guarda sesiones y llaves.
      // Ver ALLOWED_GITHUB_IDS en src/lib/auth.ts.
      const permitido =
        isAllowedGithubId(profile?.id as number | string | undefined) &&
        isAllowedLogin(profile?.login as string | undefined)
      if (!permitido) {
        // Auth.js no pasa el request a sus callbacks, así que va sin IP. La
        // cuenta rechazada (login e id) va tras la almohadilla de la ruta: la
        // tabla no tiene columna de detalle.
        await recordSecurityEvent({
          ip: null,
          classification: { category: 'auth_probing', severity: 'medium', ruleId: 'admin.login_rejected' },
          method: 'GET',
          path: `/api/auth/callback/github#@${String(profile?.login ?? '?')}:${String(profile?.id ?? '?')}`,
          statusCode: 403,
        })
      }
      return permitido
    },
    async jwt({ token, profile, user, account }) {
      if (profile) {
        if (profile.login) token.login = (profile.login as string).toLowerCase()
        if (profile.avatar_url) token.picture = profile.avatar_url as string
        // Id único por sesión/dispositivo: permite listar y revocar sesiones
        // desde el panel. Va firmado dentro del JWT, así que no se puede eludir.
        token.sid = crypto.randomUUID()
        // Cuándo se probó la identidad de verdad. Las acciones que dan acceso
        // permanente (dar de alta una llave) exigen que sea reciente.
        token.authTime = Date.now()
      } else if (account?.provider === 'passkey' && user) {
        token.login = (user as { login?: string }).login
        token.sid = crypto.randomUUID()
        token.authTime = Date.now()
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.sub) (session.user as { id?: string }).id = token.sub
        if (token.login) (session.user as { login?: string }).login = token.login as string
        if (token.picture) session.user.image = token.picture as string
      }
      if (token.sid) (session as { sid?: string }).sid = token.sid as string
      if (typeof token.authTime === 'number') (session as { authTime?: number }).authTime = token.authTime
      return session
    },
  },
})
