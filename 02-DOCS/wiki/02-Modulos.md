---
id: okf/crm-mekanalisis/modulos
type: module-catalog
title: CRM Mekanálisis — Módulos
status: current
---

# Módulos

Volver a [[00-Indice]]. Esta página cataloga responsabilidades y dependencias; la forma exacta de las rutas está en [[03-Endpoints-y-Modelos]].

## Superficies de interfaz

| Módulo | Ubicación | Responsabilidad |
|---|---|---|
| Entrada | `src/app/page.tsx` | Redirigir a login o panel según sesión. |
| Login | `src/app/login` | Capturar credenciales y crear sesión admin. |
| Shell admin | `src/app/admin/layout.tsx` | Guardia server-side, navegación y logout. |
| Resumen | `src/app/admin/page.tsx` | Métricas y contratos recientes desde Supabase. |
| Prospectos | `src/app/admin/prospectos/page.tsx` | Tabla `WorkTable` de prospectos de campañas y conversión a cliente. |
| Clientes | `src/app/admin/clientes/page.tsx` | Pipeline comercial en vistas `Kanban`, `Lista` y `Resumen` con etapas de `Bd_clientes`. |
| Ficha de Cliente | `src/app/admin/clientes/[id]/page.tsx` | Acciones WhatsApp/Email, notas, valor COP, cambio de etapa, contratos, recordatorios y actividad. |
| Campañas | `src/app/admin/campanas/page.tsx` | Generador de enlaces públicos `/f/[slug]` con opciones COP y política de datos. |
| Formulario Público | `src/app/f/[slug]/page.tsx` | Landing/formulario público para emprendedores con aceptación obligatoria de datos personales. |
| Contratos | `src/app/admin/contratos` | Lista, alta, detalle, descargas, envío, revocación y borrado permitido. |
| Firma | `src/app/sign/[token]` | Lectura del PDF, firma dibujada, OTP, consentimiento y envío. |
| Verificación | `src/app/verify/[publicId]` | Mostrar certificado y comparar SHA-256 en cliente. |

## Componentes reutilizables

- `PdfViewer`: integra `react-pdf`, renderiza todas las páginas y usa un sentinel visible para notificar fin de lectura.
- `SignaturePad`: captura trazos Pointer Events en canvas y exporta PNG data URL.
- `StatusBadge`: traduce estados contractuales a etiquetas y clases visuales.
- `LogoutButton`: cierra la cookie mediante API y refresca navegación.

## API por dominio

### Autenticación

`/api/auth/login` autentica el único administrador configurado y crea cookie. `/api/auth/logout` la expira. La lógica reside en `src/lib/auth.ts`.

### Clientes y cotizaciones

`/api/clients` y `/api/clients/[id]` adaptan los nombres ingleses de la UI al esquema español de `clientes`. `/api/quotes` consulta las cotizaciones del cliente, sin crear ni modificar cotizaciones.

### Contratos y archivos

`/api/uploads` emite credenciales efímeras de carga. `/api/contracts` lista o crea/convierta contratos. Las rutas por ID entregan detalle, archivos, regeneración/envío, revocación y borrado condicionado.

### Firma y verificación

Las rutas bajo `/api/sign/[token]` exponen datos mínimos, PDF, telemetría de apertura/lectura, OTP y firma final. `/api/verify/[publicId]` ofrece metadatos públicos de comprobación.

## Librerías internas

| Archivo | Rol | Dependencias clave |
|---|---|---|
| `audit.ts` | Anexa eventos encadenados por HMAC. | Supabase, `crypto.ts` |
| `auth.ts` | Credenciales, JWT admin, cookie y prueba de firmante. | bcryptjs, jose, Next cookies |
| `client-input.ts` | Esquema Zod y estados permitidos de cliente. | Zod |
| `client-record.ts` | Mapea API inglesa ↔ columnas españolas. | tipos internos |
| `config.ts` | Defaults y lectura obligatoria de variables. | entorno Node |
| `contracts.ts` | Resolución por token, expiración y enmascarado de email. | Supabase, SHA-256 |
| `converter.ts` | DOCX→PDF mediante proceso LibreOffice temporal. | fs, child_process |
| `crypto.ts` | Tokens, OTP, hashes y HMAC. | `node:crypto` |
| `docx.ts` | Inspección defensiva del ZIP DOCX. | JSZip |
| `email.ts` | Invitación, OTP y confirmación. | Nodemailer |
| `http.ts` | Contexto IP/user-agent y respuesta de error común. | NextRequest |
| `pdf.ts` | Añade certificado de evidencia y firma al PDF. | pdf-lib |
| `supabase.ts` | Singleton admin y operaciones de Storage. | Supabase JS |
| `time.ts` | Aritmética simple de días. | estándar JS |
| `types.ts` | Tipos de cliente, contrato, evento y sesión. | TypeScript |

## Dependencias entre módulos

```text
Páginas cliente ──fetch──> Route Handlers
                            ├─ auth/config/http
                            ├─ Supabase ──> PostgreSQL + Storage
                            ├─ contracts/crypto/audit
                            ├─ docx ──> converter ──> LibreOffice
                            ├─ pdf ──> pdf-lib
                            └─ email ──> SMTP
```

## Pruebas existentes

| Archivo | Cobertura |
|---|---|
| `tests/client-input.test.ts` | Estados aceptados/rechazados del cliente. |
| `tests/crypto.test.ts` | Token, OTP, HMAC de OTP, igualdad segura y vector SHA-256. |
| `tests/docx.test.ts` | DOCX mínimo, macro rechazada y bytes inválidos. |

No hay pruebas de Route Handlers, persistencia, permisos, correo, concurrencia, conversión real con LibreOffice, componentes o flujos end-to-end. Véase [[04-Problemas-Conocidos#Cobertura y verificación]].

