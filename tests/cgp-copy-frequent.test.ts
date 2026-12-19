import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mostPrescribedExercises,type Exercise} from '../src/lib/portal/model.ts';
const e=(id:string,title:string,active=true):Exercise=>({id,title,active,category:'Movement',youtube_id:null,cues:''});
test('Most prescribed uses assignment counts, includes history, excludes inactive and unused exercises, and is stable',()=>{
 const exercises=[e('a','Zeta'),e('b','Alpha'),e('c','Beta'),e('d','Archived',false),e('e','Unused')];
 const assignments=[{exercise_id:'a',active:true},{exercise_id:'a',active:false},{exercise_id:'b',active:true},{exercise_id:'b',active:true},{exercise_id:'c',active:true},{exercise_id:'d',active:true},{exercise_id:'d',active:true},{exercise_id:'d',active:true}];
 assert.deepEqual(mostPrescribedExercises(exercises,assignments).map(x=>[x.exercise.id,x.count]),[['b',2],['a',2],['c',1]]);
 assert.deepEqual(mostPrescribedExercises(exercises,assignments,1).map(x=>x.exercise.id),['b']);
 assert.deepEqual(mostPrescribedExercises(exercises,[]),[]);
});
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Copy is coach-only, reads source, excludes original client and preserves existing assignments',()=>{
 const api=read('src/app/api/portal/route.ts');
 const start=api.indexOf("if(b.action==='homework-copy')");
 assert.ok(api.indexOf("if(profile.role!=='admin')")<start);
 const block=api.slice(start,api.indexOf("if(b.action==='homework-bulk')"));
 assert.ok(block.includes(".eq('id',sourceId).eq('active',true)"));
 assert.ok(block.includes('clientIds.includes(sourceRow.client_id)'));
 assert.ok(block.includes(".eq('role','athlete').eq('active',true)"));
 assert.ok(block.includes('clientIds.filter(id=>!existing.has(id))'));
 assert.ok(block.includes("textValue(b.coach_note??'',0,2000)"));
 assert.ok(block.includes("insert(rows).select('*')"));
 assert.ok(!block.includes('.update('));
 assert.ok(!block.includes('.delete('));
});
test('Copy and most-prescribed shortcuts are available in admin but never athlete plan',()=>{
 const admin=read('src/components/portal/Admin.tsx'),athlete=read('src/components/portal/Athlete.tsx');
 const grid=read('src/components/portal/CompactHomework.tsx'),tools=read('src/components/portal/AdminProgrammeTools.tsx');
 assert.ok(admin.includes('onCopy={copyExercise}'));
 assert.ok(admin.includes('frequent={frequent}'));
 assert.ok(grid.includes('onCopy&&<button'));
 assert.ok(!athlete.includes('onCopy='));
 assert.ok(tools.includes("[note,setNote]=useState('')"));
 assert.ok(tools.includes('Use original coaching note'));
 assert.ok(read('src/components/portal/HomeworkExercisePicker.tsx').includes('Most prescribed'));
 assert.ok(tools.includes('Most prescribed'));
 assert.ok(read('src/components/portal/ExerciseLibrary.tsx').includes('Most prescribed'));
 assert.ok(read('src/components/portal/Portal.tsx').includes("'homework-copy'"));
});

