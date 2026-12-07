-- Run this in Supabase Dashboard > SQL Editor.
create table if not exists public.customer_policy_acceptances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  policy_version text not null,
  accepted boolean not null default false,
  accepted_at timestamptz,
  method text,
  email text,
  phone_number text
);

alter table public.customer_policy_acceptances enable row level security;

drop policy if exists "Customers can read their own policy acceptance" on public.customer_policy_acceptances;
create policy "Customers can read their own policy acceptance"
  on public.customer_policy_acceptances for select
  to authenticated using (auth.uid() = user_id);

drop policy if exists "Customers can insert their own policy acceptance" on public.customer_policy_acceptances;
create policy "Customers can insert their own policy acceptance"
  on public.customer_policy_acceptances for insert
  to authenticated with check (auth.uid() = user_id);

drop policy if exists "Customers can update their own policy acceptance" on public.customer_policy_acceptances;
create policy "Customers can update their own policy acceptance"
  on public.customer_policy_acceptances for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
