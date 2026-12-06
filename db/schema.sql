-- Esquema del CRM de finanzas. Idempotente: se puede ejecutar varias veces.
-- Regla central: los montos SIEMPRE son positivos; el signo lo da el tipo de movimiento.

create table if not exists accounts (
  id              serial primary key,
  name            text not null unique,
  kind            text not null default 'banco' check (kind in ('efectivo', 'banco', 'billetera', 'inversion')),
  currency        text not null default 'COP' check (currency in ('COP', 'USD')),
  opening_balance numeric(14, 2) not null default 0,
  archived        boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists debts (
  id              serial primary key,
  name            text not null unique,
  opening_balance numeric(14, 2) not null default 0,
  rate_ea         numeric(5, 2) not null default 0,
  min_payment     numeric(14, 2),
  due_day         int check (due_day between 1 and 31),
  notes           text,
  archived        boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists transactions (
  id            serial primary key,
  date          date not null,
  type          text not null check (type in ('ingreso', 'gasto', 'transferencia', 'pago_deuda')),
  amount        numeric(14, 2) not null check (amount > 0),
  account_id    int references accounts (id),
  to_account_id int references accounts (id),
  to_amount     numeric(14, 2) check (to_amount > 0),
  debt_id       int references debts (id),
  category      text,
  description   text,
  source        text not null default 'web' check (source in ('web', 'whatsapp')),
  created_at    timestamptz not null default now()
);
create index if not exists transactions_date_idx on transactions (date desc, id desc);

create table if not exists invoices (
  id           serial primary key,
  number       int not null unique,
  client_name  text not null,
  client_doc   text,
  client_email text,
  concept      text not null,
  amount       numeric(14, 2) not null check (amount > 0),
  currency     text not null default 'COP' check (currency in ('COP', 'USD')),
  issued_on    date not null,
  due_on       date,
  status       text not null default 'borrador' check (status in ('borrador', 'enviada', 'pagada')),
  sent_at      timestamptz,
  paid_at      timestamptz,
  created_at   timestamptz not null default now()
);

create table if not exists settings (
  key   text primary key,
  value text not null
);

create table if not exists wa_messages (
  id         serial primary key,
  wa_id      text unique,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);

create table if not exists login_attempts (
  id         serial primary key,
  ip         text not null,
  ok         boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_ip_idx on login_attempts (ip, created_at desc);

insert into settings (key, value) values ('trm', '4000'), ('goal_usd', '100000')
on conflict (key) do nothing;

-- Work: ofertas de trabajo y hojas de vida (/crm/work).
create table if not exists resumes (
  id         serial primary key,
  name       text not null unique,
  focus      text not null,
  url        text,
  archived   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists jobs (
  id          serial primary key,
  source      text not null default 'linkedin',
  dedupe_key  text not null unique,
  url         text not null,
  title       text not null,
  company     text,
  location    text,
  description text,
  posted_on   date,
  segment     text check (segment in ('forward_deployed', 'ai_automation', 'full_stack', 'solutions', 'other')),
  fit         int check (fit between 0 and 100),
  resume_id   int references resumes (id),
  reason      text,
  status      text not null default 'new' check (status in ('new', 'saved', 'applied', 'discarded')),
  created_at  timestamptz not null default now()
);
create index if not exists jobs_status_idx on jobs (status, fit desc nulls last);

-- Contenido de cada hoja de vida (formato JSON Resume, ver src/lib/crm/resume-schema.ts).
alter table resumes add column if not exists data jsonb;

-- Búsquedas de LinkedIn que alimentan Work (ofertas) y Clients (prospectos), y sus ejecuciones en Apify.
create table if not exists searches (
  id         serial primary key,
  kind       text not null check (kind in ('jobs', 'clients')),
  label      text not null,
  url        text not null,
  created_at timestamptz not null default now()
);

create table if not exists scans (
  id         serial primary key,
  kind       text not null check (kind in ('jobs', 'clients')),
  run_id     text not null unique,
  dataset_id text not null,
  status     text not null default 'running' check (status in ('running', 'done', 'failed')),
  found      int,
  added      int,
  created_at timestamptz not null default now()
);

-- Clients: empresas que publican vacantes de automatización o IA (señal de que tienen la necesidad).
create table if not exists leads (
  id            serial primary key,
  dedupe_key    text not null unique,
  company       text not null,
  website       text,
  linkedin_url  text,
  industry      text,
  employees     int,
  about         text,
  signal        text,
  signal_url    text,
  signal_detail text,
  contact_name  text,
  contact_title text,
  contact_url   text,
  fit           int check (fit between 0 and 100),
  angle         text,
  reason        text,
  status        text not null default 'new' check (status in ('new', 'contacted', 'replied', 'won', 'discarded')),
  created_at    timestamptz not null default now()
);
create index if not exists leads_status_idx on leads (status, fit desc nulls last);

-- Prueba A/B de mensajes: cada prospecto recibe una variante al entrar y un mensaje redactado en ese estilo.
alter table leads add column if not exists location text;
alter table leads add column if not exists variant text check (variant in ('a', 'b'));
alter table leads add column if not exists message text;
