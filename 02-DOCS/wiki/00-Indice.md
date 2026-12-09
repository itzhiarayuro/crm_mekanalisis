---
id: okf/crm-mekanalisis/indice
type: index
title: CRM Mekanálisis — Índice de documentación
status: current
---

# CRM Mekanálisis

Base de conocimiento del CRM privado de clientes, contratos y firma electrónica de Mekanálisis. Esta documentación describe el código disponible en el repositorio al 2026-11-05.

## Mapa de navegación

- [[01-Arquitectura|Arquitectura]] — stack real, límites, despliegue, seguridad y flujos.
- [[02-Modulos|Módulos]] — responsabilidades por interfaz, API y librería.
- [[03-Endpoints-y-Modelos|Endpoints y modelos]] — contrato HTTP, entidades, estados y eventos.
- [[04-Problemas-Conocidos|Problemas conocidos]] — riesgos, deuda técnica y estado de verificación.

## Resumen ejecutivo

El sistema es un **monolito full-stack Next.js**, escrito en TypeScript y ejecutado sobre Node.js. Usa React para la interfaz, Route Handlers de Next.js para la API y Supabase como acceso a PostgreSQL y almacenamiento privado. La conversión DOCX→PDF se delega al binario LibreOffice. El correo se envía por SMTP con Nodemailer.

No hay backend Python, framework Node separado, ORM ni servidor de base de datos local en este repositorio. Las tablas preexistentes `clientes` y `cotizaciones` viven en el proyecto Supabase denominado en la documentación de dominio como `Bd_clientes`; las migraciones incluidas solo agregan `contracts`, `contract_events`, el enum contractual y el bucket privado.

## Stack confirmado

| Capa | Tecnología real | Evidencia |
|---|---|---|
| Aplicación | Next.js 16.3.6, App Router | `src/app`, `package.json` |
| UI | React 19.2.8, React DOM, Tailwind CSS 4, Lucide | `package.json`, `src/app/globals.css` |
| Lenguaje | TypeScript 5 en modo estricto | `tsconfig.json` |
| Runtime | Node.js; imagen de producción Node 22 | scripts npm, `Dockerfile.vercel` |
| API | Next.js Route Handlers | `src/app/api/**/route.ts` |
| Datos | Supabase JS 2.57.4 sobre PostgreSQL | `src/lib/supabase.ts`, migraciones SQL |
| Archivos | Supabase Storage, bucket privado `contracts` | migración `001_initial.sql` |
| Validación | Zod 4.1.11 | endpoints y `src/lib/client-input.ts` |
| Autenticación | JWT HS256 en cookie HttpOnly; bcrypt | `src/lib/auth.ts` |
| Documentos | JSZip, LibreOffice, pdf-lib, react-pdf | librerías `docx`, `converter`, `pdf` |
| Correo | Nodemailer vía SMTP | `src/lib/email.ts` |
| Criptografía | `node:crypto`, JOSE, SHA-256 y HMAC-SHA256 | `src/lib/crypto.ts`, `src/lib/audit.ts` |
| Pruebas | Node test runner cargando TypeScript con `tsx` | `tests/`, script `npm test` |
| Despliegue declarado | salida standalone, Docker multi-stage, región Vercel `iad1` | configs de raíz |

## Alcance funcional

1. Un administrador inicia sesión y gestiona clientes.
2. Carga un DOCX, opcionalmente vinculado a una cotización.
3. El servidor valida el contenedor DOCX, rechaza macros y lo convierte a PDF.
4. Se genera un enlace personal de firma con vencimiento a 30 días.
5. El firmante abre y lee el PDF, dibuja su firma y verifica el correo con OTP.
6. Se añade una página de evidencia al PDF, se calculan hashes y se registra la auditoría.
7. Un tercero puede consultar el certificado por ID público y comparar localmente el hash de un PDF.

## Convenciones OKF

- Todos los documentos poseen frontmatter YAML con `id`, `type`, `title` y `status`.
- Los identificadores usan el espacio estable `okf/crm-mekanalisis/*` y no dependen del nombre de archivo.
- Los vínculos internos usan enlaces wiki de Obsidian con doble corchete.
- `status: current` significa que el documento describe el repositorio en la fecha indicada, no que el sistema esté libre de riesgos.

