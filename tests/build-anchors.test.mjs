import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {replaceExactly} from '../scripts/build-anchors.mjs';
const root=new URL('../',import.meta.url);
async function fixture(run) {
  const dir=await mkdtemp(join(tmpdir(),'nikki-build-'));
  try {
    for(const name of ['scripts','concept','app','package.json'])await cp(new URL(name,root),join(dir,name),{recursive:true});
    await run(dir);
  }finally{await rm(dir,{recursive:true,force:true});}
}
const build=dir=>spawnSync(process.execPath,['scripts/build-cloud.mjs'],{cwd:dir,encoding:'utf8',timeout:20000});
test('exact anchors reject ambiguity and insert code literally',()=>{
  assert.equal(replaceExactly('one MARK two','MARK','$& $$',{file:'fixture'}),'one $& $$ two');
  assert.throws(()=>replaceExactly('absent','MARK','x',{file:'fixture'}),/fixture.*expected 1.*found 0/);
  assert.throws(()=>replaceExactly('MARK MARK','MARK','x',{file:'fixture'}),/expected 1.*found 2/);
});
const cases=[
 ['duplicate option B script','concept/ontdekken-optie-b.html','<script>','<script></script><script>',/ontdekken-optie-b.html.*expected one store script/],
 ['missing intake script slot','app/intake/intake.html','/*INTAKE_SCRIPT*/','',/app\/intake\/intake.html.*expected one.*INTAKE_SCRIPT/],
 ['duplicated intake style slot','app/intake/intake.html','/*INTAKE_STYLE*/','/*INTAKE_STYLE*/ /*INTAKE_STYLE*/',/app\/intake\/intake.html.*expected one.*INTAKE_STYLE/],
 ['closing script tag inside the intake code','app/intake/steps.js','// Nieuw stuk als gesprek','// </script> Nieuw stuk als gesprek',/app\/intake.*closing script tag/]
];
for(const [name,file,from,to,error] of cases)test('build fails loudly: '+name,()=>fixture(async dir=>{
  const p=join(dir,file);await writeFile(p,(await readFile(p,'utf8')).replace(from,to));
  const result=build(dir);assert.notEqual(result.status,0);assert.match(result.stderr,error);
}));
