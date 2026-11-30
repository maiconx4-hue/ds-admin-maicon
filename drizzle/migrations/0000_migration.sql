create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.authorized_emails (
  email text primary key check (email = lower(email)),
  role app_role not null default 'user',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.authorized_emails to authenticated;
grant all on public.authorized_emails to service_role;
alter table public.authorized_emails enable row level security;
create policy "Admins read" on public.authorized_emails for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert" on public.authorized_emails for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update" on public.authorized_emails for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete" on public.authorized_emails for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Sync roles from authorized_emails to user_roles
create or replace function public.sync_roles_for_email(_email text)
returns void language plpgsql security definer set search_path = public
as $$
declare uid uuid; r app_role;
begin
  select id into uid from auth.users where lower(email) = lower(_email) limit 1;
  if uid is null then return; end if;
  delete from public.user_roles where user_id = uid;
  select role into r from public.authorized_emails where email = lower(_email);
  if r is not null then
    insert into public.user_roles (user_id, role) values (uid, r);
    if r = 'admin' then insert into public.user_roles (user_id, role) values (uid, 'user') on conflict do nothing; end if;
  end if;
end $$;
revoke execute on function public.sync_roles_for_email(text) from public, anon, authenticated;

create or replace function public.on_authorized_emails_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op in ('DELETE','UPDATE') then perform public.sync_roles_for_email(old.email); end if;
  if tg_op in ('INSERT','UPDATE') then perform public.sync_roles_for_email(new.email); end if;
  return null;
end $$;
create trigger authorized_emails_sync after insert or update or delete on public.authorized_emails
for each row execute function public.on_authorized_emails_change();

create or replace function public.handle_new_user_roles()
returns trigger language plpgsql security definer set search_path = public
as $$ begin perform public.sync_roles_for_email(new.email); return new; end $$;
create trigger on_auth_user_created_roles after insert on auth.users
for each row execute function public.handle_new_user_roles();