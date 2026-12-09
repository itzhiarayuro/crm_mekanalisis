---
id: okf/crm-mekanalisis/problemas-conocidos
type: risk-register
title: CRM Mekanálisis — Problemas conocidos
status: current
---

# Problemas conocidos

Volver a [[00-Indice]]. Los puntos siguientes se derivan del código y configuración versionados; no implican que todos se hayan manifestado en producción.

## Prioridad alta

### Firma concurrente puede desalinear archivo y hash

`POST /api/sign/[token]/submit` genera y sube `signed.pdf` **antes** de efectuar el cambio condicional `PENDING`→`SIGNED`. Dos solicitudes concurrentes pueden subir al mismo path con `upsert: true`; solo una gana la actualización, pero la otra puede sobrescribir el blob. El `final_hash` persistido podría no corresponder al archivo finalmente almacenado.

**Mitigación recomendada:** reservar la transición de forma atómica antes de subir o usar paths inmutables/versionados y confirmar el path/hash ganador mediante transacción o función SQL.

### Cadena de auditoría susceptible a bifurcación

`appendEvent` lee el último hash y luego inserta sin lock, transacción ni restricción de unicidad. Eventos concurrentes pueden compartir `prev_hash`, produciendo ramas. Además, no existe código que recalcule/verifique la cadena ni endpoint que exponga esa validación, pese a que el README anuncia historial encadenado con verificación pública.

**Mitigación recomendada:** mover el append a una función PostgreSQL transaccional/serializada y crear un verificador explícito con pruebas de manipulación y concurrencia.

### Sin rate limiting de login ni OTP a nivel de origen

El login no limita intentos. El OTP impone 60 segundos por contrato entre envíos y cinco fallos para el código actual, pero solicitar un OTP nuevo reinicia `otp_attempts` a cero. No hay límite por IP, correo o ventana temporal acumulada.

**Mitigación recomendada:** rate limiting persistente por IP/identidad/contrato, backoff y alertas; mantener contador acumulado independiente de la regeneración.

### Esquema canónico incompleto en el repositorio

Las migraciones dependen de `clientes` y `cotizaciones`, pero sus DDL y restricciones no están versionados aquí. Una instalación nueva no puede reproducirse solo con este repositorio, y cambios externos pueden romper consultas o mapeos.

**Mitigación recomendada:** versionar un contrato de esquema verificable o migraciones base coordinadas del proyecto `Bd_clientes`.

## Prioridad media

### Operaciones multi-recurso no atómicas

Base de datos, Storage, correo y eventos se actualizan en pasos separados. Consecuencias posibles:

- carga DOCX huérfana si no se completa la creación;
- PDF subido sin transición `READY` si falla la actualización;
- contrato actualizado sin evento si falla `appendEvent`;
- token rotado aunque el correo no se envíe (la API sí devuelve el enlace manual);
- borrado de blobs antes de borrar la fila: si el DELETE SQL falla, queda un contrato sin archivos.

Se necesitan compensaciones idempotentes, jobs de limpieza y estados intermedios explícitos.

### Bucket configurable solo en el servidor

El backend usa `SUPABASE_STORAGE_BUCKET`, pero la página de nuevo contrato sube siempre a `storage.from("contracts")`. Configurar otro bucket rompe el flujo navegador→Storage.

**Mitigación recomendada:** incluir el nombre de bucket en la respuesta firmada y consumirlo en cliente, o eliminar la configuración si el nombre es contractual.

### Contadores y decisiones expuestos a carreras

`view_count` se incrementa con lectura-modificación-escritura, por lo que aperturas simultáneas pueden perder incrementos. Los intentos OTP también se calculan desde una lectura previa y algunas escrituras de OTP ignoran el error retornado por Supabase.

**Mitigación recomendada:** RPC/SQL atómico para incrementos y bloqueo, y comprobar todos los resultados de persistencia.

### Contrato de nulabilidad inconsistente

SQL permite `signer_email = null`, mientras `Contract` lo tipa como `string`. Varias rutas llaman `maskEmail` o envío suponiendo string. La ruta admin impide enviar un contrato sin correo, pero datos existentes o inconsistentes pueden provocar errores antes de esa guarda en superficies públicas.

