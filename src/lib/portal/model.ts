export type Profile={id:string;user_id:string|null;email:string;name:string;role:'athlete'|'admin';active:boolean;created_at:string};
export type Credit={id:string;client_id:string;label:string;quantity:number;starts_on:string;expires_on:string|null;source_reference:string|null};
export type MonthlyPlan={client_id:string;sessions_per_month:4|8;start_month:string};
export type Booking={id:string;client_id:string;credit_id:string|null;title:string;starts_at:string;ends_at:string;location:string;status:'scheduled'|'completed'|'cancelled'|'no_show';notes:string};
export type Exercise={id:string;title:string;category:string;youtube_id:string|null;cues:string;active:boolean};
export type Homework={id:string;client_id:string;exercise_id:string;prescription:string;coach_note:string;title_override:string|null;active:boolean;sort_order:number;created_at:string};
/** Sort only local homework data, never another athlete's assignments. */
export function orderHomework<T extends Pick<Homework,'id'|'sort_order'|'created_at'>>(items:T[]):T[]{
 return [...items].sort((a,b)=>{
  const rankA=Number.isInteger(a.sort_order)&&a.sort_order>=0?a.sort_order:Number.MAX_SAFE_INTEGER;
  const rankB=Number.isInteger(b.sort_order)&&b.sort_order>=0?b.sort_order:Number.MAX_SAFE_INTEGER;
  return rankA-rankB||b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id);
 });
}
export type HomeworkLog={id:string;homework_id:string;client_id:string;done_on:string};
export type Connection={id:string;client_id:string;provider:string;status:'pending'|'connected'|'revoked'|'error';synced_at:string|null;consent_at:string};
export type Metric={connection_id:string;day:string;kind:'daily'|'sleep';source_id:string;steps:number|null;sleep_seconds:number|null;hrv_rmssd:number|null;hrv_sdnn:number|null;resting_hr:number|null;measured_at:string;received_at:string};
export type CoachNote={id:string;client_id:string;body:string;active:boolean;created_at:string;updated_at:string};
export type PortalData={coachNotes?:CoachNote[];asOf:string;profile:Profile;clients:Profile[];credits:Credit[];bookings:Booking[];exercises:Exercise[];homework:Homework[];logs:HomeworkLog[];connections:Connection[];metrics:Metric[];youtubeChannel:string;monthlyPlans:MonthlyPlan[];wearablesReady:boolean;providerReady:Record<'WHOOP'|'OURA'|'GARMIN',boolean>;providers:string[]};
export const providers=['GARMIN','WHOOP','OURA','FITBIT','POLAR','SUUNTO','WITHINGS'];
export function londonDay(date=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);}
export function sessionBalance(credits:Credit[],bookings:Booking[],today=londonDay()){
 const active=credits.filter(c=>c.starts_on<=today&&(!c.expires_on||c.expires_on>=today));
 const ids=new Set(active.map(c=>c.id));const relevant=bookings.filter(b=>b.credit_id&&ids.has(b.credit_id));
 const total=active.reduce((sum,c)=>sum+c.quantity,0);
 const used=relevant.filter(b=>b.status==='completed'||b.status==='no_show').length;
 const booked=relevant.filter(b=>b.status==='scheduled').length;
 return {total,used,booked,remaining:Math.max(0,total-used),available:Math.max(0,total-used-booked)};
}
export function youtubeId(value:unknown){
 if(typeof value!=='string')return null;
 const text=value.trim();if(/^[\w-]{11}$/.test(text))return text;
 try{const u=new URL(text);if(u.protocol!=='https:')return null;
 const host=u.hostname.toLowerCase();let id:string|null=null;
 if(host==='youtu.be')id=u.pathname.slice(1).split('/')[0];
 if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host))id=u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})(?:\/|$)/)?.[1]||null;
 return id&&/^[\w-]{11}$/.test(id)?id:null;
 }catch{return null;}
}
export function youtubeChannel(value:unknown){if(typeof value!=='string')return null;if(value.trim()==='')return '';try{const u=new URL(value);return u.protocol==='https:'&&['youtube.com','www.youtube.com'].includes(u.hostname)&&/^\/(?:@[^/?#]+|channel\/[\w-]+|c\/[^/?#]+|user\/[^/?#]+)\/?$/.test(u.pathname)?u.origin+u.pathname:null;}catch{return null;}}
/**
 * Search title and category by all typed words, independent of their order.
 * The full dropdown in the UI remains available without searching.
 */
export function searchExerciseChoices(exercises:Exercise[],query:string):Exercise[]{
 const terms=query.normalize('NFKC').trim().toLocaleLowerCase('en-GB').split(/\s+/).filter(Boolean);
 if(!terms.length)return exercises;
 return exercises.filter(e=>{
  const searchText=`${e.title} ${e.category}`.normalize('NFKC').toLocaleLowerCase('en-GB');
  return terms.every(term=>searchText.includes(term));
 });
}
/** A blank video is valid for a written-only exercise; bad nonblank links are not. */
export function optionalYoutubeId(value:unknown):string|null{
 if(value===undefined||value===null)return null;
 if(typeof value!=='string')throw new Error('Paste a valid YouTube video link, or leave it blank.');
 if(!value.trim())return null;
 const id=youtubeId(value);
 if(!id)throw new Error('Paste a valid YouTube video link, or leave it blank.');
 return id;
}
export function uuid(value:unknown):value is string{return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);}
export function textValue(value:unknown,min=0,max=2000){if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)throw new Error('Please check the length of the fields.');return value.trim();}
export function dateValue(value:unknown){const s=textValue(value,10,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)throw new Error('Choose a valid date.');return s;}
export function idValue(value:unknown){if(!uuid(value))throw new Error('Choose a valid record.');return value;}
export function timestamp(value:unknown){const s=textValue(value,20,35);if(!/T.*(Z|[+-]\d{2}:\d{2})$/.test(s)||Number.isNaN(Date.parse(s)))throw new Error('Choose a valid date and time.');return new Date(s).toISOString();}
export function londonInput(iso:string){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso));const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;}
export function londonToIso(value:string){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw new Error('Choose a valid London date and time.');const nominal=Date.parse(value+'Z');let time=nominal;for(let i=0;i<3;i++){const local=Date.parse(londonInput(new Date(time).toISOString())+'Z');time+=nominal-local;}const result=new Date(time).toISOString();if(londonInput(result)!==value)throw new Error('This time does not exist because the clocks change. Choose another time.');return result;}

