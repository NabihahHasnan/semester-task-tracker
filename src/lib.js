import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
export const hasCloudConfig = !!(url && key && !url.includes('YOUR-PROJECT') && !key.includes('YOUR_'));
export const supabase = hasCloudConfig ? createClient(url, key) : null;

export const uid = () => crypto.randomUUID();
export const isoLocal = (date) => {
  const year = date.getFullYear();
  return `${year}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
};
export const parseLocal = (iso) => iso ? new Date(`${iso}T12:00:00`) : null;
export const plusDays = (date, days) => { const d = new Date(date); d.setDate(d.getDate() + days); return d; };
export const formatDate = (iso, opts={ day:'numeric', month:'short', year:'numeric' }) => iso ? parseLocal(iso).toLocaleDateString('en-MY',opts) : '—';
export const monday = (date) => { const d = new Date(date.getFullYear(),date.getMonth(),date.getDate(),12); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return d; };
export const weekNo = (start, now=new Date()) => { const startDate = monday(parseLocal(start) || now); const today = monday(now); return Math.floor((today.getTime() - startDate.getTime()) / 604800000) + 1; };
export const weekRange = (start, n) => { const a=plusDays(monday(parseLocal(start) || new Date()),(n-1)*7); return `${formatDate(isoLocal(a),{day:'numeric',month:'short'})} – ${formatDate(isoLocal(plusDays(a,6)),{day:'numeric',month:'short'})}`; };
export const isOverdue = (task, today=isoLocal(new Date())) => !!(task.due_date && task.due_date < today && task.status !== 'Done');
export const isDueSoon = (task) => { const today=isoLocal(new Date()); return task.due_date >= today && task.due_date <= isoLocal(plusDays(new Date(),7)) && task.status !== 'Done'; };
export const TASK_TYPES=['Assignment','Lab','Test','Quiz','Notes','Project','Exam','Others'];
export const STATUSES=['Not started','In progress','Done','On hold'];
export const PRIORITIES=['Low','Medium','High','Urgent'];
export const REPLIES=['Not applicable','Pending','Replied'];
export const COURSE_COLORS=['#a7a5eb','#f2c6b1','#a9d6c3','#e7ca93','#cfb6e8','#a7cbe9','#edb9c4'];

export function demoData() {
  const semesterId='sem-demo-5';
  const courses=[
    {id:'c580',semester_id:semesterId,code:'CSC580',title:'Parallel Processing',color:'#e5bbad'},
    {id:'c584',semester_id:semesterId,code:'CSC584',title:'Enterprise Programming',color:'#bfc7f1'},
    {id:'c569',semester_id:semesterId,code:'CSC569',title:'Principles of Compilers',color:'#d9c8ec'},
    {id:'c508',semester_id:semesterId,code:'CSC508',title:'Software Engineering',color:'#c8dfc6'},
  ];
  const td=isoLocal(new Date());
  const d=(offset)=>isoLocal(plusDays(new Date(),offset));
  const tasks=[
    ['Prepare parallelism notes','c580',9,d(1),'Notes','In progress','High','Pending','Summarise motivation, speedup and Amdahl’s Law.'],
    ['Project proposal – application flow','c584',9,d(4),'Project','In progress','Urgent','Pending','Review navigation diagram and finalise scope.'],
    ['Lab exercise: thread synchronization','c580',8,d(-2),'Lab','Not started','High','Not applicable','Remember to attach your output.'],
    ['Compiler syntax analysis quiz','c569',9,d(6),'Quiz','Not started','Medium','Not applicable','Topics: parsing and grammars.'],
    ['Introduction to JAVA','c508',1,d(-48),'Notes','Done','Low','Replied','Lecture materials completed.'],
    ['Group discussion: architecture','c584',7,d(-10),'Assignment','Done','Medium','Replied','Outline agreed with the team.'],
    ['Tutorial: LL(1) grammar','c569',10,d(11),'Assignment','Not started','Medium','Pending','Practice tutorial questions.'],
    ['Review semester outline','c580',2,d(-40),'Others','Done','Low','Replied','Course outline reviewed.'],
  ].map((r,i)=>({id:`task-${i+1}`,semester_id:semesterId,task_name:r[0],course_id:r[1],week:r[2],due_date:r[3],task_type:r[4],status:r[5],priority:r[6],replied:r[7],description:r[8],assignee:'Me',created_at:new Date().toISOString()}));
  const pages=[
    {id:'page-1',parent_id:null,title:'Personal Notes',icon:'📝',content:'Quick ideas, lecture reminders and things to revisit.',sort_order:0},
    {id:'page-2',parent_id:null,title:'Resources & Materials',icon:'📚',content:'Keep helpful links, notes and revision resources here.',sort_order:1},
    {id:'page-3',parent_id:'page-2',title:'Study Websites',icon:'🌐',content:'Add your favourite study websites and learning links.',sort_order:0},
    {id:'page-4',parent_id:null,title:'Daily Prayers',icon:'🌿',content:'A calm space for personal notes.',sort_order:2},
  ];
  return { semesters:[{id:semesterId,title:'Semester 5',start_date:'2026-09-28',total_weeks:14,created_at:new Date().toISOString()}],courses,tasks,pages,attachments:[] };
}

const tables=['semesters','courses','tasks','pages','attachments'];
export async function fetchAll() {
  const parts=await Promise.all(tables.map(async table=>{const rows=[];for(let offset=0;;offset+=500){const {data,error}=await supabase.from(table).select('*').order('id').range(offset,offset+499);if(error)throw Error(`${table}: ${error.message}`);rows.push(...data);if(data.length<500)return rows}}));
  return Object.fromEntries(parts.map((part,index)=>[tables[index],part]));
}
export async function saveRecord(table, record, userId) {
  const data={...record,user_id:userId};
  const {data: saved,error}=await supabase.from(table).upsert(data).select().single();
  if(error) throw error;
  return saved;
}
export async function removeRecord(table,id){
  const {error}=await supabase.from(table).delete().eq('id',id);
  if(error)throw error;
}
export async function seedAccount(userId) {
  const {data: existing,error: readError}=await supabase.from('semesters').select('id').limit(1);
  if(readError) throw readError;
  if(existing.length) return;
  const {error}=await supabase.from('semesters').insert({user_id:userId,title:'My Semester',start_date:isoLocal(monday(new Date())),total_weeks:14});
  if(error) throw error;
}