**Mitigación recomendada:** hacer el campo `NOT NULL` con migración de datos o modelarlo nullable y validar en cada borde.

### Respuestas HTTP poco semánticas y mensajes internos

`apiError` convierte casi cualquier error en 400. No distingue 404, 409, 413, 429 o 500 y puede devolver mensajes directos de Supabase/infraestructura al cliente.

**Mitigación recomendada:** errores de dominio tipados, códigos HTTP precisos, mensaje público estable y logging interno separado.

### CSRF/origen no validado explícitamente

La cookie `SameSite=Lax` reduce parte del riesgo, pero los endpoints mutables no verifican `Origin` ni token CSRF. Logout acepta POST público. Debe evaluarse según dominios y navegadores soportados.

### Verificación pública limitada

La consulta pública devuelve metadatos de cualquier contrato cuyo UUID se conozca, aunque no esté firmado. La UI compara el hash del PDF final, pero no permite descargar el PDF desde el certificado ni valida cadena de eventos, identidad legal o certificado digital.

### Retención y privacidad sin política automatizada

Se guardan IP, user-agent, correo, firma dibujada dentro del PDF y documentos contractuales. No hay política versionada de retención, expiración/borrado, respaldo o atención de derechos de datos. Los contratos reales firmados deliberadamente no se pueden borrar por API.

## Despliegue y operación

### Dependencia de LibreOffice en el runtime

La conversión exige `soffice`. El Dockerfile lo instala, pero `vercel.json` no demuestra que la plataforma vaya a construir/ejecutar esa imagen. Un despliegue Next.js serverless convencional podría carecer del binario, exceder límites de tiempo o no conservar suficiente `/tmp`.

**Acción:** ejecutar una prueba de humo DOCX→PDF en el entorno final y documentar si el despliegue usa realmente el contenedor o requiere un servicio de conversión separado.

### Región y datos

La región de funciones se fija en `iad1`; la región de Supabase no está documentada. La latencia, residencia de datos y transferencia deben revisarse para el contexto colombiano y los requisitos contractuales.

### Procesamiento síncrono

Conversión (hasta 120 s), descarga/subida y envío SMTP ocurren dentro de peticiones. Esto eleva riesgo de timeout, reintentos duplicados y mala experiencia bajo carga. No hay cola, worker ni reconciliación.

## Cobertura y verificación

Al 2026-11-05 se intentó ejecutar `npm test && npm run typecheck && npm run lint` sobre el checkout analizado. `npm test` no inició las pruebas porque no existe `node_modules` y Node no pudo resolver el paquete de desarrollo `tsx`; la cadena se detuvo antes de typecheck y lint. Esto describe el entorno de análisis, no un fallo demostrado de las pruebas tras `npm ci`.

Cobertura ausente:

- endpoints y autorización;
- RLS/Storage y migraciones integradas;
- flujo de firma end-to-end;
- concurrencia e idempotencia;
- correo y fallos parciales;
- conversión real con LibreOffice;
- PDF de evidencia y verificación de hashes;
- componentes React y accesibilidad.

## Deuda funcional y documental menor

- `DRAFT` forma parte del modelo pero ninguna ruta actual lo crea.
- `NEXT_PUBLIC_APP_URL` cae silenciosamente a localhost, peligroso si falta en producción.
- `hashOtp` acepta fallback literal `development-only` si faltan ambos secretos, aunque la auditoría sí exige `AUDIT_HMAC_KEY`.
- La versión de consentimiento (`2026-09-27`) está embebida en el handler y no está modelada como política versionada.
- No hay especificación OpenAPI ni versionado de API.
- La migración crea el bucket literal `contracts`, aunque la aplicación permite configurar otro nombre.

## Orden de remediación sugerido

1. Corregir atomicidad de firma y serialización/verificación de auditoría.
2. Añadir rate limiting, comprobación de errores de persistencia e idempotencia.
3. Alinear bucket, nulabilidad y esquema externo reproducible.
4. Validar arquitectura de despliegue con LibreOffice y añadir observabilidad.
5. Incorporar pruebas de integración y end-to-end antes de ampliar funcionalidad.