/** Validate a bounded admin assignment batch before any database write. */
export function prepareHomeworkBatch(body:Record<string,unknown>){
 if(!Array.isArray(body.client_ids)||body.client_ids.length<1||body.client_ids.length>25||
    !Array.isArray(body.items)||body.items.length<1||body.items.length>20||
    body.client_ids.length*body.items.length>200)throw new Error('Choose 1–25 clients, 1–20 exercises and at most 200 assignments.');
 const clientIds=body.client_ids.map((id:unknown)=>idValue(id).toLowerCase()).sort();
 const items=body.items.map((item:unknown)=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('Invalid exercise assignment.');
  const row=item as Record<string,unknown>;
  return {exercise_id:idValue(row.exercise_id).toLowerCase(),prescription:textValue(row.prescription,1,500),coach_note:textValue(row.coach_note??'',0,2000)};
 });
 const exerciseIds=items.map(item=>item.exercise_id);
 if(new Set(clientIds).size!==clientIds.length||new Set(exerciseIds).size!==exerciseIds.length)throw new Error('Remove duplicate selections.');
 const rows=clientIds.flatMap(client_id=>items.map(item=>({client_id,...item,active:true})));
 return {clientIds,exerciseIds,rows};
}

/** Rank actual programme assignments, including archived history. */
export type PrescribedExercise={exercise:Exercise;count:number};
export function mostPrescribedExercises(exercises:Exercise[],assignments:Pick<Homework,'exercise_id'>[],limit=8):PrescribedExercise[]{
 const counts=new Map<string,number>();
 for(const a of assignments)counts.set(a.exercise_id,(counts.get(a.exercise_id)||0)+1);
 return exercises.filter(e=>e.active&&counts.has(e.id))
  .map(exercise=>({exercise,count:counts.get(exercise.id)||0}))
  .sort((a,b)=>b.count-a.count||a.exercise.title.localeCompare(b.exercise.title,'en-GB')||a.exercise.id.localeCompare(b.exercise.id))
  .slice(0,Math.max(0,limit));
}

