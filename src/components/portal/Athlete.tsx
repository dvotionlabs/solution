'use client';
import {type PortalData} from '@/lib/portal/model';
import type {Action} from './Portal';
import HomeworkGrid from './CompactHomework';
import {CompactSessions} from './CompactSessions';
import CoachNotes from './CoachNotes';

export default function Athlete({data,tab,action,onError}:{data:PortalData;tab:string;action:Action;navigate:(tab:string)=>void;onError:(error:string)=>void}){
 const id=data.profile.id,bookings=data.bookings.filter(b=>b.client_id===id&&b.status!=='cancelled'),credits=data.credits.filter(c=>c.client_id===id),homework=data.homework.filter(h=>h.client_id===id);
 async function run(body:Record<string,unknown>){try{return await action(body);}catch(e){onError(e instanceof Error?e.message:'Please try again.');}}
 return <div className="cgp-athlete-dashboard">
  <header className="cgp-athlete-heading"><p className="p-kicker">YOUR COACHING</p><h1>Hello, {data.profile.name.split(' ')[0]}.</h1></header>
  <div className="cgp-athlete-columns">
   <section className="cgp-athlete-homework"><div className="cgp-note-heading"><h2>Your homework</h2></div>
    <HomeworkGrid assignments={homework.filter(h=>h.active)} exercises={data.exercises} logs={data.logs} onDone={(homework_id,done)=>{void run({action:'homework-done',homework_id,done});}}/>
   </section>
   <aside className="cgp-athlete-side"><CoachNotes clientId={id} notes={data.coachNotes||[]}/>
    <section className="cgp-athlete-session"><div className="cgp-note-heading"><h2>Your sessions</h2></div><CompactSessions key={tab} bookings={bookings} credits={credits} asOf={data.asOf} initialHistory={tab==='bookings'}/></section>
   </aside>
  </div>
 </div>;
}
