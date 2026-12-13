'use client';
import {useState,useMemo,type FormEvent} from 'react';
import type {CoachNote} from '@/lib/portal/model';
import type {Action} from './Portal';

const formatDate=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short',year:'numeric'});
export default function CoachNotes({clientId,notes,action}:{clientId:string;notes:CoachNote[];action?:Action}){
 const [editing,setEditing]=useState<string|null>(null);
 const [open,setOpen]=useState(false),[body,setBody]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const ordered=useMemo(()=>notes.filter(n=>n.client_id===clientId&&n.active).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id)),[notes,clientId]);
 const first=ordered[0];
 function start(n?:CoachNote){setEditing(n?.id||null);setBody(n?.body||'');setError('');setOpen(true);}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!action||busy||!body.trim())return;setBusy(true);setError('');try{await action({action:'coach-note-save',client_id:clientId,id:editing||undefined,body:body.trim()});setOpen(false);setBody('');setEditing(null);}catch(e){setError(e instanceof Error?e.message:'Could not save note.');}finally{setBusy(false);}}
 async function remove(id:string){if(!action||busy||!window.confirm('Remove this note from the client’s view?'))return;setBusy(true);setError('');try{await action({action:'coach-note-archive',client_id:clientId,id});if(editing===id){setOpen(false);setBody('');setEditing(null);}}catch(e){setError(e instanceof Error?e.message:'Could not remove note.');}finally{setBusy(false);}}
 function note(n:CoachNote){return <article className="cgp-coach-note" key={n.id}><div className="cgp-note-meta"><time dateTime={n.created_at}>{formatDate.format(new Date(n.created_at))}</time>{action&&<div><button className="p-link" type="button" disabled={busy} onClick={()=>start(n)}>Edit</button><button className="p-link" type="button" disabled={busy} onClick={()=>void remove(n.id)}>Remove</button></div>}</div><p>{n.body}</p></article>;}
 return <section className="cgp-coach-notes" aria-label="Coach notes">
  <div className="cgp-note-heading"><h2>{action?'Client notes':'Notes from Chris'}</h2>{action&&!open&&<button type="button" className="p-button p-secondary" onClick={()=>start()}>Add note +</button>}</div>
  {open&&action&&<form className="cgp-note-form" onSubmit={submit}><label htmlFor="cgp-note-body">{editing?'Edit client note':'New note visible to this client only'}</label><textarea id="cgp-note-body" required maxLength={2000} rows={3} value={body} onChange={e=>setBody(e.target.value)} placeholder="Training focus, reminders or follow-up instructions…"/><div><button type="button" className="p-link" disabled={busy} onClick={()=>{setOpen(false);setEditing(null);setBody('');}}>Cancel</button><button className="p-button" disabled={busy||!body.trim()}>{busy?'Saving…':editing?'Save changes':'Post note'}</button></div></form>}
  {error&&<p className="p-error" role="alert">{error}</p>}
  {first?note(first):<p className="cgp-note-empty">{action?'No notes posted yet.':'No new notes from your coach.'}</p>}
  {ordered.length>1&&<details><summary>Earlier notes <span>{ordered.length-1}</span></summary><div className="cgp-note-scroll">{ordered.slice(1).map(note)}</div></details>}
 </section>;
}
