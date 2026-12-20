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
  const memoryDrafts=new Map(),pendingGuest=new Map(),guestProjects=new Set();let continuity=newId();
  // A document never inherits a guest scope, even after deliberate reload. Old bytes
  // remain quarantined. sessionStorage is diagnostic only, never ownership proof.
  const remember=()=>{try{session().setItem(continuityKey,JSON.stringify({id:continuity,state:"document-only"}));}catch{}};
  remember();
  const key=owner=>deviceProjectKey(owner,continuity);
  const claimKey=id=>"adigunlightdesign/guest-claim-v4/"+id;
  function readClaim(id=continuity){try{const result=read(claimKey(id));if(result.ok===false)return {blocked:true};if(result.value===null || result.value===undefined)return null;return JSON.parse(result.value) ?? {blocked:true};}catch{return {blocked:true};}}
  const guestOpen=()=>readClaim()===null;
  function readEnvelope(owner){if(owner===null&&!guestOpen())return {};try{return JSON.parse(read(key(owner)).value ?? "{}") ?? {};}catch{return {};}}
  const valid=project=>Boolean(project && validateProject(project).valid);
  return {
    list(owner){const rows=readEnvelope(owner).projects;return Array.isArray(rows)?rows.filter(row=>row?.id && valid(row.project)):[];},
    replace(owner,projects){if(owner===null&&!guestOpen())return false;const saved=write(key(owner),JSON.stringify({...readEnvelope(owner),projects})).ok;if(saved&&owner===null)for(const row of projects)if(valid(row.project))guestProjects.add(row.project.id);return saved;},
    preserveDraft(owner,project){
      if(!valid(project)||(owner===null&&!guestOpen()))return false;
      const draft={project:structuredClone(project),savedAt:new Date().toISOString()};memoryDrafts.set(key(owner),draft);if(owner===null)guestProjects.add(project.id);
      return write(key(owner),JSON.stringify({...readEnvelope(owner),draft})).ok;
    },
    draft(owner){if(owner===null&&!guestOpen())return null;const draft=memoryDrafts.get(key(owner)) ?? readEnvelope(owner).draft;return valid(draft?.project)?structuredClone(draft):null;},
    bindGuestDraft(owner,project){
      if(!owner || !valid(project) || !guestProjects.has(project.id) || !guestOpen())return false;
      const claim={owner,nonce:newId()};
      if(!write(claimKey(continuity),JSON.stringify(claim)).ok)return false;
      const actual=readClaim();if(actual?.owner!==owner || actual?.nonce!==claim.nonce)return false;
      const draft={project:structuredClone(project),savedAt:new Date().toISOString(),continuity,claimNonce:claim.nonce};
      pendingGuest.set(owner,draft);
      return write(key(owner),JSON.stringify({...readEnvelope(owner),pendingGuestDraft:draft})).ok;
    },
    pendingGuestDraft(owner){
      if(!owner)return null;
      const draft=pendingGuest.get(owner) ?? readEnvelope(owner).pendingGuestDraft;
      if(!valid(draft?.project) || !token.test(draft?.continuity ?? "") || typeof draft.claimNonce!=="string")return null;
      const claim=readClaim(draft.continuity);
      return claim?.owner===owner && claim.nonce===draft.claimNonce?structuredClone(draft):null;
    },
    rotateGuest(){continuity=newId();guestProjects.clear();remember();},
    allowGuestReload(){/* Guest scope is deliberately document-only; no transferable reload lease. */},
    currentGuestKey(){return key(null);}
  };
}
