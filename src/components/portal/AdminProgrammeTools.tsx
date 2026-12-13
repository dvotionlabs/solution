'use client';
import {useMemo,useRef,useState,type FormEvent} from 'react';
import {searchExerciseChoices,type Exercise,type Profile,type Homework} from '@/lib/portal/model';
import {Modal} from './Shared';
import type {Action} from './Portal';

export function ClientSwitcher({clients,clientId,onChange}:{clients:Profile[];clientId:string;onChange:(id:string)=>void}){
 const [search,setSearch]=useState('');
 const ordered=useMemo(()=>[...clients].sort((a,b)=>a.name.localeCompare(b.name)),[clients]);
 const visible=ordered.filter(c=>c.id===clientId||`${c.name} ${c.email}`.toLowerCase().includes(search.trim().toLowerCase()));
 const matches=search.trim()?ordered.filter(c=>`${c.name} ${c.email}`.toLowerCase().includes(search.trim().toLowerCase())):[];
 const current=ordered.findIndex(c=>c.id===clientId);
 function select(id:string){onChange(id);setSearch('');}
 return <section className="cgp-client-switch" aria-label="Quick client switcher">
  <div className="cgp-switch-heading"><strong>Client workspace</strong><span>{current>=0?`${current+1} of ${ordered.length}`:`${ordered.length} clients`}</span></div>
  <div className="cgp-switch-controls">
   <input type="search" aria-label="Find a client" placeholder="Find client…" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches.length){e.preventDefault();select(matches[0].id);}}}/>
   <select aria-label="Switch to client" value={clientId} onChange={e=>select(e.target.value)}>
    <option value="" disabled>Select client</option>
    {visible.map(c=><option value={c.id} key={c.id}>{c.name}{!c.active?' (paused)':''}</option>)}
   </select>
   <div className="cgp-stepper"><button type="button" aria-label="Previous client" title="Previous client" disabled={current<=0} onClick={()=>select(ordered[current-1].id)}>←</button><button type="button" aria-label="Next client" title="Next client" disabled={current<0||current>=ordered.length-1} onClick={()=>select(ordered[current+1].id)}>→</button></div>
  </div>
  {search.trim()&&<div className="cgp-switch-results" aria-label="Matching clients">{matches.length?matches.slice(0,8).map(c=><button type="button" key={c.id} onClick={()=>select(c.id)}>{c.name}{!c.active?' (paused)':''} <span>↗</span></button>):<p className="cgp-subtext">No matching clients.</p>}{matches.length>8&&<p className="cgp-subtext">More matches in the client dropdown.</p>}</div>}
 </section>;
}
type Draft={exercise_id:string;prescription:string;coach_note:string};
export function BulkHomework({clients,exercises,assignments,initialClientId,action,onClose}:{clients:Profile[];exercises:Exercise[];assignments:Homework[];initialClientId:string;action:Action;onClose:()=>void}){
 const active=useMemo(()=>clients.filter(c=>c.active).sort((a,b)=>a.name.localeCompare(b.name)),[clients]);
 const library=useMemo(()=>exercises.filter(e=>e.active).sort((a,b)=>a.title.localeCompare(b.title)),[exercises]);
 const [ids,setIds]=useState<string[]>(()=>active.some(c=>c.id===initialClientId)?[initialClientId]:[]);
 const [clientSearch,setClientSearch]=useState(''),[exerciseSearch,setExerciseSearch]=useState(''),[category,setCategory]=useState('');
 const [drafts,setDrafts]=useState<Draft[]>([]),[saving,setSaving]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState('');
 const lock=useRef(false);
 const filteredClients=active.filter(c=>`${c.name} ${c.email}`.toLowerCase().includes(clientSearch.trim().toLowerCase()));
 const categories=useMemo(()=>[...new Set(library.map(e=>e.category))].sort(),[library]);
 const exerciseMatches=useMemo(()=>searchExerciseChoices(library,exerciseSearch).filter(e=>!category||e.category===category),[library,exerciseSearch,category]);
 const index=useMemo(()=>new Map(library.map(e=>[e.id,e])),[library]);
 const selected=new Set(ids),draftIds=new Set(drafts.map(d=>d.exercise_id));
 const existing=new Set(assignments.filter(h=>h.active).map(h=>h.client_id+':'+h.exercise_id));
 const count=ids.length*drafts.length;
 const already=ids.reduce((n,id)=>n+drafts.filter(d=>existing.has(id+':'+d.exercise_id)).length,0);
 function toggle(id:string){setReceipt('');setError('');setIds(old=>old.includes(id)?old.filter(x=>x!==id):old.length<25?[...old,id]:old);}
 function add(exercise:Exercise){if(drafts.length>=20)return;setReceipt('');setError('');setDrafts(old=>old.some(d=>d.exercise_id===exercise.id)?old:[...old,{exercise_id:exercise.id,prescription:'',coach_note:''}]);}
 function change(id:string,field:'prescription'|'coach_note',value:string){setDrafts(old=>old.map(d=>d.exercise_id===id?{...d,[field]:value}:d));setReceipt('');}
 function close(){if(lock.current)return;if(drafts.length&&!receipt&&!window.confirm('Discard this unassigned exercise draft?'))return;onClose();}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current)return;setError('');setReceipt('');
  if(!ids.length||!drafts.length||count>200||drafts.some(d=>!d.prescription.trim())){setError('Choose clients and exercises, enter every prescription, and keep the batch to 200 assignments or fewer.');return;}
  const payload={action:'homework-bulk',client_ids:ids,items:drafts};
  if(JSON.stringify(payload).length>30000){setError('The notes are too long for one batch. Shorten them or split the assignment.');return;}
  lock.current=true;setSaving(true);
  try{const result=await action(payload);setReceipt(String(result.message||'Homework assigned.'));setDrafts([]);}
  catch(e){setError(e instanceof Error?e.message:'Assignments could not be saved.');}
  finally{lock.current=false;setSaving(false);}
 }
 return <Modal title="Assign exercises" onClose={close}>
  <form className="cgp-bulk" onSubmit={submit}>
   <p className="cgp-subtext">Build a set of exercises once and assign it to the clients you select. Existing homework is never replaced. Exercises already active in a programme are skipped.</p>
   <fieldset disabled={saving} className="cgp-bulk-fields">
    <div className="cgp-bulk-grid">
     <section className="cgp-bulk-pane">
      <div className="cgp-pane-title"><h3>1. Clients</h3><span>{ids.length} selected</span></div>
      <input type="search" aria-label="Search recipients" placeholder="Search clients…" value={clientSearch} onChange={e=>setClientSearch(e.target.value)}/>
      <div className="cgp-bulk-shortcuts"><button type="button" onClick={()=>{setIds([]);setReceipt('');}}>Clear</button><button type="button" disabled={!filteredClients.length||new Set([...ids,...filteredClients.map(c=>c.id)]).size>25} onClick={()=>{setIds(old=>[...new Set([...old,...filteredClients.map(c=>c.id)])]);setReceipt('');}}>Select matching</button></div>
      <div className="cgp-bulk-scroll" aria-label="Active clients">
       {filteredClients.length?filteredClients.map(c=><label className="cgp-recipient" key={c.id}><input type="checkbox" checked={selected.has(c.id)} disabled={!selected.has(c.id)&&ids.length>=25} onChange={()=>toggle(c.id)}/><span>{c.name}<small>{c.email}</small></span></label>):<p className="cgp-subtext">No matching active clients.</p>}
      </div>
      <p className="cgp-subtext">{ids.length?active.filter(c=>selected.has(c.id)).map(c=>c.name).join(', '):'Select at least one active client.'}</p>
     </section>
     <section className="cgp-bulk-pane">
      <div className="cgp-pane-title"><h3>2. Exercise library</h3><span>{drafts.length} added</span></div>
      <input type="search" aria-label="Search exercise library" placeholder="Find exercises by name or category…" value={exerciseSearch} onChange={e=>setExerciseSearch(e.target.value)}/>
      <select aria-label="Exercise category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
      <div className="cgp-bulk-scroll" aria-label="Matching exercises">
       {exerciseMatches.length?exerciseMatches.slice(0,40).map(exercise=><button type="button" className="cgp-library-choice" key={exercise.id} disabled={draftIds.has(exercise.id)||drafts.length>=20} onClick={()=>add(exercise)}><span><strong>{exercise.title}</strong><small>{exercise.category}{exercise.youtube_id?' · Video':' · Written'}</small></span><b>{draftIds.has(exercise.id)?'✓':'+'}</b></button>):<p className="cgp-subtext">No matching exercises.</p>}
      </div>
      {exerciseMatches.length>40&&<p className="cgp-subtext">Showing 40 of {exerciseMatches.length}. Refine your search for more.</p>}
     </section>
    </div>
    <section className="cgp-draft">
     <div className="cgp-pane-title"><h3>3. Prescription</h3>{drafts.length>1&&<button type="button" className="p-link" disabled={!drafts[0].prescription.trim()} onClick={()=>setDrafts(old=>old.map(d=>({...d,prescription:old[0].prescription})))}>Apply first prescription to all</button>}</div>
     {!drafts.length&&<p className="cgp-subtext">Add exercises from the library above to build your assignment.</p>}
     {drafts.map((d,i)=><article className="cgp-draft-row" key={d.exercise_id}>
      <div className="cgp-draft-title"><span>{String(i+1).padStart(2,'0')}</span><strong>{index.get(d.exercise_id)?.title||'Exercise'}</strong><button type="button" className="cgp-remove" aria-label={'Remove '+(index.get(d.exercise_id)?.title||'exercise')} onClick={()=>setDrafts(old=>old.filter(x=>x.exercise_id!==d.exercise_id))}>×</button></div>
      <label>Sets / reps / frequency<input required maxLength={500} value={d.prescription} placeholder="e.g. 3 × 8 each side" onChange={e=>change(d.exercise_id,'prescription',e.target.value)}/></label>
      <label>Shared coaching notes (optional)<input maxLength={2000} value={d.coach_note} placeholder="Instructions for all selected clients" onChange={e=>change(d.exercise_id,'coach_note',e.target.value)}/></label>
     </article>)}
    </section>
   </fieldset>
   {receipt&&<p role="status" className="cgp-receipt">{receipt}</p>}
   {error&&<p role="alert" className="p-hw-error">{error}</p>}
   <div className="cgp-bulk-footer">
    <div><strong>{ids.length} clients × {drafts.length} exercises</strong><p className="cgp-subtext">{count>200?'Reduce the selection to 200 assignments or fewer.':`${count-already} new assignments · ${already} already assigned (estimated)`}</p></div>
    <button type="submit" className="p-button" disabled={saving||!ids.length||!drafts.length||count>200||drafts.some(d=>!d.prescription.trim())}>{saving?'Assigning…':'Assign exercises ↗'}</button>
   </div>
  </form>
 </Modal>;
}
