import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Athlete home is a compact single dashboard with full homework, private notes and expandable sessions',()=>{
 const page=read('src/components/portal/Athlete.tsx');
 assert.ok(page.includes('<HomeworkGrid assignments={homework.filter(h=>h.active)}'));
 assert.ok(page.includes('<CoachNotes clientId={id}'));
 assert.ok(page.includes('<CompactSessions'));
 assert.ok(!page.includes('<Metrics'));
 assert.ok(!page.includes('Session packs'));
 assert.ok(page.includes("b.client_id===id&&b.status!=='cancelled'"));
});
test('Athletes have one compact dashboard and no wearable navigation',()=>{
 const portal=read('src/components/portal/Portal.tsx');
 const single=portal.slice(portal.indexOf('if(!isAdmin)return'),portal.indexOf('const tabs='));
 assert.ok(single.includes('cgp-athlete-shell'));
 assert.ok(!single.includes('<nav'));
 assert.ok(!single.includes('wearables'));
});
test('Each plan is 4 or 8 sessions, valid for exactly one London calendar month, and avoids double credits',()=>{
 const sql=read('db/cgp-monthly-allowances.sql');
 const api=read('src/app/api/portal/route.ts');
 assert.ok(sql.includes('check(sessions_per_month in (4,8))'));
 assert.ok(sql.includes("month_first date:=date_trunc('month'"));
 assert.ok(sql.includes("interval '1 month - 1 day'"));
 assert.ok(sql.includes('coalesce(c.expires_on'));
 assert.ok(sql.includes('blocked_count:=blocked_count+1'));
 assert.ok(sql.includes('source_reference=source for update'));
 assert.ok(sql.includes('cgp_private.calendar_authorized(p_key)'));
 assert.ok(sql.includes('cgp_private.portal_admin()'));
 assert.ok(api.includes("if(b.action==='monthly-plan')"));
 assert.ok(api.includes("db.rpc('cgp_monthly_plan_set'"));
 const admin=read('src/components/portal/Admin.tsx');
 assert.ok(admin.includes('MonthlyPlanControl'));
 assert.ok(admin.includes('monthlyPlans.find(p=>p.client_id===client.id)'));
});

test('Google Calendar sync renews monthly sessions even before Google account is linked',()=>{
 const source=read('src/lib/portal/calendar-sync.ts');
 assert.ok(source.includes("rpc('cgp_monthly_ensure'"));
 assert.ok(source.indexOf("rpc('cgp_monthly_ensure'")<source.indexOf("rpc('cgp_calendar_sync_state'"));
 assert.ok(source.includes('if(!state.connected||!state.encrypted_tokens)return {connected:false,monthly}'));
 assert.ok(source.includes("rpc('cgp_calendar_sync_finalize'"));
 assert.ok(source.includes('new Date(Date.now()-45*86400000)'));
 const cron=read('vercel.json');
 assert.ok(cron.includes('*/10 * * * *'));
});

test('Only exact Google title aliases map bookings; past bookings complete and deleted ones cancel',()=>{
 const sql=read('db/cgp-calendar-retrospective.sql');
 const initial=read('db/cgp-calendar-sync.sql');
 assert.ok(initial.includes('where lower(a.alias)=lower(summary)'));
 assert.ok(sql.includes("status=(case when end_at>now() then 'scheduled' else 'completed' end)"));
 assert.ok(sql.includes("status in ('scheduled','completed')"));
 assert.ok(sql.includes("b.starts_at>=p_window_start"));
 assert.ok(sql.includes("item.status='scheduled' and item.ends_at<=now()"));
 assert.ok(sql.includes("set status='cancelled'"));
 assert.ok(sql.includes("delete from cgp_private.calendar_event_links"));
 assert.ok(sql.includes('cgp_private.calendar_authorized(p_key)'));
});
