'use client';
import {useMemo,useRef,useState,type FormEvent} from 'react';
import {searchExerciseChoices,mostPrescribedExercises,type Exercise,type Profile,type Homework} from '@/lib/portal/model';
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
 const frequent=useMemo(()=>mostPrescribedExercises(library,assignments),[library,assignments]);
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
      {!exerciseSearch.trim()&&!category&&frequent.length>0&&<div className="cgp-most-prescribed"><div className="cgp-frequent-heading"><strong>Most prescribed</strong><small>Quick pick</small></div><div className="cgp-frequent-grid">{frequent.map(({exercise,count})=><button type="button" key={exercise.id} className="cgp-frequent-choice" disabled={draftIds.has(exercise.id)||drafts.length>=20} title={exercise.title+' · '+count+' previous assignments'} onClick={()=>add(exercise)}><span>{exercise.title}</span><b aria-hidden="true">{draftIds.has(exercise.id)?'✓':'+'}</b></button>)}</div></div>}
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

export function CopyHomework({assignment,exercise,clients,assignments,action,onClose}:{assignment:Homework;exercise:Exercise;clients:Profile[];assignments:Homework[];action:Action;onClose:()=>void}){
 const [query,setQuery]=useState(''),[ids,setIds]=useState<string[]>([]);
 const [title,setTitle]=useState(assignment.title_override||exercise.title),[prescription,setPrescription]=useState(assignment.prescription),[note,setNote]=useState('');
 const [saving,setSaving]=useState(false),[error,setError]=useState('');
 const lock=useRef(false);
 const assigned=new Set(assignments.filter(h=>h.active&&h.exercise_id===exercise.id).map(h=>h.client_id));
 const recipients=clients.filter(c=>c.active&&c.role==='athlete'&&c.id!==assignment.client_id).sort((a,b)=>a.name.localeCompare(b.name));
 const visible=recipients.filter(c=>c.name.toLowerCase().includes(query.trim().toLowerCase()));
 const selected=recipients.filter(c=>ids.includes(c.id));
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current||!ids.length)return;
  lock.current=true;setSaving(true);setError('');
  try{await action({action:'homework-copy',source_id:assignment.id,client_ids:ids,title:title.trim(),prescription:prescription.trim(),coach_note:note.trim()});onClose();}
  catch(e){setError(e instanceof Error?e.message:'Exercise could not be copied.');}
  finally{lock.current=false;setSaving(false);}
 }
 return <Modal title="Copy exercise" onClose={()=>{if(!lock.current)onClose();}}>
  <form className="cgp-copy-form" onSubmit={submit}>
   <div className="cgp-copy-source"><strong>{assignment.title_override||exercise.title}</strong><small>{assignment.prescription} · from {clients.find(c=>c.id===assignment.client_id)?.name||'original programme'}</small></div>
   <fieldset disabled={saving}>
    <label className="cgp-copy-label">Copy to<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find client…" autoComplete="off"/></label>
    <div className="cgp-copy-recipients" aria-label="Choose destination clients">{visible.length?visible.map(c=><label key={c.id} className="cgp-copy-recipient"><input type="checkbox" checked={ids.includes(c.id)} disabled={assigned.has(c.id)||(!ids.includes(c.id)&&ids.length>=25)} onChange={()=>setIds(old=>old.includes(c.id)?old.filter(id=>id!==c.id):[...old,c.id])}/><span>{c.name}</span>{assigned.has(c.id)&&<small>Already in plan</small>}</label>):<p className="p-muted p-small">No matching active clients.</p>}</div>
    <details className="cgp-copy-options"><summary>Adjust prescription or notes <span>Optional</span></summary>
     <label>Exercise name<input required minLength={2} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
     <label>Sets / reps / frequency<input required maxLength={500} value={prescription} onChange={e=>setPrescription(e.target.value)}/></label>
     <label>Notes for the receiving client<textarea maxLength={2000} rows={2} value={note} onChange={e=>setNote(e.target.value)} placeholder="Optional individual instructions"/></label>
     {assignment.coach_note&&<button type="button" className="p-link" onClick={()=>setNote(assignment.coach_note)}>Use original coaching note (review before copying)</button>}
    </details>
   </fieldset>
   <p className="cgp-subtext">Copies the exercise and prescription; original client-specific notes are excluded unless you choose to include them. Existing assignments remain unchanged.</p>
   {error&&<p className="p-error" role="alert">{error}</p>}
   <div className="cgp-copy-footer"><span>{selected.length?selected.map(c=>c.name).join(', '):'Select a client'}</span><button className="p-button" type="submit" disabled={saving||!ids.length||title.trim().length<2||!prescription.trim()}>{saving?'Copying…':ids.length>1?`Copy to ${ids.length} clients`:'Copy exercise'}</button></div>
  </form>
 </Modal>;
}

