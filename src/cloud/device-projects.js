import {readBrowserStorage,writeBrowserStorage} from "../domain/browser-storage.js";
import {validateProject} from "../domain/project.js";

const continuityKey="adigunlightdesign/guest-continuity-v3";
const token=/^[a-zA-Z0-9-]{20,100}$/;
export function deviceProjectKey(owner,continuity){
  if(owner!==null && (typeof owner!=="string" || !owner || owner.length>200))throw new Error("Invalid project owner");
  if(owner===null){if(!token.test(continuity ?? ""))throw new Error("Guest continuity required");return "adigunlightdesign/device-projects-v3/guest/"+continuity;}
  return "adigunlightdesign/device-projects-v2/user/"+encodeURIComponent(owner);
}
export function createDeviceProjectStore({read=readBrowserStorage,write=writeBrowserStorage,session=()=>globalThis.sessionStorage,newId=()=>crypto.randomUUID()}={}){
  const memoryDrafts=new Map(),pendingGuest=new Map();let continuity=newId();
  try{const old=JSON.parse(session().getItem(continuityKey) ?? "null");if(old?.state==="reload-safe"&&token.test(old.id))continuity=old.id;session().setItem(continuityKey,JSON.stringify({id:continuity,state:"active"}));}catch{continuity=newId();}
  const key=owner=>deviceProjectKey(owner,continuity);
  function readEnvelope(owner){try{return JSON.parse(read(key(owner)).value ?? "{}") ?? {};}catch{return {};}}
  const valid=project=>Boolean(project && validateProject(project).valid);
  return {
    list(owner){const rows=readEnvelope(owner).projects;return Array.isArray(rows)?rows.filter(row=>row?.id && valid(row.project)):[];},
    replace(owner,projects){return write(key(owner),JSON.stringify({...readEnvelope(owner),projects})).ok;},
    preserveDraft(owner,project){
      if(!valid(project))return false;
      const draft={project:structuredClone(project),savedAt:new Date().toISOString()};memoryDrafts.set(key(owner),draft);
      return write(key(owner),JSON.stringify({...readEnvelope(owner),draft})).ok;
    },
    draft(owner){const draft=memoryDrafts.get(key(owner)) ?? readEnvelope(owner).draft;return valid(draft?.project)?structuredClone(draft):null;},
    bindGuestDraft(owner,project){
      if(!owner || !valid(project))return false;
      const draft={project:structuredClone(project),savedAt:new Date().toISOString(),continuity};pendingGuest.set(owner,draft);
      return write(key(owner),JSON.stringify({...readEnvelope(owner),pendingGuestDraft:draft})).ok;
    },
    pendingGuestDraft(owner){if(!owner)return null;const draft=pendingGuest.get(owner) ?? readEnvelope(owner).pendingGuestDraft;return valid(draft?.project)?structuredClone(draft):null;},
    rotateGuest(){continuity=newId();try{session().setItem(continuityKey,JSON.stringify({id:continuity,state:"active"}));}catch{}},
    allowGuestReload(){try{session().setItem(continuityKey,JSON.stringify({id:continuity,state:"reload-safe"}));}catch{}},
    currentGuestKey(){return key(null);}
  };
}
