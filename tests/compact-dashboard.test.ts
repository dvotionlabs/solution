import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('History is collapsed and every prior date includes a year and start/end time',()=>{
 const s=read('src/components/portal/CompactSessions.tsx');
 assert.ok(s.includes('initialHistory=false'));
 assert.ok(s.includes('historyOpen&&'));
 assert.ok(s.includes('history.map(row)'));
 assert.ok(s.includes("year:'numeric'"));
 assert.ok(s.includes('clock.format(new Date(b.ends_at))'));
 assert.ok(read('src/app/admin/admin.css').includes('max-height:250px'));
});
test('Coach note authorization is enforced in both API and RLS',()=>{
 const sql=read('db/cgp-coach-notes.sql'),api=read('src/app/api/portal/route.ts');
 assert.ok(sql.includes('enable row level security'));
 assert.ok(sql.includes('active and client_id=(select cgp_private.portal_id())'));
 assert.ok(sql.includes('revoke all on public.cgp_coach_notes from public, anon, authenticated'));
 assert.ok(api.indexOf("if(profile.role!=='admin')")<api.indexOf("if(b.action==='coach-note-save')"));
 assert.ok(api.includes(".eq('client_id',clientId).eq('active',true)"));
 assert.ok(api.includes("action==='coach-note-archive'"));
});
test('Coach can manage notes without changing the existing athlete view',()=>{
 const admin=read('src/components/portal/Admin.tsx'),athlete=read('src/components/portal/Athlete.tsx');
 assert.ok(admin.includes('notes={data.coachNotes||[]} action={action}'));
 assert.ok(!athlete.includes('CoachNotes'));
 assert.ok(read('src/app/api/portal/route.ts').includes('...(isAdmin?{coachNotes}:{})'));
 assert.ok(!athlete.includes('coach-note-save'));
 assert.ok(athlete.includes("if(tab==='wearables')"));
});

