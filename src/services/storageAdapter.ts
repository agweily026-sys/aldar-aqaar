import {AppDatabase} from '../types';
import {createSeedDatabase} from './seedData';

/**
 * Storage Adapter Layer
 * -----------------------------------------------------------------------------
 * The application runs immediately with `LocalStorageAdapter` populated with
 * realistic Arabic luxury real estate seed data.
 *
 * To migrate to multi-device production with Supabase (Auth + PostgreSQL + RLS):
 * 1. Create tables matching AppDatabase collections (`agency_settings`,
 *    `operators`, `field_schemas`, `properties`, `clients`, `contracts`,
 *    `installments`, `payments`, `activity_logs`) with an `org_id` column.
 * 2. Enable Row Level Security (RLS) scoped by `org_id` and operator `role`.
 * 3. Replace `createStorageAdapter()` below with a `SupabaseStorageAdapter`
 *    implementing the exact same `StorageAdapter` interface.
 * -----------------------------------------------------------------------------
 */

export interface StorageAdapter {
  readonly mode: 'local' | 'supabase';
  load(): Promise<AppDatabase>;
  save(data: AppDatabase): Promise<void>;
  reset(): Promise<AppDatabase>;
  exportJson(data: AppDatabase): string;
  importJson(rawJson: string): Promise<AppDatabase>;
}

const STORAGE_KEY = 'aldar_luxury_realestate_eg_v1';

export class LocalStorageAdapter implements StorageAdapter {
  readonly mode = 'local' as const;

  async load(): Promise<AppDatabase> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedDatabase();
        await this.save(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      const fallback = createSeedDatabase();
      // Gracefully merge missing top-level slices if upgrading from older snapshots
      return {
        version: parsed.version ?? fallback.version,
        settings: parsed.settings
          ? {
              ...fallback.settings,
              ...parsed.settings,
              palette: {
                ...fallback.settings.palette,
                ...(parsed.settings.palette ?? {}),
              },
            }
          : fallback.settings,
        operators:
          Array.isArray(parsed.operators) && parsed.operators.length > 0
            ? parsed.operators
            : fallback.operators,
        activeOperatorId: parsed.activeOperatorId ?? fallback.activeOperatorId,
        rolePermissions: parsed.rolePermissions,
        fieldSchemas: parsed.fieldSchemas
          ? {
              property: parsed.fieldSchemas.property ?? fallback.fieldSchemas.property,
              client: parsed.fieldSchemas.client ?? fallback.fieldSchemas.client,
              contract: parsed.fieldSchemas.contract ?? fallback.fieldSchemas.contract,
            }
          : fallback.fieldSchemas,
        properties: Array.isArray(parsed.properties)
          ? parsed.properties
          : fallback.properties,
        clients: Array.isArray(parsed.clients)
          ? parsed.clients
          : fallback.clients,
        contracts: Array.isArray(parsed.contracts)
          ? parsed.contracts
          : fallback.contracts,
        installments: Array.isArray(parsed.installments)
          ? parsed.installments
          : fallback.installments,
        payments: Array.isArray(parsed.payments)
          ? parsed.payments
          : fallback.payments,
        activities: Array.isArray(parsed.activities)
          ? parsed.activities
          : fallback.activities,
      };
    } catch {
      const seed = createSeedDatabase();
      await this.save(seed);
      return seed;
    }
  }

  async save(data: AppDatabase): Promise<void> {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      // Storage quota can fill up if very large base64 images are uploaded
      console.warn('تعذر حفظ البيانات في التخزين المحلي:', error);
    }
  }

  async reset(): Promise<AppDatabase> {
    const seed = createSeedDatabase();
    await this.save(seed);
    return seed;
  }

  exportJson(data: AppDatabase): string {
    return JSON.stringify(data, null, 2);
  }

  async importJson(rawJson: string): Promise<AppDatabase> {
    const parsed = JSON.parse(rawJson) as AppDatabase;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.settings ||
      !Array.isArray(parsed.properties) ||
      !Array.isArray(parsed.clients) ||
      !Array.isArray(parsed.contracts)
    ) {
      throw new Error('بنية ملف النسخة الاحتياطية غير صالحة.');
    }
    await this.save(parsed);
    return parsed;
  }
}

export const SUPABASE_SCHEMA_BLUEPRINT = `-- Supabase PostgreSQL + RLS Production Blueprint
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  settings jsonb not null default '{}'::jsonb,
  field_schemas jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create table operators (
  id uuid primary key references auth.users(id),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null check (role in ('owner','manager','agent','accountant')),
  active boolean not null default true
);

create table properties (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  code text not null,
  title text not null,
  status text not null,
  price numeric not null,
  currency text not null default 'EGP',
  custom_fields jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create table contracts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  parent_contract_id uuid references contracts(id),
  property_id uuid not null references properties(id),
  client_id uuid not null,
  total_amount numeric not null,
  custom_fields jsonb not null default '{}'::jsonb
);

alter table properties enable row level security;
create policy "org_read_properties" on properties
  for select using (
    org_id in (select org_id from operators where id = auth.uid() and active = true)
  );`;

export const storageAdapter: StorageAdapter = new LocalStorageAdapter();
