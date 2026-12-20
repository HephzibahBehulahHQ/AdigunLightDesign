import {readBrowserStorage,writeBrowserStorage} from "../domain/browser-storage.js";
import {validateProject} from "../domain/project.js";

// A stable verified ID, never an email, defines the local namespace. Legacy data
// is left untouched: its former owner cannot be established from the old key.
export function deviceProjectKey(owner){
  if(owner!==null && (typeof owner!=="string" || !owner || owner.length>200))throw new Error("Invalid project owner");
  return "adigunlightdesign/device-projects-v2/"+(owner===null ? "guest" : "user/"+encodeURIComponent(owner));
}
export function createDeviceProjectStore({read=readBrowserStorage,write=writeBrowserStorage}={}){
  const memoryDrafts=new Map();
  function readEnvelope(owner){try{return JSON.parse(read(deviceProjectKey(owner)).value ?? "{}") ?? {};}catch{return {};}}
  const valid=project=>Boolean(project && validateProject(project).valid);
  return {
    legacy(){try{const rows=JSON.parse(read("adigunlightdesign/saved-projects-v1").value ?? "{}").projects;return Array.isArray(rows)?rows.filter(row=>row?.id && valid(row.project)):[];}catch{return [];}},
    list(owner){const rows=readEnvelope(owner).projects;return Array.isArray(rows)?rows.filter(row=>row?.id && valid(row.project)):[];},
    replace(owner,projects){const old=readEnvelope(owner);return write(deviceProjectKey(owner),JSON.stringify({...old,projects})).ok;},
    preserveDraft(owner,project){
      if(!valid(project))return false;
      const draft={project:structuredClone(project),savedAt:new Date().toISOString()};
      memoryDrafts.set(deviceProjectKey(owner),draft);
      return write(deviceProjectKey(owner),JSON.stringify({...readEnvelope(owner),draft})).ok;
    },
    draft(owner){const draft=memoryDrafts.get(deviceProjectKey(owner)) ?? readEnvelope(owner).draft;return valid(draft?.project)?structuredClone(draft):null;}
  };
}
