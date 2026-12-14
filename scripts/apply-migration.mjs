#!/usr/bin/env node
// Voert één database-aanpassing uit de map supabase/migrations/ uit op het live Supabase-project, via
// de migratie-API (AGENTS.md, "Merge en uitrol"). De Supabase-beheersleutel zit in de omgeving: de
// proxy voegt hem toe, dit script ziet hem nooit. Alleen bestanden uit supabase/migrations/, en nooit
// twee keer: een aanpassing met dezelfde naam die al is uitgevoerd, wordt overgeslagen.
//
//   node scripts/apply-migration.mjs supabase/migrations/20261215090000_hook_parts.sql
import {readFileSync,realpathSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {basename,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const PROJECT='naxjrskfdedwvoeltigs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const DIR=resolve(ROOT,'supabase/migrations');

// Het bestand moet echt in supabase/migrations/ staan (geen ../ of symbolische link naar elders) en
// heten als <14 cijfers>_<naam>.sql. Geeft de naam die de migratie-API vastlegt.
export function migrationName(file,{root=ROOT}={}){
  const dir=resolve(root,'supabase/migrations');
  let real;try{real=realpathSync(resolve(root,file));}catch{throw Error('Bestand niet gevonden: '+file);}
  if(dirname(real)!==realpathSync(dir))throw Error('Alleen bestanden uit supabase/migrations/');
  const m=/^(\d{14})_([a-z0-9_]{1,60})\.sql$/.exec(basename(real));
  if(!m)throw Error('Naam moet zijn: <14 cijfers>_<naam>.sql');
  return {path:real,version:m[1],name:m[2]};
}
// Al uitgevoerd: de API legt de naam vast (met een eigen versienummer), dus de naam beslist.
export const alreadyApplied=(applied,name)=>Array.isArray(applied)&&applied.some(a=>a&&a.name===name);

function api(method,path,body){
  const args=['-sS','--fail-with-body','-X',method,'https://api.supabase.com/v1/projects/'+PROJECT+path,'-H','Content-Type: application/json'];
  if(body!==undefined)args.push('--data-binary','@-');
  const out=execFileSync('curl',args,{input:body===undefined?undefined:JSON.stringify(body),encoding:'utf8',maxBuffer:8*1024*1024});
  return out.trim()?JSON.parse(out):null;
}

async function main(){
  const file=process.argv[2];
  if(!file||process.argv.length>3){console.error('Gebruik: node scripts/apply-migration.mjs supabase/migrations/<bestand>.sql');process.exit(2);}
  const {path,name}=migrationName(file);
  if(alreadyApplied(api('GET','/database/migrations'),name)){console.log('Al uitgevoerd: '+name);return;}
  api('POST','/database/migrations',{name,query:readFileSync(path,'utf8')});
  if(!alreadyApplied(api('GET','/database/migrations'),name))throw Error('Uitgevoerd, maar niet terug te vinden in de lijst: '+name);
  console.log('Uitgevoerd: '+name);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(String(e.message||e).slice(0,500));process.exit(1);});
