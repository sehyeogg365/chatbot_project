-- Supabase SQL Editor에서 최초 1회 실행. 카카오·Google·이메일은 Auth에서 별도 설정.
begin;

create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    nickname varchar(50),
    notification_email text check (btrim(notification_email) <> ''),
    email_verified_at timestamptz,
    weekly_report_enabled boolean not null default false,
    weekly_report_agreed_at timestamptz,
    preferred_region text,
    preferred_category text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (email_verified_at is null or notification_email is not null),
    check (not weekly_report_enabled or weekly_report_agreed_at is not null)
);

-- 인증 완료는 별도 서버 요청으로 기록한다. 주소 변경 시 기존 인증을 무효화한다.
create function public.update_profile_state() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.updated_at := clock_timestamp();
    if new.notification_email is distinct from old.notification_email then
        new.email_verified_at := null;
    end if;
    if new.weekly_report_enabled and not old.weekly_report_enabled then
        new.weekly_report_agreed_at := new.updated_at;
    end if;
    return new;
end;
$$;

create trigger profile_state before update on public.profiles
for each row execute function public.update_profile_state();

create table public.chat_messages (
    id bigint generated always as identity primary key,
    user_id uuid not null references public.profiles(id) on delete cascade,
    conversation_id uuid not null,
    request_id uuid not null,
    role text not null check (role in ('user', 'assistant')),
    content text not null check (btrim(content) <> ''),
    metadata jsonb not null default '{}' check (jsonb_typeof(metadata) = 'object'),
    created_at timestamptz not null default now(),
    unique (user_id, request_id, role)
);

create index chat_history on public.chat_messages
    (user_id, conversation_id, created_at, id);
create index chat_search_window on public.chat_messages (created_at)
    where role = 'user';

-- 브라우저는 본인 데이터만 조회하고 프로필 일부만 수정한다.
alter table public.profiles enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.profiles, public.chat_messages from public, anon, authenticated;
grant select on public.profiles, public.chat_messages to authenticated;
grant update (nickname, preferred_region, preferred_category, weekly_report_enabled)
    on public.profiles to authenticated;
grant select, update on public.profiles to service_role;
grant select, insert, update on public.chat_messages to service_role;

create policy profile_read on public.profiles for select to authenticated
    using (id = (select auth.uid()));
create policy profile_edit on public.profiles for update to authenticated
    using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy chat_read on public.chat_messages for select to authenticated
    using (user_id = (select auth.uid()));

-- 소셜 제공자의 메타데이터 유무와 관계없이 가입 처리
create function public.create_chat_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
    return new;
end;
$$;
revoke execute on function public.create_chat_profile() from public, anon, authenticated;
create trigger chat_profile_signup after insert on auth.users
for each row execute function public.create_chat_profile();

insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;
commit;
