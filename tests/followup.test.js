import {test} from 'node:test'
import assert from 'node:assert/strict'
import {followUps,waitingDays} from '../public/admin/invitations/followup.js'

const now=Date.parse('2026-12-15T12:00:00Z')
const ago=days=>new Date(now-days*86400000).toISOString()
test('follow-up thresholds include exact dates, using sent first and oldest first',()=>{
  const week={sent_at:ago(7),opened_at:ago(1)}
  const fortnight={opened_at:ago(14)}
  const older={sent_at:ago(16)}
  const fresh={sent_at:new Date(now-7*86400000+1).toISOString()}
  const rows=[fresh,week,fortnight,older]
  assert.deepEqual(followUps(rows,7,now),[older,fortnight,week])
  assert.deepEqual(followUps(rows,14,now),[older,fortnight])
  assert.equal(waitingDays(fresh,now),6)
  assert.equal(rows[0],fresh)
})
test('irrelevant invitations never appear in follow-up results',()=>{
  const sent_at=ago(20)
  const rows=[{}, {sent_at,disabled:true},{sent_at,archived_at:ago(2)},{sent_at,submitted:true},
    {sent_at,submitted_at:ago(19)},{sent_at:ago(-1)},{opened_at:'invalid'}]
  assert.deepEqual(followUps(rows,7,now),[])
})
