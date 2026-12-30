import assert from 'node:assert/strict';
import test from 'node:test';
import {createSyntheticDemo1091} from '../../scripts/contacts-pglite-demo-1091.mjs';

test('recette locale : accès uniquement développement, données fictives et lecture SQL',async()=>{
  const original=process.env.NODE_ENV;
  process.env.NODE_ENV='production';
  await assert.rejects(()=>createSyntheticDemo1091(),/Synthetic development database only/);
  process.env.NODE_ENV='development';
  const demo=await createSyntheticDemo1091();
  try {
    const query={q:'',page:1,perPage:25};
    const before=await demo.read(query);
    assert.equal(before.crmIncomplete,true,'default list uses the partial projected reader before a CRM source exists');
    const games=await demo.read({...query,source:'game'});
    assert.equal(games.authorized,true);
    assert.equal(games.partial,true);
    assert.ok(games.total>0);
    const oldName=await demo.read({...query,source:'game',q:'Jean-Pierre'});
    assert.equal(oldName.total,1);
    assert.equal(oldName.rows[0].firstName,'Jean');
    const detail=await demo.read({...query,anchor:oldName.rows[0].id});
    assert.ok(detail.history.length>0);
    await assert.rejects(()=>demo.add('contact@real.example'),/Synthetic address required/);
    await demo.add('ajout@example.test');
    const found=await demo.read({...query,q:'ajout@example.test'});
    assert.equal(found.crmIncomplete,false,'manual contact forces the complete dynamic reader until CRM projection exists');
    assert.equal(found.total,1);
    assert.equal(found.rows[0].email,'ajout@example.test');
    assert.deepEqual(found.rows[0].sourceTypes,['manual']);
    assert.equal((await demo.read(query)).total,before.total+1);
    const id=demo.opaque(found.rows[0].id);
    assert.ok(!id.includes('crm:'));assert.equal(demo.anchor(id),found.rows[0].id);
    assert.equal(demo.anchor('unknown'),null);
  } finally {await demo.close();if(original===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=original;}
});
