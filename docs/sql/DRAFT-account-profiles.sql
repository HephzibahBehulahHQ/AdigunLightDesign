-- DRAFT: apply only after reviewed migration approval, after the existing
-- product account/project schema. No global Auth or other product changes.
create table adigunlightdesign.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check(char_length(display_name)<=120),
 avatar_data_url text not null default '' check(
  char_length(avatar_data_url)<=350000 and
  (avatar_data_url='' or avatar_data_url ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$')
 )
);
alter table adigunlightdesign.profiles enable row level security;
revoke all on adigunlightdesign.profiles from public,anon;
grant select,insert,update,delete on adigunlightdesign.profiles to authenticated;
create policy profile_owner on adigunlightdesign.profiles for all to authenticated
using((select auth.uid())=user_id)
with check((select auth.uid())=user_id);
create policy profile_registered_verified on adigunlightdesign.profiles as restrictive
for all to authenticated
using(coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false)=false and (select adigunlightdesign_private.has_verified_session()))
with check(coalesce((select (auth.jwt()->>'is_anonymous')::boolean),false)=false and (select adigunlightdesign_private.has_verified_session()));
