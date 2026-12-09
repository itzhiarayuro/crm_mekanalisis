---
id: okf/crm-mekanalisis/arquitectura
type: architecture
title: CRM Mekanálisis — Arquitectura
status: current
---

# Arquitectura

Volver a [[00-Indice]]. Consultar responsabilidades concretas en [[02-Modulos]] y contratos de datos en [[03-Endpoints-y-Modelos]].

## Vista de contexto

```text
Administrador ─┐
               ├─ HTTPS ─> Next.js (React + Route Handlers) ─> Supabase PostgreSQL
Firmante ──────┤                         │                    └> Supabase Storage privado
Verificador ───┘                         ├─ proceso local ───> LibreOffice headless
                                         └─ SMTP ────────────> proveedor de correo
```

Es un monolito desplegable: la misma aplicación sirve las páginas y la API. No existe una API independiente ni una cola de trabajos. Las operaciones de conversión, envío, auditoría y generación del PDF firmado se ejecutan dentro de la petición HTTP que las inicia.

## Capas y límites

### Presentación

El App Router bajo `src/app` contiene tres superficies:

- `/login` y `/admin/**`: panel privado para un único rol administrador.
- `/sign/[token]`: experiencia pública con secreto en URL para el firmante.
- `/verify/[publicId]`: verificación pública de certificado y hash.

Las páginas administrativas se protegen en `src/app/admin/layout.tsx` mediante verificación server-side de cookie. Sus llamadas de datos pasan por `/api/**`, donde cada endpoint vuelve a verificar la sesión.

### Aplicación y dominio

Los Route Handlers coordinan casos de uso. `src/lib` concentra autenticación, normalización de clientes, validación DOCX, conversión, correo, PDF, auditoría, criptografía y acceso a Supabase. No existe una capa formal de repositorios o servicios; los handlers realizan consultas y transiciones directamente.

El vocabulario principal es:

- **Cliente**: registro canónico en `clientes`; puede ser prospecto o cliente activo.
- **Contratante**: cliente cuyo nombre/correo se copian al contrato como snapshot de firma.
- **Cotización**: propuesta opcional de `cotizaciones`, obligatoriamente perteneciente al cliente elegido.
- **Contrato**: documento, estado del flujo y evidencias de firma.
- **Evento contractual**: registro append-only lógico enlazado por HMAC al evento anterior.

### Persistencia

El cliente Supabase de servidor usa exclusivamente `SUPABASE_SERVICE_ROLE_KEY`, eludiendo RLS. Las tablas `contracts` y `contract_events` tienen RLS habilitado y ninguna política pública. El navegador recibe un token de carga firmado para subir el DOCX directamente al bucket privado.

Las definiciones de `clientes` y `cotizaciones` no están versionadas aquí. El código presupone sus columnas y restricciones; véase [[03-Endpoints-y-Modelos#Entidades externas preexistentes]].

### Integraciones

- **Supabase**: PostgreSQL, API de datos y Storage.
- **LibreOffice**: ejecutable `soffice` invocado sin shell, con perfil temporal aislado y timeout.
- **SMTP**: invitación, OTP y confirmación; Gmail es el valor por defecto, no un requisito rígido.

## Flujos principales

### Creación y conversión

1. El navegador solicita una URL firmada a `POST /api/uploads`.
2. Sube `original.docx` directamente a Storage con el cliente anónimo de Supabase.
3. `POST /api/contracts` valida cliente/cotización y crea el contrato en `PROCESSING`.
4. Descarga el DOCX, valida tamaño, ZIP, estructura y ausencia de `.bin`/VBA.
5. LibreOffice genera el PDF en un directorio temporal.
6. Se carga `document.pdf`, se calcula SHA-256 y el contrato pasa a `READY`.
7. Ante error, queda en `FAILED` con `failure_reason`.

### Invitación y firma

1. En `READY` o `PENDING`, el administrador genera un token aleatorio de 256 bits.
2. Solo su SHA-256 se guarda; el enlace vence a los 30 días y el contrato pasa a `PENDING`.
3. El firmante abre el enlace. Se registran apertura, visualización del PDF y lectura hasta el final.
4. Solicita un OTP de seis dígitos, válido por 10 minutos y con espera de 60 segundos entre envíos.
5. Tras verificarlo recibe un JWT de prueba de firmante, válido 15 minutos.
6. Con consentimiento literal, firma PNG y prueba válida, el servidor añade una página de evidencia.
7. Se almacena `signed.pdf`, se calcula `final_hash`, se pasa a `SIGNED` y se notifican firmante y administrador.

### Verificación

El ID público permite consultar estado, correo enmascarado, fecha y hashes. La página calcula SHA-256 del PDF elegido en el navegador y lo compara con `final_hash`. Esta función comprueba identidad binaria del archivo, no valida actualmente la cadena HMAC de eventos.

## Seguridad implementada

- Contraseña administrativa comparada con bcrypt.
- Sesión JWT HS256 de 12 horas en cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción.
- Tokens de firma aleatorios; se persiste únicamente su hash.
- OTP ligado al contrato mediante HMAC y comparación constante.
- Bloqueo registrado después de cinco fallos sobre el OTP vigente.
- Storage privado y claves privilegiadas confinadas al servidor.
- Hash SHA-256 del PDF revisado y del PDF final.
- Eventos con HMAC, IP y user-agent; headers `no-store` para PDF y firma.
- DOCX limitado a 20 MB comprimidos y 100 MB internos, con CRC y rechazo de macros/binarios.
- LibreOffice se ejecuta sin shell y limpia su directorio temporal.

Las limitaciones y amenazas pendientes se enumeran en [[04-Problemas-Conocidos]].

## Configuración operativa

| Variable | Uso | Obligatoria en ejecución |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | enlaces absolutos; por defecto localhost | recomendada en producción |
| `NEXT_PUBLIC_SUPABASE_URL` | API Supabase | sí |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | carga directa firmada desde navegador | sí para crear contratos |
| `SUPABASE_SERVICE_ROLE_KEY` | acceso privilegiado del servidor | sí |
| `SUPABASE_STORAGE_BUCKET` | bucket backend; defecto `contracts` | no |
| `ADMIN_EMAIL` | identidad admin y notificación final | sí para login |
| `ADMIN_PASSWORD_HASH` | hash bcrypt | sí |
| `SESSION_SECRET` | firma de JWT y fallback OTP | sí |
| `AUDIT_HMAC_KEY` | HMAC de auditoría y preferencia OTP | sí para eventos |
| `SMTP_HOST/PORT/SECURE` | transporte SMTP | tienen defaults |
| `SMTP_USER`, `SMTP_APP_PASSWORD` | autenticación SMTP | sí al enviar |
| `EMAIL_FROM` | remitente; fallback a `SMTP_USER` | no |
| `SOFFICE_PATH` | ejecutable LibreOffice | default `soffice` |
| `CONVERSION_TIMEOUT_MS` | timeout; default 120000 ms | no |

## Build y despliegue

- Desarrollo: `npm run dev`.
- Verificaciones declaradas: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
- Producción: `next.config.ts` genera salida `standalone`.
- `Dockerfile.vercel` compila con Node 22 e instala LibreOffice y fuentes en la imagen final.
- `vercel.json` fija región `iad1`.

La viabilidad real de LibreOffice en el método de despliegue elegido debe comprobarse; véase [[04-Problemas-Conocidos#Despliegue y operación]].

