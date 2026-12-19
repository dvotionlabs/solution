'use client';
import {useState,useMemo} from 'react';
import {sessionBalance,type Booking,type Credit} from '@/lib/portal/model';
import {dateTime} from './Shared';

const fullDate=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',day:'numeric',month:'short',year:'numeric'});
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const labels:Record<string,string>={scheduled:'Booked',completed:'Completed',cancelled:'Cancelled',no_show:'Missed'};
export function CompactSessions({bookings,credits,asOf,initialHistory=false,onEdit,onStatus}:{bookings:Booking[];credits:Credit[];asOf:string;initialHistory?:boolean;onEdit?:(booking:Booking)=>void;onStatus?:(id:string,status:string)=>void}){
 const [historyOpen,setHistoryOpen]=useState(initialHistory);
 const [upcomingOpen,setUpcomingOpen]=useState(false);
 const now=Date.parse(asOf);
 const admin=Boolean(onEdit||onStatus);
 const upcoming=useMemo(()=>bookings.filter(b=>b.status==='scheduled'&&Date.parse(b.ends_at)>=now).sort((a,b)=>a.starts_at.localeCompare(b.starts_at)),[bookings,now]);
 const history=useMemo(()=>bookings.filter(b=>(admin||b.status!=='cancelled')&&(b.status!=='scheduled'||Date.parse(b.ends_at)<now)).sort((a,b)=>b.starts_at.localeCompare(a.starts_at)),[bookings,now,admin]);
 const balance=sessionBalance(credits,bookings);
 const next=upcoming[0];
 function row(b:Booking){return <div className="cgp-session-line" key={b.id}><div><strong>{fullDate.format(new Date(b.starts_at))}</strong><small>{clock.format(new Date(b.starts_at))}–{clock.format(new Date(b.ends_at))}{b.notes?' · '+b.notes:''}</small></div><span className="cgp-session-status">{labels[b.status]||b.status}</span>{onEdit&&<button type="button" className="p-link cgp-session-edit" onClick={()=>onEdit(b)}>Edit</button>}{onStatus&&<select aria-label={'Status for '+dateTime(b.starts_at)} value={b.status} onChange={e=>onStatus(b.id,e.target.value)}>{['scheduled','completed','cancelled','no_show'].map(s=><option value={s} key={s}>{labels[s]}</option>)}</select>}</div>}
 return <section className="cgp-sessions-compact" aria-label="Sessions">
  <div className="cgp-session-summary"><div><span>Next session</span><strong>{next?dateTime(next.starts_at):'Not booked yet'}</strong>{next&&<small>{next.location} · {Math.round((Date.parse(next.ends_at)-Date.parse(next.starts_at))/60000)} min</small>}{next&&onEdit&&<button type="button" className="p-link" onClick={()=>onEdit(next)}>Edit next session</button>}</div><div><span>Sessions remaining</span><strong>{balance.remaining}</strong><small>{balance.available} available to book</small></div></div>
  {upcoming.length>0&&<details onToggle={e=>setUpcomingOpen(e.currentTarget.open)}><summary>Upcoming sessions <span>{upcoming.length}</span></summary>{upcomingOpen&&<div className="cgp-session-scroll">{upcoming.map(row)}</div>}</details>}
  <details open={historyOpen} onToggle={e=>setHistoryOpen(e.currentTarget.open)}><summary>Session history <span>{history.length}</span></summary>{historyOpen&&<div className="cgp-session-scroll" tabIndex={0} aria-label="Previous session dates">{history.length?history.map(row):<p className="p-muted p-small">No previous sessions yet.</p>}</div>}</details>
 </section>;
}

