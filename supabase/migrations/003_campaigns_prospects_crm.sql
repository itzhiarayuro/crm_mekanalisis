-- Mekanálisis CRM: Campañas, Prospectos, Recordatorios y Actividad de Clientes

alter table clientes
  add column if not exists valor_estimado integer not null default 0;

create table if not exists campaign_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  description text not null,
  badge_text text,
  offer_options jsonb not null default '[]'::jsonb,
  privacy_version text not null default '2026-12-01',
  privacy_text text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists prospectos (
  id uuid primary key default gen_random_uuid(),
  campaign_link_id uuid references campaign_links(id) on delete set null,
  campaign_slug text not null,
  name text not null,
  business_name text,
  phone text not null,
  email text,
  selected_solution text not null,
  estimated_cop integer not null default 0,
  business_need text not null,
  status text not null default 'nuevo',
  converted_client_id uuid references clientes(id) on delete set null,
  privacy_accepted boolean not null default false,
  privacy_accepted_at timestamptz,
  privacy_ip text,
  privacy_user_agent text,
  privacy_version text not null default '2026-12-01',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists client_reminders (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clientes(id) on delete cascade,
  title text not null,
  due_at timestamptz not null,
  kind text not null default 'follow_up',
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists client_activities (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clientes(id) on delete cascade,
  type text not null,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists campaign_links_slug_idx on campaign_links(slug);
create index if not exists prospectos_campaign_idx on prospectos(campaign_slug, created_at desc);
create index if not exists prospectos_status_idx on prospectos(status);
create index if not exists client_reminders_client_idx on client_reminders(client_id, due_at);
create index if not exists client_activities_client_idx on client_activities(client_id, created_at desc);

alter table campaign_links enable row level security;
alter table prospectos enable row level security;
alter table client_reminders enable row level security;
alter table client_activities enable row level security;

insert into campaign_links (
  slug,
  title,
  subtitle,
  description,
  badge_text,
  offer_options,
  privacy_version,
  privacy_text,
  is_active
)
values (
  'diciembre-emprendedores',
  'Digitaliza tu negocio en diciembre',
  'Oferta exclusiva para emprendedores',
  'Durante diciembre quiero abrir una oportunidad para que más negocios puedan digitalizarse sin tener que hacer grandes inversiones. La idea es sencilla: que tengas herramientas digitales que realmente te ayuden a trabajar mejor.',
  'Exclusiva Diciembre',
  '[
    {
      "id": "web-profesional",
      "label": "Página web profesional",
      "priceCop": 5000,
      "billingLabel": "desde $5.000 COP mensuales (pago anual de $60.000 COP)",
      "description": "Presencia profesional para tu negocio, lista para captar clientes."
    },
    {
      "id": "app-personalizada",
      "label": "Aplicación personalizada",
      "priceCop": 50000,
      "billingLabel": "$50.000 COP mensuales",
      "description": "Herramientas para gestionar clientes, ventas, inventario y otros procesos de tu negocio."
    },
    {
      "id": "asesoria",
      "label": "Quiero asesoría para elegir",
      "priceCop": 0,
      "billingLabel": "Diagnóstico sin costo",
      "description": "Cuéntanos qué necesita tu negocio y te recomendamos la mejor opción."
    }
  ]'::jsonb,
  '2026-12-01',
  'Autorizo de manera previa, expresa e informada a Mekanálisis para el tratamiento de mis datos personales con la finalidad de contactarme, enviarme información comercial sobre la solución seleccionada y gestionar mi solicitud conforme a la Ley 1581 de 2012.',
  true
)
on conflict (slug) do nothing;
