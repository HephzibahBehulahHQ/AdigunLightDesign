-- Disposable PostgreSQL fixture; no real user, mail, hosted database or secrets.
create role anon;
create role authenticated;
create schema auth;
create schema extensions;
create extension pgcrypto schema extensions;
create table auth.users(id uuid primary key,email text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
grant usage on schema auth to authenticated,anon;
\i /work/docs/sql/product-accounts.sql
\i /work/docs/sql/cloud-project-storage.sql
\i /work/docs/sql/require-verified-product-session.sql
\i /work/docs/sql/DRAFT-account-profiles.sql
\i /work/docs/sql/20261220-profile-policy-advisor.sql
insert into auth.users values ('11111111-1111-4111-a111-111111111111','a@example.test'),('22222222-2222-4222-a222-222222222222','b@example.test');
insert into auth.sessions values ('33333333-3333-4333-a333-333333333333','11111111-1111-4111-a111-111111111111'),('44444444-4444-4444-a444-444444444444','22222222-2222-4222-a222-222222222222');
insert into adigunlightdesign_private.product_accounts(user_id,login_email,password_hash) select id,email,'test-only-no-real-password' from auth.users;
insert into adigunlightdesign_private.verified_sessions(session_id,user_id,expires_at) select id,user_id,statement_timestamp()+interval '1 hour' from auth.sessions;
insert into adigunlightdesign.projects(id,owner_id,title,document) values ('aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa','11111111-1111-4111-a111-111111111111','A project','{"schemaVersion":1,"id":"A"}'),('bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb','22222222-2222-4222-a222-222222222222','B project','{"schemaVersion":1,"id":"B"}');
set request.jwt.claims='{"sub":"11111111-1111-4111-a111-111111111111","session_id":"33333333-3333-4333-a333-333333333333","is_anonymous":false}';
set role authenticated;
do $$ declare affected integer; begin
 assert (select count(*)=1 from adigunlightdesign.projects),'A list only own';
 assert not exists(select 1 from adigunlightdesign.projects where id='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'),'A direct B read denied';
 update adigunlightdesign.projects set title='forged' where id='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';get diagnostics affected=row_count;assert affected=0,'A overwrite B denied';
 delete from adigunlightdesign.projects where id='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';get diagnostics affected=row_count;assert affected=0,'A delete B denied';
 begin insert into adigunlightdesign.projects(owner_id,title,document) values('22222222-2222-4222-a222-222222222222','forged','{"schemaVersion":1,"id":"forged"}');raise exception 'forged owner accepted';exception when insufficient_privilege then null;end;
 insert into adigunlightdesign.profiles(user_id,display_name) values ('11111111-1111-4111-a111-111111111111','A profile');
 begin update adigunlightdesign.profiles set avatar_data_url='data:image/svg+xml;base64,AAAA';raise exception 'SVG accepted';exception when check_violation then null;end;
 update adigunlightdesign.projects set title='revision2' where id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa' and revision=1;
 assert (select revision=2 from adigunlightdesign.projects where id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'),'revision increments';
 update adigunlightdesign.projects set title='stale' where id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa' and revision=1;get diagnostics affected=row_count;assert affected=0,'stale overwrite denied';
end $$;
reset role;
set request.jwt.claims='{"sub":"22222222-2222-4222-a222-222222222222","session_id":"44444444-4444-4444-a444-444444444444","is_anonymous":false}';
set role authenticated;
do $$ begin
 assert (select count(*)=1 from adigunlightdesign.projects),'B list only own';
 assert not exists(select 1 from adigunlightdesign.projects where id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'),'B direct A denied';
 assert not exists(select 1 from adigunlightdesign.profiles),'B cannot read A profile';
 insert into adigunlightdesign.profiles(user_id,display_name) values('22222222-2222-4222-a222-222222222222','B profile');
 assert (select count(*)=1 from adigunlightdesign.profiles),'B profile separate';
end $$;
reset role;
set request.jwt.claims='{"sub":"11111111-1111-4111-a111-111111111111","session_id":"33333333-3333-4333-a333-333333333333","is_anonymous":true}';
set role authenticated;
do $$ begin assert not exists(select 1 from adigunlightdesign.projects),'anonymous Auth cannot read projects';assert not exists(select 1 from adigunlightdesign.profiles),'anonymous Auth cannot read profiles';end $$;
reset role;
set request.jwt.claims='{"sub":"11111111-1111-4111-a111-111111111111","session_id":"99999999-9999-4999-a999-999999999999","is_anonymous":false}';
set role authenticated;
do $$ begin assert not exists(select 1 from adigunlightdesign.projects),'unverified session denied projects';assert not exists(select 1 from adigunlightdesign.profiles),'unverified session denied profiles';end $$;
reset role;
set role anon;
do $$ begin begin perform 1 from adigunlightdesign.projects;raise exception 'unauthenticated role read accepted';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'PASS: actual PostgreSQL owner isolation, profile policies, anonymous/unverified denial and revision constraints' as result;

-- Simulate the separately observed hosted ACL drift, then apply only the proposed correction.
grant all on table adigunlightdesign.projects to public, anon;
create temporary table policies_before as select policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='adigunlightdesign' and tablename='projects';
do $$ begin assert has_table_privilege('anon','adigunlightdesign.projects','SELECT'),'fixture must reproduce anon SELECT grant';end $$;
\i /work/docs/sql/20261220-project-anon-grants.sql
do $$ declare privilege text; begin
 foreach privilege in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
  assert not has_table_privilege('anon','adigunlightdesign.projects',privilege),'anon still has '||privilege;
 end loop;
 foreach privilege in array array['SELECT','INSERT','UPDATE','DELETE'] loop
  assert has_table_privilege('authenticated','adigunlightdesign.projects',privilege),'authenticated lost '||privilege;
 end loop;
 assert (select relrowsecurity from pg_class where oid='adigunlightdesign.projects'::regclass),'RLS changed';
 assert not exists((select * from policies_before except select policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='adigunlightdesign' and tablename='projects') union all (select policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='adigunlightdesign' and tablename='projects' except select * from policies_before)),'policies changed';
end $$;
select 'PASS: anon/Public project grants removed; authenticated CRUD and exact RLS policies unchanged' as result;
