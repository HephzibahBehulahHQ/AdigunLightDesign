import {readFileSync,realpathSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inspectReleaseGate} from './product-release-gate.mjs';
const manifest='development/lightdesign-reviewed-release.json';
export const reviewedAuthorization='owner-bounded-public-seo-pwa-sitemap-lightdesign-20261230-v2';
export const reviewedScope='Public canonical SEO metadata, robots.txt and sitemap.xml discovery, Chrome-installable PWA manifest/icons, and static response headers; no runtime or account behavior changes.';
export function inventory(root=process.cwd()){return execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(p=>p&&p!==manifest).sort();}
export function fingerprint(files,root=process.cwd()){const h=createHash('sha256');for(const p of files){if(typeof p!=='string'||isAbsolute(p)||p.split(/[\\/]/).includes('..'))throw Error('Escaping source path');const full=realpathSync(resolve(root,p)),rel=relative(realpathSync(root),full);if(isAbsolute(rel)||rel.startsWith('..')||!statSync(full).isFile())throw Error('Escaping source file');h.update(p+'\0');h.update(readFileSync(full));}return h.digest('hex');}
export function review(record,gate,root=process.cwd()){try{const canonical=inspectReleaseGate(gate,{root});return {allowed:record.product==='AdigunLightDesign'&&gate.product==='AdigunLightDesign'&&record.authorization===reviewedAuthorization&&record.scope===reviewedScope&&canonical.errors.length===0&&JSON.stringify(record.files)===JSON.stringify(inventory(root))&&record.sha256===fingerprint(record.files,root)&&JSON.stringify([...record.allowedPending].sort())===JSON.stringify([...canonical.pending].sort()),canonicalGatesPassed:canonical.releaseAllowed,pending:canonical.pending};}catch{return {allowed:false};}}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const result=review(JSON.parse(readFileSync(manifest)),JSON.parse(readFileSync('development/release-gate.json')));console.log(JSON.stringify(result));if(!result.allowed)process.exitCode=1;}
