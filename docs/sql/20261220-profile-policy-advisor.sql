-- Follow-up to the already-applied account profile migration.
-- Preserve the existing table/data/grants and verified product-session gate.
-- Reject anonymous Auth identities explicitly in the owner policy as well.
alter policy profile_owner on adigunlightdesign.profiles
using (
 (select auth.uid())=user_id
 and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false)=false
)
with check (
 (select auth.uid())=user_id
 and coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false)=false
);
alter policy profile_registered_verified on adigunlightdesign.profiles
using (
 coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false)=false
 and (select adigunlightdesign_private.has_verified_session())
)
with check (
 coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false)=false
 and (select adigunlightdesign_private.has_verified_session())
);
