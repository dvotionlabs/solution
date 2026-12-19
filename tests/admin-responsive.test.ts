import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(file:string)=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
test('Coach client profiles expose all four panels directly at narrow widths',()=>{
 const admin=read('src/components/portal/Admin.tsx');
 const css=read('src/app/admin/admin.css');
 assert.ok(admin.includes("sections={['homework','notes','sessions','settings']}"));
 assert.ok(admin.includes("sections={['homework','notes']}"));
 for(const panel of ['homework','notes','sessions','settings']){
  assert.ok(admin.includes('data-client-panel="'+panel+'"'));
  assert.ok(css.includes('[data-active-panel="'+panel+'"] [data-client-panel]:not([data-client-panel="'+panel+'"])'));
 }
 assert.ok(admin.includes('aria-pressed={selected===section}'));
 assert.ok(css.includes('@media(max-width:1050px)'));
 assert.ok(css.includes('.cgp-client-section-nav{position:sticky'));
});
test('Client session history stays collapsed and bounded, and athlete install flow is untouched',()=>{
 const css=read('src/app/admin/admin.css'),session=read('src/components/portal/CompactSessions.tsx');
 assert.ok(css.includes('max-height:min(250px,42dvh)'));
 assert.ok(session.includes('initialHistory=false'));
 assert.ok(!read('src/app/portal/page.tsx').includes('admin.css'));
 assert.ok(read('src/components/portal/Portal.tsx').includes("['overview','homework','wearables','bookings']"));
 assert.ok(read('src/components/portal/Portal.tsx').includes("if(admin&&value!==tab&&window.matchMedia('(max-width:1050px)').matches)window.scrollTo"));
});
