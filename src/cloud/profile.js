const allowedAvatar=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export function profileValue(value){
  const displayName=typeof value?.displayName==="string"?value.displayName.trim():"";
  const avatar=typeof value?.avatar==="string"?value.avatar:"";
  if(displayName.length>120 || avatar.length>350000 || avatar && !allowedAvatar.test(avatar))throw new Error("profileInvalid");
  return {displayName,avatar};
}
export function createProfileStore({client,withUser}){
 const table=()=>client.schema("adigunlightdesign").from("profiles");
 async function result(query){const response=await query;if(response.error?.code==="PGRST106" || response.error?.code==="42P01" || response.error?.code==="PGRST205")throw new Error("profileUnavailable");if(response.error)throw new Error("cloudRequestFailed");return response.data;}
 return {
  read(){return withUser(async owner=>{const row=await result(table().select("display_name,avatar_data_url").eq("user_id",owner).maybeSingle());return profileValue({displayName:row?.display_name,avatar:row?.avatar_data_url});});},
  save(value){const profile=profileValue(value);return withUser(async owner=>{const row=await result(table().upsert({user_id:owner,display_name:profile.displayName,avatar_data_url:profile.avatar},{onConflict:"user_id"}).select("display_name,avatar_data_url").single());return profileValue({displayName:row.display_name,avatar:row.avatar_data_url});});}
 };
}
