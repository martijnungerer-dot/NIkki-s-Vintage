import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {migrationName,alreadyApplied} from '../scripts/apply-migration.mjs';
// The only way agents change the live database (AGENTS.md, "Merge en uitrol"): a file from
// supabase/migrations/, never anything else, and never the same change twice.
test('only a migration file from supabase/migrations/ can be applied, and never twice',async()=>{
  const root=await mkdtemp(join(tmpdir(),'gsf-migr-'));
  try{
    await mkdir(join(root,'supabase/migrations'),{recursive:true});await mkdir(join(root,'elders'));
    await writeFile(join(root,'supabase/migrations/20261215090000_hook_parts.sql'),'select 1;');
    await writeFile(join(root,'supabase/migrations/notes.sql'),'select 1;');
    await writeFile(join(root,'elders/20261215090000_drop.sql'),'drop table x;');
    await symlink(join(root,'elders/20261215090000_drop.sql'),join(root,'supabase/migrations/20261215090001_link.sql'));
    assert.deepEqual({...migrationName('supabase/migrations/20261215090000_hook_parts.sql',{root}),path:undefined},{path:undefined,version:'20261215090000',name:'hook_parts'});
    assert.throws(()=>migrationName('elders/20261215090000_drop.sql',{root}),/Alleen bestanden uit supabase\/migrations/);
    assert.throws(()=>migrationName('supabase/migrations/../../elders/20261215090000_drop.sql',{root}),/Alleen bestanden/);
    assert.throws(()=>migrationName('supabase/migrations/20261215090001_link.sql',{root}),/Alleen bestanden/,'a link to a file elsewhere is refused');
    assert.throws(()=>migrationName('supabase/migrations/notes.sql',{root}),/Naam moet zijn/);
    assert.throws(()=>migrationName('supabase/migrations/bestaat-niet.sql',{root}),/niet gevonden/);
    assert.equal(alreadyApplied([{version:'20261214171500',name:'garment_hooks'}],'garment_hooks'),true);
    assert.equal(alreadyApplied([{version:'20261214171500',name:'garment_hooks'}],'hook_parts'),false);
    assert.equal(alreadyApplied(null,'hook_parts'),false);
  }finally{await rm(root,{recursive:true,force:true});}
});
