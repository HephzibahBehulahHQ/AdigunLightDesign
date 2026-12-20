import {validateProject} from "./project.js";
import {projectJson} from "../export/formats.js";

export function namedNativeSnapshot(project,name,{copy=false,newId=()=>crypto.randomUUID()}={}){
  const title=typeof name==="string"?name.trim():"";
  if(!title || Array.from(title).length>120)throw new Error("saveInvalidName");
  const next=structuredClone(project);
  if(copy)next.id=newId();
  if(copy || title!==next.name)next.updatedAt=new Date().toISOString();
  next.name=title;
  if(new TextEncoder().encode(projectJson(next)).length>5_000_000)throw new Error("saveTooLarge");
  if(!validateProject(next).valid)throw new Error("cloudInvalidProject");
  return next;
}
export function nativeFileName(name){
  const stem=String(name).trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g,"-").replace(/[. ]+$/g,"");
  if(!stem)throw new Error("saveInvalidName");
  return /\.ald\.json$/i.test(stem)?stem:stem+".ald.json";
}
export async function saveNativeProjectFile(project,{picker=globalThis.showSaveFilePicker?.bind(globalThis),download,canCommit=()=>true,beforeWrite=async()=>{}}={}){
  const content=projectJson(project),name=nativeFileName(project.name);
  if(!canCommit())throw new Error("cloudSessionChanged");
  if(!picker){if(typeof download!=="function")throw new Error("saveFailed");download(content,name,"application/json");return {durable:false,name};}
  // Called before the first await: preserve the browser's real user activation.
  const handle=await picker({suggestedName:name,excludeAcceptAllOption:true,types:[{description:"AdigunLightDesign project",accept:{"application/json":[".ald.json"]}}]});
  if(!canCommit())throw new Error("cloudSessionChanged");
  await beforeWrite();
  if(!canCommit())throw new Error("cloudSessionChanged");
  const writable=await handle.createWritable();
  try{
    if(!canCommit())throw new Error("cloudSessionChanged");
    await writable.write(content);
    if(!canCommit())throw new Error("cloudSessionChanged");
    await writable.close();
    return {durable:true,name};
  }catch(error){try{await writable.abort();}catch{/* Preserve the original failure. */}throw error;}
}
