import test from 'node:test'
import assert from 'node:assert/strict'
import {fields} from '../src/invitations.js'
import {encode,preview} from '../public/admin/invitations/csv.js'

test('invitation limits and labels',()=>{
  const row={household:' Del  Río ',display:'José',max:1,lang:'ES'}
  assert.deepEqual(fields(row),['Del  Río','del río','José',1,'ES','',0])
  for(const bad of [{max:0},{max:100},{max:1.2},{display:' '},{lang:'FR'},{disabled:'false'},{notes:'x'.repeat(1001)}])
    assert.throws(()=>fields({...row,...bad}))
})
test('CSV preserves quotes and accents, skips duplicates and invalid guest counts',()=>{
  const row=['García','Ana, Luis',2,'es','A "quote"\nline two']
  const result=preview(encode([row,row,['Lee','Lee',1,'EN',''],['Z','Z',0,'EN','']],true),[{household:' lee '}])
  assert.deepEqual(result.batch,[{household:'García',display:'Ana, Luis',max:2,lang:'ES',notes:row[4],disabled:false}])
  assert.equal(result.report.length,4)
  assert.throws(()=>preview('bad header',[]))
  assert.throws(()=>preview(encode([row],true).slice(0,-1),[]))
})
test('CSV export escapes formulas and import ignores supplied links',()=>{
  const csv=encode([['A','B',3,'EN','=1+1','Disabled','old link']])
  assert.ok(csv.includes("'=1+1"))
  const [r]=preview(csv,[]).batch
  assert.equal(r.disabled,true)
  assert.equal(r.id,undefined)
})
test('timestamps export in UTC and activity is not restored on import',()=>{
  const now='2027-01-02T03:04:05.000Z'
  const csv=encode([['García','Familia García',3,'ES','','Unsent','link',null,null,null],
    ['Ana','Ana',1,'EN','','Submitted','old link',now,now,now]])
  assert.ok(csv.includes('"sent_at","opened_at","submitted_at"'))
  assert.ok(csv.endsWith([now,now,now].map(v=>'"'+v+'"').join(',')))
  assert.ok(!csv.includes('null'))
  const {batch}=preview(csv,[])
  assert.equal(batch.length,2)
  assert.equal(batch[1].submitted_at,undefined)
  assert.equal(preview('household_name,display_name,max_guests,language,notes,status,invitation_link\nLee,Alex,2,EN,,Active,old',[]).batch.length,1)
})
