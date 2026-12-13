import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareHomeworkBatch} from '../src/lib/portal/model.ts';
const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002',x='00000000-0000-4000-8000-000000000003',y='00000000-0000-4000-8000-000000000004';
const item=(exercise_id:string,prescription='3 × 8')=>({exercise_id,prescription,coach_note:' cue '});
test('Batch creates each client-exercise pair in stable client order, with individual prescriptions',()=>{
 const result=prepareHomeworkBatch({client_ids:[b,a],items:[item(x),item(y,'2 × 6')]});
 assert.deepEqual(result.clientIds,[a,b]);assert.equal(result.rows.length,4);
 assert.deepEqual(result.rows.map(r=>[r.client_id,r.exercise_id,r.prescription,r.coach_note]),[[a,x,'3 × 8','cue'],[a,y,'2 × 6','cue'],[b,x,'3 × 8','cue'],[b,y,'2 × 6','cue']]);
 assert.ok(result.rows.every(r=>r.active));
});
test('Batch rejects invalid, duplicate, empty and excessive inputs',()=>{
 for(const invalid of [{client_ids:[],items:[item(x)]},{client_ids:[a,a],items:[item(x)]},{client_ids:[a],items:[item(x),item(x)]},{client_ids:['bad'],items:[item(x)]},{client_ids:[a],items:[item(x,' ')]},{client_ids:[a],items:[null]},{client_ids:Array(26).fill(a),items:[item(x)]},{client_ids:Array(11).fill(a),items:Array(20).fill(item(x))}])assert.throws(()=>prepareHomeworkBatch(invalid));
});
test('Batch is admin-only, validates active records, skips existing rows and uses one insert',()=>{
 const route=readFileSync(new URL('../src/app/api/portal/route.ts',import.meta.url),'utf8');
 assert.ok(route.indexOf("if(profile.role!=='admin')")<route.indexOf("if(b.action==='homework-bulk')"));
 const bulk=route.slice(route.indexOf("if(b.action==='homework-bulk')"),route.indexOf("if(b.action==='homework'){"));
 assert.ok(bulk.includes(".eq('role','athlete').eq('active',true)"));
 assert.ok(bulk.includes("rows.filter(h=>!existing.has"));
 assert.ok(bulk.includes("insert(fresh).select('*')"));
 assert.ok(!bulk.includes('.update('));
});
test('Admin-only styling and program navigation do not change the athlete controls',()=>{
 const portal=readFileSync(new URL('../src/components/portal/Portal.tsx',import.meta.url),'utf8');
 const admin=readFileSync(new URL('../src/app/admin/page.tsx',import.meta.url),'utf8');
 const athlete=readFileSync(new URL('../src/app/portal/page.tsx',import.meta.url),'utf8');
 assert.ok(portal.includes('isAdmin?" p-admin-workspace":""'));
 assert.ok(admin.includes("import './admin.css'"));
 assert.ok(!athlete.includes('admin.css'));
 assert.ok(portal.includes('if(!isAdmin)return <div className="portal-app cgp-athlete-shell"'));
});
