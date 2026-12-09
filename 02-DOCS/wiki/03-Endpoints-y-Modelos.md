---
id: okf/crm-mekanalisis/endpoints-modelos
type: api-reference
title: CRM Mekanálisis — Endpoints y modelos
status: current
---

# Endpoints y modelos

Volver a [[00-Indice]]. Todos los endpoints devuelven JSON salvo las descargas PDF/DOCX. Los errores usan `{ "error": string }`; `UNAUTHORIZED` se traduce a HTTP 401 y casi todos los demás errores, incluso “no encontrado” y conflictos, a HTTP 400.

## Autenticación de rutas

- **Admin**: cookie `crm_session`, JWT HS256 con `{ email, role: "admin" }`, 12 horas.
- **Token**: secreto hexadecimal de 64 caracteres en la URL; se busca por su SHA-256.
- **Público**: no requiere credencial.
- **Prueba de firmante**: JWT de 15 minutos emitido al verificar OTP y exigido al firmar.

## Catálogo de endpoints

### Sesión administrativa

| Método y ruta | Acceso | Entrada | Salida/efecto |
|---|---|---|---|
| `POST /api/auth/login` | Público | `{ email, password }` | `{ ok: true }`; fija cookie. 401 si credenciales fallan. |
| `POST /api/auth/logout` | Público | — | `{ ok: true }`; expira cookie. |

### Clientes y cotizaciones

| Método y ruta | Acceso | Entrada | Salida/efecto |
|---|---|---|---|
| `GET /api/clients` | Admin | — | `Client[]`, recientes primero. |
| `POST /api/clients` | Admin | `ClientInput` | Cliente creado; HTTP 201. |
| `PATCH /api/clients/[id]` | Admin | `ClientInput` | Cliente actualizado. El nombre sigue siendo requerido. |
| `DELETE /api/clients/[id]` | Admin | — | Borra si no tiene contratos. |
| `GET /api/quotes?clientId=UUID` | Admin | query UUID | Cotizaciones del cliente, recientes primero. |

`ClientInput`: `name` 2–150; email válido o vacío; `company` hasta 150; `phone` hasta 50; `type` hasta 80; `source` hasta 120; `notes` hasta 2000; `status` dentro del enum de cliente.

### Contratos administrativos

| Método y ruta | Acceso | Entrada | Salida/efecto |
|---|---|---|---|
| `POST /api/uploads` | Admin | `{ filename, size }` | `{ path, token, supabaseUrl, anonKey }` para carga firmada; DOCX, máximo 20 MB. |
| `GET /api/contracts` | Admin | — | Contratos con cliente y cotización. |
| `POST /api/contracts` | Admin | `{ title, clientId, quoteId?, isTest?, uploadPath }` | Crea, valida y convierte; HTTP 201 en `READY`, o deja `FAILED`. |
| `GET /api/contracts/[id]` | Admin | — | Contrato, cliente, cotización y eventos ordenados. |
| `DELETE /api/contracts/[id]` | Admin | — | Borra blobs y fila si es prueba o estado `DRAFT`/`FAILED`. |
| `GET /api/contracts/[id]/download?kind=pdf\|original\|signed` | Admin | query opcional | Descarga el archivo y registra `DOWNLOADED`. Otros valores caen en PDF. |
| `POST /api/contracts/[id]/send` | Admin | — | Pasa a `PENDING`, reemplaza token, vence en 30 días; retorna `{ ok, emailSent, url }`. |
| `POST /api/contracts/[id]/revoke` | Admin | — | `READY/PENDING`→`REVOKED`, anula token y registra evento. |

La ruta de creación exige `uploadPath` con forma `uploads/<hex-o-guiones>/original.docx`. Si hay `quoteId`, verifica que su `cliente_id` coincida.

### Firma

| Método y ruta | Acceso | Entrada | Salida/efecto |
|---|---|---|---|
| `GET /api/sign/[token]` | Token | — | Título, firmante, email completo y enmascarado, hashes/estado/fechas. |
| `POST /api/sign/[token]/view` | Token | — | Incrementa aperturas y registra `LINK_OPENED`. |
| `GET /api/sign/[token]/pdf` | Token | — | PDF sin firmar o firmado, inline; registra `PDF_VIEWED`. |
| `POST /api/sign/[token]/read` | Token | — | Marca primera lectura completa si está `PENDING`. |
| `POST /api/sign/[token]/otp` | Token | `{ action: "request" }` | Envía OTP; cooldown 60 s, vigencia 10 min. |
| `POST /api/sign/[token]/otp` | Token | `{ action: "verify", code: "NNNNNN" }` | Verifica; retorna `{ ok, proof }`; bloquea tras 5 fallos. |
| `POST /api/sign/[token]/submit` | Token + proof | `{ proof, signature, consent: true }` | Genera PDF final; retorna `{ ok, publicId, finalHash }`. |

La firma debe ser data URL PNG y no superar 1.500.000 caracteres. El endpoint exige estado `PENDING`, PDF/hash, lectura, `verified_at` y prueba vigente.

### Verificación pública

| Método y ruta | Acceso | Salida |
|---|---|---|
| `GET /api/verify/[publicId]` | Público | Título, estado, correo enmascarado, fecha, `document_hash`, `final_hash`, `public_id`. |

### Campañas, prospectos y ficha de cliente

