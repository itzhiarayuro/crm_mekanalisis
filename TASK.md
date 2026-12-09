# TASK — Reforma CRM Mekanálisis, Módulo de Prospectos y Generador de Enlaces

Rama de trabajo: `feat/crm-redesign-campaigns`

## 1. Contexto y Decisiones Cerradas (`/grill-me`)

1. **Modelo de datos:**
   - Nueva tabla `prospectos` en Supabase separada de `clientes`, con conversión en un clic a `clientes` (`Convertir a cliente`).
   - Nuevas tablas `campaign_links` (enlaces/formularios de campaña), `client_reminders` (recordatorios/próxima acción) y `client_activities` (historial de notas/actividad).
   - Columna opcional `valor_estimado` (COP, entero/numérico) en `clientes`.
   - Campaña **Diciembre Emprendedores** precargada en migración SQL (Web desde \$5.000/mes o \$60.000/año; App personalizada \$50.000/mes).
2. **Paleta Oficial Mekanálisis (Tema Claro):**
   - Terminal (Navy): `#131B2D`
   - Cobalto (Cobalt): `#0B3D91`
   - Señal (Amber): `#F4A018`
   - Papel (Cream): `#F7F5F1`
   - Zinc: `#8892A4`
   - Niebla (Mist): `#E4E8F0`
   - Logo SVG oficial (versión fondo claro `#F7F5F1`) integrado en el shell admin, login y formulario público.
3. **Moneda:** Todo valor monetario en **COP** (`$ 5.000`, `$ 50.000`, etc.).
4. **Módulo de Prospectos (Tabla `WorkTable`):**
   - Tabla reutilizable en React inspirada en `WorkTable.tsx` de `app_contabilidad_nomina_ingenieriacivil`: búsqueda global, filtros por columna con sugerencias (`datalist`), ordenamiento, vista compacta, selector/orden/ancho de columnas persistente en `localStorage`, redimensionamiento y paginación.
   - Acciones directas por prospecto: ver detalle/necesidad, abrir WhatsApp (`wa.me`), cambiar estado de revisión y **Convertir a cliente**.
5. **Módulo de Clientes (Pipeline + Ficha sencilla):**
   - Vistas `Kanban`, `Lista` (con `WorkTable`) y `Resumen`.
   - Etapas fijas conservando los valores existentes de `Bd_clientes`: `prospecto` (Prospecto), `tibia` (Oportunidad tibia), `caliente` (Oportunidad caliente), `cliente_activo` (Cliente activo), `cliente_inactivo` (Cliente inactivo).
   - Buscador global, filtro de urgencia/atención y botón `+ Nuevo cliente`.
   - Ficha de cliente (`/admin/clientes/[id]`): columna izquierda (`WhatsApp`, `Email`, `Notas`, `Mover a etapa`, `Valor estimado COP`), KPIs arriba (`Contratos`, `Valor total`, `Estado`) y 3 pestañas (`Contratos`, `Recordatorios`, `Actividad`).
6. **Generador de Enlaces y Formulario Público (`/f/[slug]`):**
   - Gestión de enlaces en `/admin/campanas` (crear/editar/activar/copiar enlace).
   - Formulario público `/f/[slug]` con diseño propio de landing/campaña (distinto al admin), campos: Nombre, Negocio/Emprendimiento, WhatsApp/Teléfono, Correo, Solución de interés, Qué necesita tu negocio, y **checkbox obligatorio de tratamiento de datos personales** (guardando `privacy_accepted`, `privacy_accepted_at`, `privacy_ip`, `privacy_version`).
   - Notificación por correo al `ADMIN_EMAIL` en segundo plano si SMTP está configurado (sin bloquear el registro si SMTP falla).

## 2. Seams de Prueba (`/tdd`)

1. `campaign-input.ts` / `prospect-input.ts`: validación Zod de enlaces de campaña, envío público de prospectos (exigencia estricta de `privacyAccepted === true`, sanitización de slug, solución válida) y conversión a `ClientInput`.
2. `reminder-input.ts`: validación Zod de recordatorios y cálculo puro de indicadores de urgencia del pipeline (`requieren atención` / `para hoy o lentos` / `pipeline abierto COP`).
3. `currency.ts`: formateo determinista en COP.
4. `work-table-utils.ts`: filtrado, ordenamiento, operadores numéricos y paginación pura para el componente `WorkTable`.

## 3. Criterios de Aceptación

- [x] `npm test`, `npm run typecheck` y `npm run lint` pasan sin errores.
- [x] Migración SQL idempotente en `supabase/migrations/003_campaigns_prospects_crm.sql` con tablas, índices, RLS y campaña de diciembre precargada.
- [x] Toda la UI administrativa y de login usa la paleta oficial Mekanálisis sobre `#F7F5F1` y el logo SVG oficial.
- [x] `/admin/prospectos` muestra los registros en `WorkTable` y permite convertirlos a clientes.
- [x] `/admin/clientes` ofrece `Kanban`, `Lista` y `Resumen` con etapas de `Bd_clientes` y enlace a `/admin/clientes/[id]`.
- [x] `/admin/clientes/[id]` muestra ficha sencilla con acciones directas, KPIs en COP y pestañas `Recordatorios`, `Contratos`, `Actividad`.
- [x] `/admin/campanas` genera/administra enlaces y `/f/[slug]` registra prospectos con aceptación obligatoria de tratamiento de datos personales.
- [x] Documentación actualizada en `02-DOCS/wiki/`.