| Método y ruta | Acceso | Entrada | Salida/efecto |
|---|---|---|---|
| `GET/POST /api/campaigns` | Admin | `CampaignLinkInput` | Lista o crea enlaces públicos `/f/[slug]`. |
| `PATCH/DELETE /api/campaigns/[id]` | Admin | `CampaignLinkInput` | Actualiza o elimina un enlace de campaña. |
| `GET/POST /api/public/campaigns/[slug]` | Público | `ProspectSubmission` | Muestra campaña activa o registra prospecto con aceptación de datos personales (COP). |
| `GET /api/prospects` | Admin | — | Lista prospectos recientes. |
| `PATCH/POST /api/prospects/[id]` | Admin | `{ status }` / — | Cambia estado o convierte prospecto a `clientes`. |
| `GET /api/clients/[id]/detail` | Admin | — | Cliente, contratos, recordatorios y actividad. |
| `POST/PATCH/DELETE /api/clients/[id]/reminders` | Admin | `ReminderInput` | Gestiona recordatorios y próxima acción del cliente. |
| `POST /api/clients/[id]/activities` | Admin | `{ type, description }` | Registra notas o interacciones del cliente. |
| `GET /api/reminders` | Admin | — | Recordatorios pendientes para indicadores de urgencia del pipeline. |

## Modelo `contracts`

| Campo | Tipo/condición | Significado |
|---|---|---|
| `id` | UUID PK | Identidad interna. |
| `client_id` | UUID FK, requerido, restrict | Cliente canónico. |
| `cotizacion_id` | UUID FK, nullable, set null | Cotización opcional. |
| `title` | text requerido | Título visible. |
| `status` | `contract_status` | Estado del ciclo. |
| `is_test` | boolean, default false | Permite borrado incluso tras firma. |
| `signer_name`, `signer_email` | snapshot | Datos copiados del cliente al crear. Email es nullable en SQL. |
| `original_path`, `pdf_path`, `signed_path` | text nullable | Objetos privados en Storage. |
| `document_hash`, `final_hash` | text nullable | SHA-256 de PDF revisado/final. |
| `public_id` | UUID único | Identificador de verificación. |
| `token_hash` | text único nullable | SHA-256 del token de enlace. |
| `expires_at` | timestamptz | Vencimiento del enlace. |
| `otp_hash`, `otp_expires_at` | nullable | Verificador OTP y vencimiento. |
| `otp_attempts`, `otp_blocked` | contador/boolean | Defensa de intentos. |
| `last_otp_sent_at` | timestamptz | Cooldown de envío. |
| `first_opened_at`, `last_opened_at`, `view_count` | telemetría | Aperturas del enlace. |
| `read_at`, `verified_at`, `signed_at`, `revoked_at` | hitos | Evidencia temporal del flujo. |
| `failure_reason` | text | Error de conversión truncado a 500 caracteres. |
| `created_at`, `updated_at` | timestamptz | Auditoría básica. |

## Estados contractuales

```text
POST create -> PROCESSING -> READY -> PENDING -> SIGNED
                    └------> FAILED
                              READY/PENDING -> REVOKED
                              PENDING vencido -> EXPIRED
```

`DRAFT` existe en el enum y las reglas de borrado, pero el flujo actual no crea contratos en ese estado. Reenviar desde `PENDING` rota el token, reinicia OTP/lectura/verificación y prolonga el vencimiento. `SIGNED`, `REVOKED`, `EXPIRED` y `FAILED` son terminales en la API actual.

## Modelo `contract_events`

| Campo | Descripción |
|---|---|
| `id` | bigint identity, orden de presentación. |
| `contract_id` | FK con borrado en cascada. |
| `type` | Nombre libre del evento. |
| `metadata` | JSONB, default `{}`. |
| `ip`, `user_agent` | Contexto opcional de la petición. |
| `prev_hash` | Hash del último evento observado. |
| `hash` | HMAC-SHA256 del contenido canónico. |
| `created_at` | Timestamp incluido también en el HMAC. |

Tipos emitidos: `CREATED`, `CONVERTED`, `CONVERSION_FAILED`, `SENT`, `LINK_OPENED`, `PDF_VIEWED`, `READ_TO_END`, `OTP_SENT`, `OTP_FAILED`, `OTP_BLOCKED`, `EMAIL_VERIFIED`, `CONSENT_ACCEPTED`, `SIGNED`, `DOWNLOADED`, `REVOKED`.

## Entidades externas preexistentes

Las migraciones contractuales referencian tablas no definidas en el repositorio:

- `clientes`: se usan `id`, `nombre`, `empresa`, `email`, `whatsapp`, `tipo`, `canal_origen`, `estado`, `notas`, `created_at`, `updated_at`.
- `cotizaciones`: se usan `id`, `cliente_id`, `numero`, `proyecto`, `fecha_emision`, `estado`.

Estados de cliente admitidos: `prospecto`, `tibia`, `caliente`, `cliente_activo`, `cliente_inactivo`. Al crear, `tipo` por defecto es `persona_natural` y `estado` por defecto `prospecto`.

## Storage

- Bucket esperado: `contracts`, privado.
- Carga temporal: `uploads/<uuid>/original.docx`.
- PDF convertido: `contracts/<contract-id>/document.pdf`.
- PDF firmado: `contracts/<contract-id>/signed.pdf`.

Consultar inconsistencias y riesgos del modelo en [[04-Problemas-Conocidos]].

