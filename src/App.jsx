import BrainDump, {QuickBrainDump} from './BrainDump.jsx';
import {GroupProjects,Resources} from './Projects.jsx';
import {prepareUpload,originalBlob,downloadBlob} from './Archive.jsx';
import {useWorkspace,QuickLinks,AllCourses,ExamPage,TemplatePage,WorkspaceSettings,WeeklyProgress,templates} from './V2.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain, AlignLeft, AlertCircle, ArrowDown, ArrowRight, ArrowUpDown, BookOpen, Calendar,
  CalendarDays, Check, CheckCheck, CheckCircle2, ChevronDown, ChevronRight,
  Circle, Clock3, Cloud, Download, ExternalLink, File, FilePlus2, FileText,
  Filter, Folder, GraduationCap, GripVertical, Home, Info, LayoutDashboard,
  Link, List, ListChecks, LoaderCircle, LogOut, Menu, MoreHorizontal, Paperclip,
  PanelLeftClose, PanelLeftOpen, Plus, Save, Search, Settings2, ShieldCheck,
  SlidersHorizontal, Sparkles, SquareCheckBig, Trash2, UploadCloud, X
} from 'lucide-react';
import {
  supabase, hasCloudConfig, uid, isoLocal, parseLocal, plusDays, monday,
  formatDate, weekNo, weekRange, isOverdue, isDueSoon, TASK_TYPES,
  STATUSES, PRIORITIES, REPLIES, COURSE_COLORS, demoData,
  fetchAll, saveRecord, removeRecord, seedAccount
} from './lib.js';

const emptyFilters=()=>({week:'',course:'',dueFrom:'',dueTo:'',type:'',status:'',replied:'',name:'',priority:'',attachment:'',description:'',pastDue:''});
const emptyTask=(semester, week)=>({semester_id:semester?.id||'',course_id:'',week:Math.max(1,Math.min(semester?.total_weeks||14,week)),due_date:'',task_type:'Assignment',status:'Not started',replied:'Not applicable',task_name:'',priority:'Medium',description:'',assignee:'Me'});
const statusStyle={'Done':'done','In progress':'progress','Not started':'notstarted','On hold':'hold'};
const priorityStyle={'Urgent':'urgent','High':'high','Medium':'medium','Low':'low'};
const defaultIcon='📄';
const clampWeek=(sem,now)=>Math.max(1,Math.min(sem.total_weeks,weekNo(sem.start_date,now)));
const makeHash=(kind,id)=>`#/${kind}/${id}`;
function cn(...parts){return parts.filter(Boolean).join(' ')}

function SectionLabel({children,action}){
  return <div className="sidebar-section-head"><span>{children}</span>{action}</div>;
}
function IconButton({icon:Icon,title,onClick,className='',size=16,disabled=false}){
  return <button type="button" className={`icon-btn ${className}`} aria-label={title} title={title} onClick={onClick} disabled={disabled}><Icon size={size}/></button>;
}
function Pill({children,variant='',dot=false,className=''}){
  return <span className={cn('pill',variant && `pill-${variant}`,className)}>{dot&&<span className="pill-dot"/>}{children}</span>;
}
function Overlay({children,onClose,wide=false}){
  useEffect(()=>{ const fn=(e)=>e.key==='Escape'&&onClose(); window.addEventListener('keydown',fn); return ()=>window.removeEventListener('keydown',fn) },[onClose]);
  return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className={cn('dialog',wide&&'dialog-wide')} role="dialog" aria-modal="true">{children}</div></div>;
}
function Field({label,children,hint}){return <label className="field"><span className="field-label">{label}</span>{children}{hint&&<small>{hint}</small>}</label>}
function Select({value,onChange,options,placeholder='All',...rest}){
  return <select value={value??''} onChange={e=>onChange(e.target.value)} {...rest}>{placeholder!==null&&<option value="">{placeholder}</option>}{options.map(v=>typeof v==='string'?<option key={v} value={v}>{v}</option>:<option key={v.value} value={v.value}>{v.label}</option>)}</select>;
}
function FormButtons({saving,onCancel,submitLabel='Save changes'}){
  return <div className="form-actions"><button className="btn btn-quiet" type="button" onClick={onCancel}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving?<LoaderCircle className="spin" size={16}/>:<Save size={16}/>} {submitLabel}</button></div>;
}
function LogoMark(){return <div className="logo-mark"><GraduationCap size={20} strokeWidth={2}/></div>}
function AuthScreen({onDemo}){
  const [mode,setMode]=useState('signin'); const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [message,setMessage]=useState(''); const [working,setWorking]=useState(false);
  const submit=async(e)=>{
    e.preventDefault();setMessage('');setWorking(true);
    try{
      if(mode==='signup'){
        const {error}=await supabase.auth.signUp({email,password});if(error)throw error;
        setMessage('Account created. Check your email for a confirmation link if email verification is enabled.');
      } else if(mode==='reset') {
        const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});if(error)throw error;
        setMessage('Password reset email sent. Check your inbox.');
      } else {
        const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;
      }
    }catch(err){setMessage(err.message||'Could not authenticate.');}finally{setWorking(false);}
  };
  return <div className="auth-screen"><div className="auth-illustration"><div className="auth-brand"><LogoMark/> semester<span>hub.</span></div><div className="auth-copy"><span className="eyebrow">YOUR PERSONAL STUDY SPACE</span><h1>Every assignment.<br/>One calm place.</h1><p>Plan your semester, track deadlines and keep everything beautifully organised.</p><div className="auth-visual"><span>✷</span><span>Week by week, you've got this.</span><span>✦</span></div></div><div className="auth-footer">Made for your academic journey.</div></div><div className="auth-form-panel"><div className="auth-form"><span className="auth-icon"><GraduationCap size={25}/></span><h2>{mode==='signup'?'Create your workspace':mode==='reset'?'Reset password':'Welcome back'}</h2><p>{mode==='signup'?'A more organised semester starts here.':mode==='reset'?'We’ll send a password-reset link.':'Sign in to your cloud-synced workspace.'}</p><form onSubmit={submit} className="auth-fields"><Field label="Email address"><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></Field>{mode!=='reset'&&<Field label="Password"><input type="password" minLength={6} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete={mode==='signup'?'new-password':'current-password'}/></Field>}{message&&<p className="auth-message">{message}</p>}<button className="btn btn-primary auth-submit" disabled={working}>{working?<LoaderCircle className="spin" size={18}/>:<ArrowRight size={18}/>} {mode==='signin'?'Sign in':mode==='signup'?'Create account':'Send reset link'}</button></form><div className="auth-switch">{mode==='signin'?<>New here? <button onClick={()=>{setMode('signup');setMessage('')}}>Create an account</button><div><button onClick={()=>{setMode('reset');setMessage('')}}>Forgot password?</button></div></>:<>Already have an account? <button onClick={()=>{setMode('signin');setMessage('')}}>Sign in</button></>}</div><span className="auth-secure"><ShieldCheck size={15}/> Your data is private to your account</span></div></div></div>;
}

function PasswordUpdateScreen({onDone}){
  const [password,setPassword]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  const submit=async(e)=>{e.preventDefault();setBusy(true);setMessage('');try{const {error}=await supabase.auth.updateUser({password});if(error)throw error;onDone()}catch(err){setMessage(err.message)}finally{setBusy(false)}};
  return <div className="auth-screen"><div className="auth-illustration"><div className="auth-brand"><LogoMark/> semester<span>hub.</span></div><div className="auth-copy"><span className="eyebrow">ACCOUNT SECURITY</span><h1>Fresh start.<br/>Same workspace.</h1><p>Choose a new password to keep your semester organised and protected.</p></div></div><div className="auth-form-panel"><div className="auth-form"><span className="auth-icon"><ShieldCheck size={24}/></span><h2>Choose a new password</h2><p>Enter your new account password.</p><form className="auth-fields" onSubmit={submit}><Field label="New password"><input type="password" minLength={6} required value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password"/></Field>{message&&<p className="auth-message">{message}</p>}<button className="btn btn-primary auth-submit" disabled={busy}>{busy?<LoaderCircle size={16} className="spin"/>:<Check size={16}/>} Update password</button></form></div></div></div>;
}

export default function App(){
  const [db,setDb]=useState(()=>demoData());
  const [session,setSession]=useState(null);
  const [authLoading,setAuthLoading]=useState(hasCloudConfig);
  const [dataLoading,setDataLoading]=useState(false);
  const [now,setNow]=useState(()=>new Date());
  const [route,setRoute]=useState(window.location.hash);
  const [lastSemesterId,setLastSemesterId]=useState(null);
  const [recovering,setRecovering]=useState(false);
  const [sidebarOpen,setSidebarOpen]=useState(true);
  const [mobileNav,setMobileNav]=useState(false);
  const [expandedPages,setExpandedPages]=useState({});
  const [expandSemesters,setExpandSemesters]=useState(true);
  const [expandPages,setExpandPages]=useState(true);
  const [view,setView]=useState('all');
  const [filters,setFilters]=useState(emptyFilters);
  const [showFilters,setShowFilters]=useState(false);
  const [showColumns,setShowColumns]=useState(false);
  const [searchTerm,setSearchTerm]=useState('');
  const [visibleCols,setVisibleCols]=useState(['week','course','due','type','status','replied','name','priority','attach','description','pastDue']);
  const [sort,setSort]=useState({key:'due',asc:true});
  const [modal,setModal]=useState(null);
  const [editorTask,setEditorTask]=useState(null);
  const [toast,setToast]=useState('');
  const [saving,setSaving]=useState(false);
  const toastTimer=useRef(null);
  const user=session?.user;
  const isDemo=!hasCloudConfig;
  const notify=(msg)=>{setToast(msg);window.clearTimeout(toastTimer.current);toastTimer.current=window.setTimeout(()=>setToast(''),4500)};
  const store=useWorkspace(user,isDemo,notify);
  const prefRecord=store.items.find(x=>x.kind==='prefs'); const prefs=prefRecord?.payload||{};
  const updatePrefs=patch=>store.save('prefs','',{...prefs,...patch},prefRecord?.id).catch(e=>notify(e.message));
  const [systemDark,setSystemDark]=useState(()=>window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(()=>{const m=window.matchMedia('(prefers-color-scheme: dark)');const f=e=>setSystemDark(e.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);
  const dark=prefs.examMode||prefs.theme==='dark'||(prefs.theme==='system'&&systemDark);
  const navigate=(kind,id)=>{if(['semester','exam','projects','resources'].includes(kind))setLastSemesterId(id);window.location.hash=makeHash(kind,id);setMobileNav(false);setModal(null);};

  useEffect(()=>{
    const interval=window.setInterval(()=>setNow(new Date()),60000);
    const fn=()=>setRoute(window.location.hash);
    window.addEventListener('hashchange',fn);
    return ()=>{window.clearInterval(interval);window.removeEventListener('hashchange',fn);window.clearTimeout(toastTimer.current)};
  },[]);
  useEffect(()=>{
    if(!hasCloudConfig)return;
    let active=true;
    supabase.auth.getSession().then(({data,error})=>{if(active){setSession(data.session);setAuthLoading(false);if(error)notify(error.message)}});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,next)=>{if(active){setSession(next);if(event==='PASSWORD_RECOVERY')setRecovering(true)}});
    return ()=>{active=false;subscription.unsubscribe()};
  },[]);
  useEffect(()=>{
    if(!hasCloudConfig||!user)return;
    let active=true;
    setDataLoading(true);
    (async()=>{try{await seedAccount(user.id);const result=await fetchAll();if(active)setDb(result)}catch(err){if(active)notify(`Cloud error: ${err.message}`)}finally{if(active)setDataLoading(false)}})();
    return ()=>{active=false};
  },[user?.id]);
  useEffect(()=>{if(!user&&hasCloudConfig)setDb({semesters:[],courses:[],tasks:[],pages:[],attachments:[]})},[user]);

  const semesters=useMemo(()=>[...db.semesters].sort((a,b)=>b.created_at?.localeCompare(a.created_at||'')||0),[db.semesters]);
  const routeParts=route.replace(/^#\//,'').split('/');
  const routeKind=routeParts[0]; const routeId=routeParts[1];
  const selectedSemester=semesters.find(s=>s.id===(['semester','exam','projects','resources'].includes(routeKind)?routeId:lastSemesterId||prefs.active))||semesters.find(s=>!s.archived)||semesters[0]||null;
  const activePage=routeKind==='page'?db.pages.find(p=>p.id===routeId&&!p.archived):null;
  const specialRoute=routeKind==='special'?routeId:null;
  const activeSemId=selectedSemester?.id;
  const currentWeek=selectedSemester?weekNo(selectedSemester.start_date,now):0;
  const weekBound=selectedSemester?clampWeek(selectedSemester,now):1;
  const semesterCourses=db.courses.filter(c=>c.semester_id===activeSemId).sort((a,b)=>a.code.localeCompare(b.code));
  const semesterTasks=db.tasks.filter(t=>t.semester_id===activeSemId);
  const courseMap=useMemo(()=>Object.fromEntries(db.courses.map(c=>[c.id,c])),[db.courses]);
  const attMap=useMemo(()=>db.attachments.reduce((acc,a)=>{(acc[a.task_id]??=[]).push(a);return acc},{}),[db.attachments]);
  const doneCount=semesterTasks.filter(t=>t.status==='Done').length;
  const overdueCount=semesterTasks.filter(t=>isOverdue(t)).length;
  const soonCount=semesterTasks.filter(isDueSoon).length;
  const percent=semesterTasks.length?Math.round(doneCount*100/semesterTasks.length):0;
  const patchState=(table,record)=>setDb(prev=>({...prev,[table]:prev[table].some(r=>r.id===record.id)?prev[table].map(r=>r.id===record.id?record:r):[...prev[table],record]}));
  const deleteState=(table,id)=>setDb(prev=>({...prev,[table]:prev[table].filter(r=>r.id!==id)}));

  async function upsert(table,record){
    if(isDemo){const saved={...record,id:record.id||uid(),created_at:record.created_at||new Date().toISOString()};patchState(table,saved);notify('Updated in preview mode (not saved to cloud)');return saved}
    const saved=await saveRecord(table,{...record,id:record.id||uid()},user.id);patchState(table,saved);return saved;
  }
  async function destroy(table,id){if(isDemo){deleteState(table,id);notify('Removed in preview mode');return}await removeRecord(table,id);deleteState(table,id)}
  async function saveTask(input){setSaving(true);try{
    const payload={...input,id:input.id||(!isDemo?uid():undefined),course_id:input.course_id||null,week:input.week?Number(input.week):null,due_date:input.due_date||null,task_name:input.task_name.trim()};
    if(!payload.task_name)throw new Error('Please enter a task name.');
    const saved=await upsert('tasks',payload);setEditorTask(saved);notify(isDemo?'Preview updated (temporary)':'Task saved to Supabase');return saved;
  }catch(err){notify(`Could not save task: ${err.message}`);return null}finally{setSaving(false)}}
  async function quickPatchTask(task,patch){try{const updated=await upsert('tasks',{...task,...patch});if(!isDemo)notify('Task updated');return updated;}catch(err){notify(err.message)}}
  async function saveBasic(table,input,onSuccess){setSaving(true);try{const saved=await upsert(table,{...input,id:input.id||(!isDemo?uid():undefined)});setModal(null);if(onSuccess)onSuccess(saved);if(!isDemo)notify('Saved successfully');return saved}catch(err){notify(`Could not save: ${err.message}`)}finally{setSaving(false)}}
  async function deleteTask(task){if(!window.confirm(`Delete “${task.task_name}”? This cannot be undone.`))return;try{
    const files=attMap[task.id]||[];if(!isDemo){const paths=files.filter(a=>a.storage_path).map(a=>a.storage_path);if(paths.length){const {error}=await supabase.storage.from('semester-attachments').remove(paths);if(error)throw error}}
    await destroy('tasks',task.id);
    setDb(prev=>({...prev,attachments:prev.attachments.filter(a=>a.task_id!==task.id)}));setEditorTask(null);notify('Task deleted');
  }catch(err){notify(`Delete failed: ${err.message}`)}}
  async function deletePage(page){if(!window.confirm(`Delete “${page.title}” and its subpages?`))return;try{await destroy('pages',page.id);const all=new Set([page.id]);let changed=true;while(changed){changed=false;db.pages.forEach(p=>{if(all.has(p.parent_id)&&!all.has(p.id)){all.add(p.id);changed=true}})}setDb(prev=>({...prev,pages:prev.pages.filter(p=>!all.has(p.id))}));navigate('semester',activeSemId);notify('Page removed')}catch(err){notify(err.message)}}
  async function deleteCourse(course){if(!window.confirm(`Delete ${course.code}? Tasks will remain but will no longer have a course assigned.`))return;try{await destroy('courses',course.id);setDb(prev=>({...prev,tasks:prev.tasks.map(t=>t.course_id===course.id?{...t,course_id:null}:t)}));notify('Course deleted')}catch(err){notify(err.message)}}
  async function deleteSemester(semester){if(semesters.length===1){notify('Keep at least one semester.');return}if(!window.confirm(`Delete ${semester.title} and ALL its tasks, courses and attachments? This cannot be undone.`))return;try{
    if(!isDemo){const taskIds=new Set(db.tasks.filter(t=>t.semester_id===semester.id).map(t=>t.id));const paths=db.attachments.filter(a=>taskIds.has(a.task_id)&&a.storage_path).map(a=>a.storage_path);if(paths.length){const {error}=await supabase.storage.from('semester-attachments').remove(paths);if(error)throw error}}
    await destroy('semesters',semester.id);setDb(prev=>{const taskIds=new Set(prev.tasks.filter(t=>t.semester_id===semester.id).map(t=>t.id));return {...prev,courses:prev.courses.filter(c=>c.semester_id!==semester.id),tasks:prev.tasks.filter(t=>t.semester_id!==semester.id),attachments:prev.attachments.filter(a=>!taskIds.has(a.task_id))}});
    navigate('semester',semesters.find(s=>s.id!==semester.id).id);notify('Semester deleted');
  }catch(err){notify(err.message)}}
  async function uploadFile(file,task){
    if(isDemo){notify('Cloud uploads require Supabase setup. You can add an external link in preview mode.');return}
    if(file.size>50*1024*1024){notify('Original file must be 50 MB or less.');return}
    setSaving(true);
    const safe=file.name.replace(/[^\w.\- ]/g,'_').slice(-120);
    const path=`${user.id}/${task.id}/${uid()}-${safe}`;
    try{
      const {blob,compression}=await prepareUpload(file,prefs.compressUploads);if(blob.size>10*1024*1024)throw Error('Stored file exceeds 10 MB.');
      const {error}=await supabase.storage.from('semester-attachments').upload(path,blob,{upsert:false,contentType:compression?'application/gzip':file.type||'application/octet-stream'});if(error)throw error;
      try{await upsert('attachments',{task_id:task.id,storage_path:path,external_url:null,file_name:file.name,bytes:blob.size,original_bytes:file.size,original_mime:file.type,compression});}
      catch(err){await supabase.storage.from('semester-attachments').remove([path]);throw err;}
      notify('File uploaded to private cloud storage');
    }catch(err){notify(`Upload failed: ${err.message}`)}finally{setSaving(false)}
  }
  async function addExternalLink(task,url){try{const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol))throw new Error('Only http/https links are allowed');await upsert('attachments',{task_id:task.id,storage_path:null,external_url:url,file_name:parsed.hostname+parsed.pathname.replace(/\/$/,'').slice(0,32),bytes:0});notify('Link added')}catch(err){notify(`Invalid URL: ${err.message}`)}}
  async function openAttachment(att){if(att.archived_at){notify('Archived offline: '+(att.archive_path||att.file_name));return}if(att.compression){try{downloadBlob(await originalBlob(att.storage_path,att.compression,att.original_mime),att.file_name)}catch(e){notify(e.message)}return}if(att.external_url){try{const parsed=new URL(att.external_url);if(!['http:','https:'].includes(parsed.protocol))throw new Error('Unsupported link type');window.open(parsed.href,'_blank','noopener,noreferrer')}catch(err){notify(`Cannot open link: ${err.message}`)}return}try{const {data,error}=await supabase.storage.from('semester-attachments').createSignedUrl(att.storage_path,3600);if(error)throw error;window.open(data.signedUrl,'_blank','noopener,noreferrer')}catch(err){notify(`Cannot open file: ${err.message}`)}}
  async function deleteAttachment(att){if(!window.confirm(`Remove “${att.file_name}”?`))return;try{if(!isDemo&&att.storage_path){const {error}=await supabase.storage.from('semester-attachments').remove([att.storage_path]);if(error)throw error}await destroy('attachments',att.id);notify('Attachment removed')}catch(err){notify(err.message)}}

  const shownTasks=useMemo(()=>{
    let all=semesterTasks.filter(t=>{
      const attachments=attMap[t.id]||[];
      return (!searchTerm||[t.task_name,t.description,courseMap[t.course_id]?.code].some(v=>String(v||'').toLowerCase().includes(searchTerm.toLowerCase()))) &&
        (!filters.soon||isDueSoon(t)) && (!filters.week||String(t.week)===filters.week) && (!filters.course||t.course_id===filters.course) &&
        (!filters.dueFrom||(t.due_date||'')>=filters.dueFrom) && (!filters.dueTo||(t.due_date&&t.due_date<=filters.dueTo)) &&
        (!filters.type||t.task_type===filters.type) && (!filters.status||t.status===filters.status) &&
        (!filters.replied||t.replied===filters.replied) &&
        (!filters.name||t.task_name.toLowerCase().includes(filters.name.toLowerCase())) &&
        (!filters.priority||t.priority===filters.priority) &&
        (!filters.description||(t.description||'').toLowerCase().includes(filters.description.toLowerCase())) &&
        (!filters.attachment||(filters.attachment==='yes'?attachments.length>0:attachments.length===0)) &&
        (!filters.pastDue||(filters.pastDue==='yes'?isOverdue(t):!isOverdue(t)));
    });
    const val=(t,key)=>key==='course'?(courseMap[t.course_id]?.code||''):key==='due'?(t.due_date||'9999-12-31'):key==='name'?t.task_name:key==='attach'?(attMap[t.id]||[]).length:key==='pastDue'?Number(isOverdue(t)):key==='type'?t.task_type:key==='status'?t.status:key==='priority'?t.priority:key==='replied'?t.replied:key==='description'?t.description||'':t.week||0;
    all.sort((a,b)=>{let x=val(a,sort.key),y=val(b,sort.key);return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*(sort.asc?1:-1)});
    return all;
  },[semesterTasks,attMap,searchTerm,filters,sort,courseMap]);
  const updateFilter=(key,value)=>setFilters(f=>({...f,[key]:value}));
  const filterCount=Object.values(filters).filter(Boolean).length;
  const sortBy=key=>setSort(s=>({key,asc:s.key===key?!s.asc:true}));
  const downloadCsv=()=>{
    const q=v=>`"${String(v??'').replaceAll('"','""')}"`;
    const cols=['Week','Course code','Due date','Task type','Status','Replied','Task name','Priority','Attachments','Description','Past due'];
    const body=shownTasks.map(t=>[t.week,courseMap[t.course_id]?.code||'',t.due_date||'',t.task_type,t.status,t.replied,t.task_name,t.priority,(attMap[t.id]||[]).map(a=>a.file_name).join('; '),t.description,isOverdue(t)?'Yes':'No']);
    const blob=new Blob(['\uFEFF'+[cols,...body].map(row=>row.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const anchor=document.createElement('a');const href=URL.createObjectURL(blob);anchor.href=href;anchor.download=`${(selectedSemester?.title||'semester').toLowerCase().replace(/[^\w]+/g,'-')}-tasks.csv`;anchor.click();window.setTimeout(()=>URL.revokeObjectURL(href),1000);
  };

  if(authLoading||dataLoading)return <div className="loading-screen"><LogoMark/><LoaderCircle size={24} className="spin"/><p>Preparing your workspace…</p></div>;
  if(hasCloudConfig&&!session)return <AuthScreen/>;
  if(hasCloudConfig&&session&&recovering)return <PasswordUpdateScreen onDone={()=>setRecovering(false)}/>;

  const showSemester=!activePage && !['settings','courses','certs','brain'].includes(specialRoute) && !['exam','projects','resources'].includes(routeKind);
  const selectedPageChain=()=>{if(!activePage)return [];let p=activePage;const arr=[];const seen=new Set();while(p&&!seen.has(p.id)){seen.add(p.id);arr.unshift(p);p=db.pages.find(q=>q.id===p.parent_id)}return arr};
  const breadcrumbs=specialRoute==='brain'?[{label:'Workspace',type:null},{label:'Brain Dump',type:null}]:activePage?[{label:'My pages',type:null},...selectedPageChain().map(p=>({label:p.title,type:'page',id:p.id}))]:[{label:'Semesters',type:null},{label:selectedSemester?.title||'My Semester',type:'semester',id:activeSemId},...(!specialRoute?[{label:routeKind==='exam'?'Exam Mode':routeKind==='projects'?'Group Projects':routeKind==='resources'?'Resources / Materials':'Task Tracker',type:null}]:[{label:specialRoute==='settings'?'Settings':specialRoute==='courses'?'All Courses':specialRoute==='calendar'?'Calendar':'Tasks',type:null}])];

  return <div className={cn("app-shell",dark&&"v2-dark",prefs.compact&&"v2-compact")}>
    {mobileNav&&<button aria-label="Close sidebar" className="mobile-backdrop" onClick={()=>setMobileNav(false)}/>}
    <aside className={cn('sidebar',!sidebarOpen&&'sidebar-collapsed',mobileNav&&'sidebar-mobile-open')}>
      <div className="sidebar-brand"><LogoMark/><div className="brand-wordmark">semester<span>hub.</span><small>MY STUDY WORKSPACE</small></div><IconButton icon={PanelLeftClose} title="Collapse sidebar" className="sidebar-collapse" onClick={()=>setSidebarOpen(false)}/></div>
      <div className="sidebar-scroll">
        <button className="sidebar-search" onClick={()=>{document.getElementById('task-search')?.focus();navigate('semester',activeSemId);window.setTimeout(()=>document.getElementById('task-search')?.focus(),50)}}><Search size={16}/> Search tasks <span>⌕</span></button>
        <div className="sidebar-navigation">
          <button className={cn('sidebar-link',!activePage&&!specialRoute&&'sidebar-link-active')} onClick={()=>{setView('all');navigate('semester',activeSemId)}}><LayoutDashboard size={17}/> <span>Dashboard</span></button>
          <button className={cn('sidebar-link',specialRoute==='brain'&&'sidebar-link-active')} onClick={()=>navigate('special','brain')}><Brain size={17}/> <span>Brain Dump</span></button><button className="sidebar-link" onClick={()=>navigate('special','courses')}><BookOpen size={17}/> <span>All Courses</span></button><button className={cn('sidebar-link',specialRoute==='calendar'&&'sidebar-link-active')} onClick={()=>{setView('calendar');navigate('special','calendar')}}><CalendarDays size={17}/> <span>Calendar</span></button>
          <button className="sidebar-link" onClick={()=>{setView('all');navigate('semester',activeSemId);window.setTimeout(()=>document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth'}),60)}}><ListChecks size={17}/> <span>Ongoing Tasks</span></button>
        </div>
        <SectionLabel action={<IconButton icon={Plus} title="Add a semester" onClick={()=>setModal({type:'semester'})} size={15}/>}>SEMESTERS</SectionLabel>
        <button className="nav-branch-label" onClick={()=>setExpandSemesters(x=>!x)}>{expandSemesters?<ChevronDown size={15}/>:<ChevronRight size={15}/>} Academic years</button>
        {expandSemesters&&<div className="sidebar-tree">{semesters.filter(s=>!s.archived).map(s=><React.Fragment key={s.id}><button key={s.id} className={cn('sidebar-link','sidebar-child',!activePage&&activeSemId===s.id&&!specialRoute&&'sidebar-link-active')} onClick={()=>{setFilters(emptyFilters());navigate('semester',s.id)}}><span className="sidebar-emoji">📒</span><span>{s.title}</span>{weekNo(s.start_date,now)>=1&&weekNo(s.start_date,now)<=s.total_weeks&&<span className="sidebar-current-dot" title="Current semester"/>}</button><button className="sidebar-link v2-subnav" onClick={()=>navigate('exam',s.id)}>☾ <span>Exam Mode</span></button><button className="sidebar-link v2-subnav" onClick={()=>navigate('projects',s.id)}>♧ <span>Group Projects</span></button><button className="sidebar-link v2-subnav" onClick={()=>navigate('resources',s.id)}>▤ <span>Resources / Materials</span></button></React.Fragment>)}</div>}
        <SectionLabel action={<IconButton icon={Plus} title="Add navigation page" onClick={()=>setModal({type:'page',parent_id:null})} size={15}/>}>MY PAGES</SectionLabel>
        <button className="nav-branch-label" onClick={()=>setExpandPages(x=>!x)}>{expandPages?<ChevronDown size={15}/>:<ChevronRight size={15}/>} Navigation</button>
        {expandPages&&<div className="sidebar-tree"><PageTree pages={db.pages.filter(p=>!p.archived)} parentId={null} level={0} activePageId={activePage?.id} expanded={expandedPages} onToggle={id=>setExpandedPages(x=>({...x,[id]:x[id]===false?true:false}))} onOpen={id=>navigate('page',id)} onAdd={parent_id=>{setExpandedPages(x=>({...x,[parent_id]:true}));setModal({type:'page',parent_id})}}/></div>}
        <button className="add-page-link" onClick={()=>setModal({type:'page',parent_id:null})}><Plus size={15}/> Add a page</button>
        <QuickLinks store={store} notify={notify}/><button className="sidebar-link" onClick={()=>navigate('special','settings')}><Settings2 size={16}/> Workspace settings</button>
      </div>
      <div className="sidebar-bottom"><div className="sidebar-hint"><Sparkles size={17}/><div><strong>One week at a time.</strong><small>Little steps, big progress ✨</small></div></div><button className="sidebar-account" onClick={()=>setModal({type:'account'})}><div className="avatar">{(user?.email||'N').slice(0,1).toUpperCase()}</div><span><strong>{user?.email?.split('@')[0]||'Your workspace'}</strong><small>{isDemo?'Preview mode':'Cloud synced'}</small></span><MoreHorizontal size={17}/></button></div>
    </aside>
    <main className={cn('main',!sidebarOpen&&'main-full')}>
      <header className="topbar"><div className="topbar-left"><IconButton icon={Menu} title="Open navigation" className="mobile-menu" onClick={()=>setMobileNav(true)}/>{!sidebarOpen&&<IconButton icon={PanelLeftOpen} title="Expand sidebar" onClick={()=>setSidebarOpen(true)}/>}<div className="breadcrumb">{breadcrumbs.map((item,index)=><React.Fragment key={`${item.label}-${index}`}>{index>0&&<ChevronRight size={14} className="crumb-chevron"/>}<button type="button" className={cn('crumb',index===breadcrumbs.length-1&&'crumb-current')} onClick={()=>item.type&&navigate(item.type,item.id)} disabled={!item.type}><span>{item.label}</span></button></React.Fragment>)}</div></div><div className="topbar-right">{specialRoute!=='brain'&&<IconButton icon={Brain} title="Quick Brain Dump" onClick={()=>setModal({type:'brain'})}/>}<span className="topbar-date"><CalendarDays size={14}/>{new Intl.DateTimeFormat('en-MY',{weekday:'short',day:'numeric',month:'short'}).format(now)}</span><IconButton icon={Settings2} title="Semester settings" onClick={()=>setModal({type:'semester',record:selectedSemester})}/><div className="avatar avatar-top">{(user?.email||'N').slice(0,1).toUpperCase()}</div></div></header>
      <div className="workspace">
        {isDemo&&<div className="demo-banner"><Info size={16}/><span><strong>Preview mode.</strong> You can try everything, but changes will reset when the page reloads. Connect Supabase to save permanently.</span><button onClick={()=>setModal({type:'setup'})}>How to connect <ArrowRight size={14}/></button></div>}
        {specialRoute==='brain'?<BrainDump key={user?.id||'preview'} store={store} notify={notify} db={db} upsert={upsert}/>:routeKind==='projects'&&selectedSemester?<GroupProjects key={activeSemId} semester={selectedSemester} courses={semesterCourses} store={store} notify={notify} user={user} demo={isDemo} prefs={prefs}/>:routeKind==='resources'&&selectedSemester?<Resources key={activeSemId} semester={selectedSemester} courses={semesterCourses} store={store} notify={notify} user={user} demo={isDemo} prefs={prefs}/>:routeKind==='exam'?<ExamPage key={activeSemId} semester={selectedSemester} courses={semesterCourses} store={store} notify={notify} dark={!!prefs.examMode} toggle={()=>updatePrefs({examMode:!prefs.examMode})}/>:specialRoute==='courses'?<AllCourses db={db} upsert={upsert} notify={notify} activeSemId={activeSemId}/>:specialRoute==='settings'?<WorkspaceSettings demo={isDemo} db={db} store={store} prefs={prefs} update={updatePrefs} upsert={upsert} notify={notify}/>:activePage&&activePage.template&&! ['notes','courseNotes'].includes(activePage.template)?<TemplatePage prefs={prefs} key={activePage.id} page={activePage} store={store} notify={notify} upsert={upsert} user={user} demo={isDemo} onAdd={()=>setModal({type:'page',parent_id:activePage.id})}/>:activePage?<PageEditor key={activePage.id} page={activePage} breadcrumbs={selectedPageChain()} onSave={payload=>saveBasic('pages',payload)} onAddSubpage={()=>setModal({type:'page',parent_id:activePage.id})} onDelete={()=>deletePage(activePage)} saving={saving}/> :
          showSemester? <>
            <section className="hero"><div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/><div className="hero-content"><div className="hero-kicker"><span className="hero-sparkle">✳</span> YOUR ACADEMIC HOME BASE</div><h1>{selectedSemester?.title||'My Semester'}<span>Task Tracker<span className="hero-period">.</span></span></h1><p>Stay on top of your tasks, your way.</p></div><div className="hero-decoration" aria-hidden="true"><div className="hero-star">✺</div><div className="hero-flower">✽</div><div className="hero-small-star">✳</div></div></section>
            {selectedSemester&&<>
              <div className="dashboard-heading"><div><div className="eyebrow">OVERVIEW</div><h2>Let's make this week count <span>✦</span></h2><p>All the important things, all in one spot.</p></div><button className="btn btn-quiet btn-outline" onClick={()=>setModal({type:'semester',record:selectedSemester})}><Settings2 size={16}/> Semester settings</button></div>
              <section className="stats-grid"><StatCard icon={ListChecks} color="lavender" label="Total tasks" onClick={()=>{setFilters({...emptyFilters(),...{}});document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth'})}} value={semesterTasks.length} sub="Across all courses"/><StatCard icon={CheckCircle2} color="mint" label="Completed" onClick={()=>{setFilters({...emptyFilters(),...{status:'Done'}});document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth'})}} value={doneCount} sub={`${percent}% finished`}/><StatCard icon={Clock3} color="yellow" label="Due this week" onClick={()=>{setFilters({...emptyFilters(),...{dueFrom:isoLocal(now),dueTo:isoLocal(plusDays(now,7)),soon:'yes'}});document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth'})}} value={soonCount} sub="Next 7 days"/><StatCard icon={AlertCircle} color="rose" label="Past due" onClick={()=>{setFilters({...emptyFilters(),...{pastDue:'yes'}});document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth'})}} value={overdueCount} sub="Needs attention"/></section>
              <section className="week-panel"><div className="week-head"><div className="week-heading-icon"><CalendarDays size={21}/></div><div className="week-heading-copy"><h3>Semester timeline</h3><p>{formatDate(selectedSemester.start_date)} – {formatDate(isoLocal(plusDays(monday(parseLocal(selectedSemester.start_date)),selectedSemester.total_weeks*7-1)))}</p></div><div className="week-badge">{currentWeek<1?'Starts soon':currentWeek>selectedSemester.total_weeks?'Semester finished':`Week ${currentWeek} of ${selectedSemester.total_weeks}`}</div></div><div className="week-progress"><div style={{width:`${Math.max(0,Math.min(100,(currentWeek-1)/selectedSemester.total_weeks*100))}%`}}/></div><div className="weeks-grid">{Array.from({length:selectedSemester.total_weeks},(_,i)=>i+1).map(n=><button key={n} className={cn('week-tile',n===currentWeek&&'week-tile-current',n<currentWeek&&'week-tile-past',String(n)===filters.week&&'week-tile-selected')} title={weekRange(selectedSemester.start_date,n)} onClick={()=>{updateFilter('week',filters.week===String(n)?'':String(n));document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth',block:'start'})}}><strong>{String(n).padStart(2,'0')}</strong><span>{n===currentWeek?'NOW':n<currentWeek?'PAST':'WEEK'}</span></button>)}</div><div className="week-footer"><span><span className="key-dot key-past"/> Past weeks</span><span><span className="key-dot key-now"/> Current week</span><span><span className="key-dot key-upcoming"/> Upcoming</span><span className="week-select-hint">Click a week to filter tasks</span></div></section>
              <section className="tasks-section" id="tasks-section"><div className="section-heading"><div><div className="eyebrow">YOUR WORKLOAD</div><h2>Task database <span className="heading-count">{shownTasks.length}</span></h2><p>Organise assignments, files, deadlines and more.</p></div><div className="section-heading-actions"><button className="btn btn-quiet btn-outline" onClick={()=>setModal({type:'course'})}><Plus size={16}/> Add course</button><button className="btn btn-primary" onClick={()=>setEditorTask(emptyTask(selectedSemester,weekBound))}><Plus size={17}/> New task</button></div></div>
                <div className="database"><div className="database-controls"><div className="view-tabs">{[{id:'all',icon:LayoutDashboard,label:'All tasks'},{id:'course',icon:BookOpen,label:'By course'},{id:'status',icon:List,label:'By status'},{id:'checklist',icon:SquareCheckBig,label:'Checklist'},{id:'calendar',icon:CalendarDays,label:'Calendar'}].map(v=><button key={v.id} className={cn('view-tab',view===v.id&&'view-tab-active')} onClick={()=>setView(v.id)}><v.icon size={15}/>{v.label}</button>)}</div><div className="database-tools"><div className="db-search"><Search size={15}/><input id="task-search" aria-label="Search tasks" placeholder="Search tasks..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}/></div><IconButton icon={Filter} className={cn(showFilters&&'icon-btn-active')} title="Filter all columns" onClick={()=>{setShowFilters(x=>!x);setShowColumns(false)}}/><IconButton icon={SlidersHorizontal} title="Show/hide columns" className={cn(showColumns&&'icon-btn-active')} onClick={()=>{setShowColumns(x=>!x);setShowFilters(false)}}/><IconButton icon={Download} title="Export visible tasks to CSV" onClick={downloadCsv}/></div></div>
                {showFilters&&<FilterPanel value={filters} onChange={updateFilter} onReset={()=>setFilters(emptyFilters())} courses={semesterCourses} totalWeeks={selectedSemester.total_weeks} count={filterCount}/>}
                {showColumns&&<div className="column-panel"><strong>Visible columns</strong><div className="column-choice-grid">{TABLE_COLUMNS.map(col=><label key={col.key}><input type="checkbox" checked={visibleCols.includes(col.key)} onChange={()=>setVisibleCols(v=>v.includes(col.key)?v.filter(k=>k!==col.key):[...v,col.key])}/>{col.label}</label>)}</div><button className="text-link" onClick={()=>setVisibleCols(TABLE_COLUMNS.map(c=>c.key))}>Show all columns</button></div>}
                {filterCount>0&&<div className="active-filter-line"><Filter size={14}/>{filterCount} active filter{filterCount!==1?'s':''} <button onClick={()=>setFilters(emptyFilters())}>Clear all <X size={12}/></button></div>}
                {view==='checklist'?<ChecklistView tasks={shownTasks} courseMap={courseMap} onOpen={setEditorTask} onCheck={task=>quickPatchTask(task,{status:task.status==='Done'?'Not started':'Done'})}/>:
                  view==='calendar'?<CalendarView tasks={shownTasks} courseMap={courseMap} onOpen={setEditorTask}/>:
                  <TaskTable tasks={shownTasks} courses={semesterCourses} courseMap={courseMap} attMap={attMap} view={view} visibleCols={visibleCols} sort={sort} onSort={sortBy} onOpen={setEditorTask} onStatus={(task,status)=>quickPatchTask(task,{status})} onReplied={(task,replied)=>quickPatchTask(task,{replied})} onFilterHeader={()=>{setShowFilters(true);setShowColumns(false)}}/>}
                <div className="database-footer"><button onClick={()=>setEditorTask(emptyTask(selectedSemester,weekBound))}><Plus size={15}/> New task</button><span>{shownTasks.length} of {semesterTasks.length} tasks · {isDemo?'Preview only':'Saved in cloud'}</span></div></div>
              </section>
              <WeeklyProgress courses={semesterCourses} tasks={semesterTasks} week={weekBound}/><section className="courses-panel"><div className="courses-head"><div><h3>Your courses</h3><p>Keep your subjects neat and colour-coded.</p></div><button className="text-link" onClick={()=>setModal({type:'course'})}><Plus size={15}/> Add course</button></div><div className="course-cards">{semesterCourses.map(c=><div className="course-card" key={c.id}><span className="course-card-icon" style={{background:c.color}}><BookOpen size={18}/></span><div><strong>{c.code}</strong><span>{c.title||'Untitled course'}</span></div><IconButton icon={MoreHorizontal} title={`Edit ${c.code}`} onClick={()=>setModal({type:'course',record:c})}/></div>)}{!semesterCourses.length&&<p className="empty-courses">No courses yet. Add one to group your tasks.</p>}</div></section>
            </>}
          </> : <div/>}
        <footer className="workspace-footer"><span>✳ semesterhub. · Made for the little wins</span><span>{isDemo?'Preview workspace':'Protected by Supabase Auth + RLS'}</span></footer>
      </div>
    </main>
    {editorTask&&<TaskDrawer key={editorTask.id||'new'} task={editorTask} courses={semesterCourses} semester={selectedSemester} attachments={attMap[editorTask.id]||[]} saving={saving} onSave={saveTask} onClose={()=>setEditorTask(null)} onDelete={deleteTask} onUpload={uploadFile} onLink={addExternalLink} onOpenAttachment={openAttachment} onDeleteAttachment={deleteAttachment} demo={isDemo}/>}
    {modal?.type==='brain'&&<Overlay onClose={()=>setModal(null)}><div className="modal-header"><div className="modal-icon"><Brain size={20}/></div><div><h2>Quick Brain Dump</h2><p>Capture a thought without leaving this page.</p></div><IconButton icon={X} title="Close" onClick={()=>setModal(null)}/></div><div className="modal-content"><QuickBrainDump store={store} notify={notify} onDone={()=>setModal(null)}/></div></Overlay>}
    {modal&&modal.type!=='brain'&&<ModalRouter modal={modal} semesters={semesters} courses={semesterCourses} pages={db.pages} activeSemesterId={activeSemId} onClose={()=>setModal(null)} onSave={(table,input)=>saveBasic(table,input,table==='semesters'&&!input.id?(saved)=>navigate('semester',saved.id):table==='pages'&&!input.id?(saved)=>navigate('page',saved.id):undefined)} saving={saving} onDeleteSemester={deleteSemester} onDeleteCourse={deleteCourse} onDeletePage={deletePage} onSignOut={async()=>{if(hasCloudConfig)await supabase.auth.signOut();setModal(null)}} isDemo={isDemo} onGoSetup={()=>setModal({type:'setup'})}/>}
    {toast&&<div className="toast" role="status"><Info size={17}/><span>{toast}</span><button aria-label="Dismiss message" onClick={()=>setToast('')}><X size={15}/></button></div>}
  </div>;
}

const TABLE_COLUMNS=[
  {key:'week',label:'Week',icon:CalendarDays},
  {key:'course',label:'Course code',icon:BookOpen},
  {key:'due',label:'Due date',icon:Calendar},
  {key:'type',label:'Task type',icon:Folder},
  {key:'status',label:'Status',icon:Circle},
  {key:'replied',label:'Replied',icon:CheckCheck},
  {key:'name',label:'Task name',icon:AlignLeft},
  {key:'priority',label:'Priority',icon:AlertCircle},
  {key:'attach',label:'Attach file',icon:Paperclip},
  {key:'description',label:'Description',icon:FileText},
  {key:'pastDue',label:'Past due',icon:Clock3}
];

function PageTree({pages,parentId,level,activePageId,expanded,onToggle,onOpen,onAdd}){
  const children=pages.filter(p=>p.parent_id===parentId).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
  return children.map(p=>{
    const hasChildren=pages.some(q=>q.parent_id===p.id);const open=expanded[p.id]!==false;
    return <React.Fragment key={p.id}><div className={cn('tree-row',activePageId===p.id&&'tree-row-active')} style={{paddingLeft:`${level*13+4}px`}}><button className="tree-expander" title={hasChildren?'Expand or collapse':'No subpages'} onClick={()=>hasChildren&&onToggle(p.id)}>{hasChildren?(open?<ChevronDown size={14}/>:<ChevronRight size={14}/>):<span className="tree-empty"/>}</button><button className="tree-title" onClick={()=>onOpen(p.id)}><span>{p.icon||defaultIcon}</span><span>{p.title}</span></button><button className="tree-add" title={`Add subpage under ${p.title}`} onClick={()=>onAdd(p.id)}><Plus size={14}/></button></div>{hasChildren&&open&&<PageTree pages={pages} parentId={p.id} level={level+1} activePageId={activePageId} expanded={expanded} onToggle={onToggle} onOpen={onOpen} onAdd={onAdd}/>}</React.Fragment>;
  });
}
function StatCard({icon:Icon,color,label,value,sub,onClick}){return <button onClick={onClick} className={"stat-card v2-stat-"+color}><div className={cn('stat-icon',`stat-${color}`)}><Icon size={20}/></div><div className="stat-label">{label}</div><div className="stat-value">{value.toString().padStart(2,'0')}</div><div className="stat-sub">{sub}</div><div className="stat-corner">✳</div></button>}
function FilterPanel({value,onChange,onReset,courses,totalWeeks,count}){
  return <div className="filter-panel"><div className="filter-title"><div><Filter size={16}/><strong>Filter your database</strong><span>Refine any column</span></div>{count>0&&<button className="text-link" onClick={onReset}>Clear filters <X size={13}/></button>}</div><div className="filter-grid"><Field label="Week"><Select value={value.week} onChange={v=>onChange('week',v)} options={Array.from({length:totalWeeks},(_,i)=>({value:String(i+1),label:`Week ${i+1}`}))}/></Field><Field label="Course code"><Select value={value.course} onChange={v=>onChange('course',v)} options={courses.map(c=>({value:c.id,label:c.code}))}/></Field><Field label="Due from"><input type="date" value={value.dueFrom} onChange={e=>onChange('dueFrom',e.target.value)}/></Field><Field label="Due until"><input type="date" value={value.dueTo} onChange={e=>onChange('dueTo',e.target.value)}/></Field><Field label="Task type"><Select value={value.type} onChange={v=>onChange('type',v)} options={TASK_TYPES}/></Field><Field label="Status"><Select value={value.status} onChange={v=>onChange('status',v)} options={STATUSES}/></Field><Field label="Replied"><Select value={value.replied} onChange={v=>onChange('replied',v)} options={REPLIES}/></Field><Field label="Priority"><Select value={value.priority} onChange={v=>onChange('priority',v)} options={PRIORITIES}/></Field><Field label="Task name"><input type="search" value={value.name} placeholder="Contains..." onChange={e=>onChange('name',e.target.value)}/></Field><Field label="Description"><input type="search" value={value.description} placeholder="Contains..." onChange={e=>onChange('description',e.target.value)}/></Field><Field label="Attachment"><Select value={value.attachment} onChange={v=>onChange('attachment',v)} options={[{value:'yes',label:'Has attachment'},{value:'no',label:'No attachment'}]}/></Field><Field label="Past due" onClick={()=>{setFilters({...emptyFilters(),...{pastDue:'yes'}});document.getElementById('tasks-section')?.scrollIntoView({behavior:'smooth'})}}><Select value={value.pastDue} onChange={v=>onChange('pastDue',v)} options={[{value:'yes',label:'Past due'},{value:'no',label:'Not past due'}]}/></Field></div></div>;
}
function TaskTable({tasks,courses,courseMap,attMap,view,visibleCols,sort,onSort,onOpen,onStatus,onReplied,onFilterHeader}){
  const cols=[...TABLE_COLUMNS].sort((a,b)=>Number(b.key==='name')-Number(a.key==='name')).filter(c=>visibleCols.includes(c.key));
  const groupOrder=view==='course'?[...courses.map(c=>c.id),'unassigned']:view==='status'?STATUSES:['all'];
  const groups=groupOrder.map(group=>({key:group,name:view==='course'?(courseMap[group]?.code||'Unassigned'):view==='status'?group:'',items:view==='course'?tasks.filter(t=>(t.course_id||'unassigned')===group):view==='status'?tasks.filter(t=>t.status===group):tasks})).filter(g=>g.items.length||view==='all');
  return <div className="table-scroll" role="region" aria-label="Tasks database" tabIndex={0}><table className="task-table"><thead><tr>{cols.map(c=><th className={cn('th-'+c.key,sort.key===c.key&&'th-sorted')} key={c.key}><button onClick={()=>onSort(c.key)} title={`Sort by ${c.label}`}><c.icon size={14}/><span>{c.label}</span><ArrowUpDown size={12}/></button><button className="th-filter" onClick={onFilterHeader} title={`Filter ${c.label}`} aria-label={`Filter ${c.label}`}><Filter size={11}/></button></th>)}</tr></thead><tbody>{groups.map(g=><React.Fragment key={g.key}>{view!=='all'&&<tr className="group-row"><td colSpan={Math.max(1,cols.length)}><ChevronDown size={14}/><span className="group-dot" style={{background:view==='course'?courseMap[g.key]?.color||'#e4e2e0':'#d7d9e7'}}/>{g.name}<span className="group-count">{g.items.length}</span></td></tr>}{g.items.map(t=><tr key={t.id} className="task-row">{cols.map(c=><td key={c.key} className={cn(`cell-${c.key}`)}>{c.key==='week'?<Pill variant="week">{t.week?`Week ${t.week}`:'—'}</Pill>:c.key==='course'?courseMap[t.course_id]?<span className="course-tag" style={{background:courseMap[t.course_id].color+'75'}}>{courseMap[t.course_id].code}</span>:<span className="muted">—</span>:c.key==='due'?<button className={cn('date-link',isOverdue(t)&&'date-overdue')} onClick={()=>onOpen(t)}>{t.due_date?<>{isOverdue(t)&&<AlertCircle size={12}/>} {formatDate(t.due_date,{day:'2-digit',month:'short',year:'2-digit'})}</>:'—'}</button>:c.key==='type'?<Pill variant="type">{t.task_type}</Pill>:c.key==='status'?<select className={cn('inline-select',`inline-${statusStyle[t.status]||'notstarted'}`)} aria-label={`Status for ${t.task_name}`} value={t.status} onChange={e=>onStatus(t,e.target.value)}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select>:c.key==='replied'?<select className={cn('inline-select',t.replied==='Replied'?'inline-done':t.replied==='Pending'?'inline-pending':'inline-muted')} value={t.replied} aria-label={`Reply status for ${t.task_name}`} onChange={e=>onReplied(t,e.target.value)}>{REPLIES.map(r=><option key={r}>{r}</option>)}</select>:c.key==='name'?<button className="task-name-button" onClick={()=>onOpen(t)}><FileText size={15}/><span>{t.task_name}</span></button>:c.key==='priority'?<Pill variant={priorityStyle[t.priority]}>{t.priority}</Pill>:c.key==='attach'?(attMap[t.id]||[]).length?<button className="attachment-link" onClick={()=>onOpen(t)}><Paperclip size={14}/>{(attMap[t.id]||[]).length} file{(attMap[t.id]||[]).length!==1?'s':''}</button>:<span className="muted">—</span>:c.key==='description'?<button className="description-cell" onClick={()=>onOpen(t)} title={t.description||'Add description'}>{t.description||'Add description...'}</button>:c.key==='pastDue'?isOverdue(t)?<Pill variant="overdue" dot>Overdue</Pill>:<span className="cell-dash">—</span>:null}</td>)}</tr>)}</React.Fragment>)}{!tasks.length&&<tr><td colSpan={Math.max(cols.length,1)}><div className="empty-table"><span>✦</span><strong>No tasks found</strong><p>Try clearing the filters or add your first task.</p></div></td></tr>}</tbody></table></div>;
}
function ChecklistView({tasks,courseMap,onOpen,onCheck}){
  return <div className="checklist-view">{tasks.map(t=><div className={cn('checklist-row',t.status==='Done'&&'checklist-done')} key={t.id}><button className="check-btn" onClick={()=>onCheck(t)} aria-label={`${t.status==='Done'?'Uncheck':'Complete'} ${t.task_name}`}>{t.status==='Done'?<CheckCircle2 size={22}/>:<Circle size={22}/>}</button><div><button className="check-title" onClick={()=>onOpen(t)}>{t.task_name}</button><span>{courseMap[t.course_id]?.code||'No course'} · {formatDate(t.due_date)} · {t.task_type}</span></div><Pill variant={priorityStyle[t.priority]}>{t.priority}</Pill><IconButton icon={ChevronRight} title="Open task" onClick={()=>onOpen(t)}/></div>)}{!tasks.length&&<div className="empty-table">No tasks match your filters.</div>}</div>;
}
function CalendarView({tasks,courseMap,onOpen}){
  const groups=[...tasks].sort((a,b)=>(a.due_date||'9999').localeCompare(b.due_date||'9999')).reduce((acc,t)=>{(acc[t.due_date||'No due date']??=[]).push(t);return acc},{});
  return <div className="agenda-view">{Object.entries(groups).map(([day,items])=><div className="agenda-day" key={day}><div className="agenda-date"><CalendarDays size={17}/><strong>{day==='No due date'?day:formatDate(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</strong><span>{items.length} task{items.length!==1?'s':''}</span></div>{items.map(t=><button className="agenda-task" key={t.id} onClick={()=>onOpen(t)}><span className={cn('agenda-dot',t.status==='Done'&&'agenda-dot-done')}/><strong>{t.task_name}</strong><span>{courseMap[t.course_id]?.code||'No course'}</span><Pill variant={statusStyle[t.status]}>{t.status}</Pill></button>)}</div>)}{!tasks.length&&<div className="empty-table">No deadlines match your filters.</div>}</div>;
}
function PageEditor({page,breadcrumbs,onSave,onAddSubpage,onDelete,saving}){
  const [title,setTitle]=useState(page.title);const [icon,setIcon]=useState(page.icon||defaultIcon);const [content,setContent]=useState(page.content||'');const [dirty,setDirty]=useState(false);
  const save=async()=>{if(!title.trim())return;const result=await onSave({...page,title:title.trim(),icon,content});if(result)setDirty(false)};
  return <section className="page-editor"><div className="page-cover"><span>✴</span><span>✳</span><span>✦</span></div><div className="page-inner"><div className="page-emoji">{icon}</div><div className="page-editor-title"><input aria-label="Page title" value={title} onChange={e=>{setTitle(e.target.value);setDirty(true)}}/><div className="page-editor-actions"><button className="btn btn-quiet btn-outline" onClick={onAddSubpage}><Plus size={15}/> Add subpage</button><button className="btn btn-quiet btn-outline text-danger" onClick={onDelete}><Trash2 size={15}/> Delete</button><button className="btn btn-primary" onClick={save} disabled={saving||!dirty||!title.trim()}>{saving?<LoaderCircle className="spin" size={15}/>:<Save size={15}/>} Save</button></div></div><p className="page-subtitle">A little space for everything worth remembering.</p><div className="page-edit-tools"><span>Page icon</span>{['📄','📝','📚','📆','💡','🌿','🔖','🎓','🧠','📎','⭐','📌'].map(opt=><button key={opt} className={cn('emoji-pick',icon===opt&&'emoji-pick-active')} onClick={()=>{setIcon(opt);setDirty(true)}}>{opt}</button>)}</div><div className="page-content-title">Notes & content</div><div className="v2-toolbar">{[['Heading','# Heading'],['Bold','**text**'],['Italic','*text*'],['List','- Item'],['Checklist','- [ ] Item'],['Divider','---'],['Link','[Name](https://)']].map(([label,insert])=><button key={label} className="btn btn-quiet btn-outline" onClick={()=>{setContent(c=>c+'\n'+insert);setDirty(true)}}>{label}</button>)}</div><textarea className="page-notes" aria-label="Page content" placeholder="Start writing your notes... Paste links, ideas, to-do lists, anything.\n\nChanges are saved to the cloud when you click Save." value={content} onChange={e=>{setContent(e.target.value);setDirty(true)}} rows={16}/><div className="note-save-hint">{dirty?'● Unsaved changes — click Save to sync':'✓ All changes saved'} · Markdown-style notes</div></div></section>;
}
function TaskDrawer({task,courses,semester,attachments,saving,onSave,onClose,onDelete,onUpload,onLink,onOpenAttachment,onDeleteAttachment,demo}){
  const [data,setData]=useState(task);const [linkValue,setLinkValue]=useState('');const [showLink,setShowLink]=useState(false);
  const update=(key,value)=>setData(d=>({...d,[key]:value}));
  const isNew=!task.id;
  const fileRef=useRef(null);
  const handleSave=async(e)=>{e.preventDefault();const result=await onSave(data);if(result)setData(result)};
  return <div className="drawer-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><aside className="task-drawer" role="dialog" aria-modal="true" aria-label="Task details"><div className="drawer-top"><span><FileText size={16}/> {isNew?'New task':'Task details'}</span><IconButton icon={X} title="Close drawer" onClick={onClose}/></div><div className="drawer-body"><div className="drawer-eyebrow">{semester?.title||'Semester'} / TASK DATABASE</div><form id="task-form" onSubmit={handleSave}><input className="drawer-task-title" aria-label="Task name" required placeholder="Untitled task" value={data.task_name} onChange={e=>update('task_name',e.target.value)}/><div className="drawer-field-grid"><Field label="Course"><Select value={data.course_id||''} onChange={v=>update('course_id',v)} options={courses.map(c=>({value:c.id,label:`${c.code} — ${c.title}`}))} placeholder="No course"/></Field><Field label="Week"><Select value={String(data.week||'')} onChange={v=>update('week',v?Number(v):null)} options={Array.from({length:semester?.total_weeks||14},(_,i)=>({value:String(i+1),label:`Week ${i+1}`}))} placeholder="None"/></Field><Field label="Due date"><input type="date" value={data.due_date||''} onChange={e=>update('due_date',e.target.value)}/></Field><Field label="Task type"><Select value={data.task_type} onChange={v=>update('task_type',v)} options={TASK_TYPES} placeholder={null}/></Field><Field label="Status"><Select value={data.status} onChange={v=>update('status',v)} options={STATUSES} placeholder={null}/></Field><Field label="Replied"><Select value={data.replied} onChange={v=>update('replied',v)} options={REPLIES} placeholder={null}/></Field><Field label="Priority"><Select value={data.priority} onChange={v=>update('priority',v)} options={PRIORITIES} placeholder={null}/></Field><Field label="Assignee"><input value={data.assignee||''} onChange={e=>update('assignee',e.target.value)} placeholder="Me"/></Field></div><div className="drawer-section"><h4>Description</h4><textarea rows={5} placeholder="Add details, links, instructions..." value={data.description||''} onChange={e=>update('description',e.target.value)}/></div><div className="drawer-section"><div className="drawer-section-head"><h4>Attachments <span>{attachments.length}</span></h4>{!isNew&&<div className="attachment-actions"><button type="button" onClick={()=>setShowLink(x=>!x)}><Link size={14}/> Add link</button><button type="button" onClick={()=>fileRef.current?.click()} disabled={saving||demo}><UploadCloud size={14}/> Upload file</button><input ref={fileRef} type="file" hidden onChange={e=>{const f=e.target.files?.[0];if(f)onUpload(f,task);e.target.value=''}}/></div>}</div>{isNew?<p className="drawer-hint">Save the task first to attach files or links.</p>:<>{demo&&<p className="drawer-hint">File uploads require cloud setup. External links work in preview.</p>}{showLink&&<div className="link-add"><input type="url" placeholder="https://example.com/materials" value={linkValue} onChange={e=>setLinkValue(e.target.value)}/><button className="btn btn-secondary" type="button" onClick={async()=>{if(!linkValue.trim())return;await onLink(task,linkValue.trim());setLinkValue('');setShowLink(false)}}>Add</button></div>}{attachments.map(att=><div className="attachment-item" key={att.id}><span className="attachment-icon">{att.external_url?<Link size={16}/>:<File size={16}/>}</span><button type="button" onClick={()=>onOpenAttachment(att)} title="Open attachment">{att.file_name}{att.archived_at?' (archived offline)':att.compression?' (compressed)':''}</button><IconButton icon={Trash2} title="Remove attachment" onClick={()=>onDeleteAttachment(att)} size={14}/></div>)}{!attachments.length&&<div className="attachments-empty"><Paperclip size={18}/> No attachments yet</div>}</>}</div></form></div><div className="drawer-footer">{!isNew?<button className="btn btn-quiet text-danger" onClick={()=>onDelete(task)}><Trash2 size={16}/> Delete</button>:<span/>}<button className="btn btn-quiet" onClick={onClose}>Close</button><button className="btn btn-primary" form="task-form" disabled={saving||!data.task_name.trim()}>{saving?<LoaderCircle size={16} className="spin"/>:<Save size={16}/>} {isNew?'Create task':'Save changes'}</button></div></aside></div>;
}
function ModalRouter({modal,semesters,courses,pages,activeSemesterId,onClose,onSave,saving,onDeleteSemester,onDeleteCourse,onDeletePage,onSignOut,isDemo,onGoSetup}){
  if(modal.type==='setup')return <Overlay onClose={onClose} wide><div className="modal-header"><div className="modal-icon"><Cloud size={20}/></div><div><h2>Connect your cloud database</h2><p>Set up Supabase once, then everything syncs automatically.</p></div><IconButton icon={X} title="Close" onClick={onClose}/></div><div className="modal-content setup-steps"><p><strong>1.</strong> Create a free project at <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">supabase.com/dashboard <ExternalLink size={13}/></a></p><p><strong>2.</strong> In Supabase → <b>SQL Editor</b>, run the bundled <code>supabase/schema.sql</code> file.</p><p><strong>3.</strong> Copy your <b>Project URL</b> and <b>publishable / anon key</b> from Project Settings → API.</p><p><strong>4.</strong> Add them as GitHub repository <b>Actions secrets</b> named <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.</p><p><strong>5.</strong> Push the project to GitHub, set Pages source to <b>GitHub Actions</b>, and sign up on your live site.</p><div className="setup-warning"><ShieldCheck size={18}/> Never use a Supabase <b>service_role</b> or secret API key in frontend code. Use only the publishable / anon key with row-level security.</div></div><div className="modal-bottom"><button className="btn btn-primary" onClick={onClose}>Got it <Check size={15}/></button></div></Overlay>;
  if(modal.type==='account')return <Overlay onClose={onClose}><div className="modal-header"><div className="modal-icon"><Settings2 size={20}/></div><div><h2>Workspace settings</h2><p>Your private semester space</p></div><IconButton icon={X} title="Close" onClick={onClose}/></div><div className="modal-content"><div className="account-card"><ShieldCheck size={21}/><div><strong>{isDemo?'Preview workspace':'Connected workspace'}</strong><span>{isDemo?'Changes are temporary until Supabase is connected.':'Your tasks and notes are private to your account.'}</span></div></div><button className="account-option" onClick={onGoSetup}><Cloud size={18}/> Cloud setup guide <ChevronRight size={16}/></button>{!isDemo&&<button className="account-option text-danger" onClick={onSignOut}><LogOut size={18}/> Sign out <ChevronRight size={16}/></button>}</div></Overlay>;
  if(modal.type==='semester')return <SemesterModal key={modal.record?.id||'new'} record={modal.record} saving={saving} onClose={onClose} onSave={payload=>onSave('semesters',payload)} onDelete={modal.record&&semesters.length>1?()=>{onClose();onDeleteSemester(modal.record)}:null}/>;
  if(modal.type==='course')return <CourseModal key={modal.record?.id||'new'} record={modal.record} courses={courses} activeSemesterId={activeSemesterId} saving={saving} onClose={onClose} onSave={payload=>onSave('courses',payload)} onDelete={modal.record?()=>{onClose();onDeleteCourse(modal.record)}:null}/>;
  if(modal.type==='page')return <PageModal parent_id={modal.parent_id||null} pages={pages} onClose={onClose} onSave={payload=>onSave('pages',payload)} saving={saving}/>;
  return null;
}
function SemesterModal({record,onClose,onSave,onDelete,saving}){
  const [title,setTitle]=useState(record?.title||'');const [start,setStart]=useState(record?.start_date||isoLocal(monday(new Date())));const [total,setTotal]=useState(record?.total_weeks||14);
  return <Overlay onClose={onClose}><div className="modal-header"><div className="modal-icon"><GraduationCap size={21}/></div><div><h2>{record?'Semester settings':'New semester'}</h2><p>Define your academic timeline.</p></div><IconButton icon={X} title="Close" onClick={onClose}/></div><form className="modal-content" onSubmit={e=>{e.preventDefault();onSave({...record,title:title.trim(),start_date:start,total_weeks:Number(total)})}}><Field label="Semester name"><input required maxLength={80} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Semester 5"/></Field><Field label="First day of semester" hint="The current week is calculated from the Monday of this date, automatically."><input type="date" required value={start} onChange={e=>setStart(e.target.value)}/></Field><Field label="Number of weeks"><input type="number" min="1" max="52" required value={total} onChange={e=>setTotal(e.target.value)}/></Field><div className="modal-note"><CalendarDays size={17}/> Your weekly timeline and “Week X” indicator update automatically based on the start date.</div>{onDelete&&<button className="text-link text-danger" type="button" onClick={onDelete}><Trash2 size={14}/> Delete this semester</button>}<FormButtons saving={saving} onCancel={onClose} submitLabel={record?'Save settings':'Create semester'}/></form></Overlay>;
}
function CourseModal({record,courses,activeSemesterId,onClose,onSave,onDelete,saving}){
  const [code,setCode]=useState(record?.code||'');const [title,setTitle]=useState(record?.title||'');const [color,setColor]=useState(record?.color||COURSE_COLORS[0]);
  const semId=record?.semester_id||activeSemesterId;
  // A newly empty semester gets its semester id via the caller below.
  return <Overlay onClose={onClose}><div className="modal-header"><div className="modal-icon"><BookOpen size={20}/></div><div><h2>{record?'Edit course':'Add a course'}</h2><p>Give your subjects their own colours.</p></div><IconButton icon={X} title="Close" onClick={onClose}/></div><form className="modal-content" onSubmit={e=>{e.preventDefault();onSave({...record,semester_id:semId,code:code.trim().toUpperCase(),title:title.trim(),color})}}><Field label="Course code"><input required placeholder="CSC580" maxLength={24} value={code} onChange={e=>setCode(e.target.value)}/></Field><Field label="Course name"><input required placeholder="Parallel Processing" value={title} onChange={e=>setTitle(e.target.value)}/></Field><Field label="Colour"><div className="color-grid">{COURSE_COLORS.map(c=><button key={c} type="button" className={cn('color-choice',color===c&&'color-choice-selected')} style={{background:c}} onClick={()=>setColor(c)} aria-label={`Choose ${c}`}>{color===c&&<Check size={17}/>}</button>)}</div></Field>{onDelete&&<button type="button" className="text-link text-danger" onClick={onDelete}><Trash2 size={14}/> Delete course</button>}<FormButtons saving={saving} onCancel={onClose} submitLabel={record?'Save course':'Add course'}/></form></Overlay>;
}
function PageModal({parent_id,pages,onClose,onSave,saving}){
  const [title,setTitle]=useState('');const [icon,setIcon]=useState('📄');const [template,setTemplate]=useState('notes');const parent=pages.find(p=>p.id===parent_id);
  return <Overlay onClose={onClose}><div className="modal-header"><div className="modal-icon"><FilePlus2 size={21}/></div><div><h2>{parent?'New subpage':'New navigation page'}</h2><p>{parent?`Under ${parent.title}`:'Keep everything just a click away.'}</p></div><IconButton icon={X} title="Close" onClick={onClose}/></div><form className="modal-content" onSubmit={e=>{e.preventDefault();onSave({parent_id,title:title.trim(),icon,template,content:'',sort_order:pages.filter(p=>p.parent_id===parent_id).length})}}><Field label="Page title"><input required autoFocus maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Lecture Notes"/></Field><Field label="Page template"><select value={template} onChange={e=>setTemplate(e.target.value)}>{Object.entries(templates).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field><Field label="Page icon"><div className="color-grid">{['📄','📝','📚','📆','💡','🌿','🔖','🎓','🧠','📎','⭐','📌'].map(opt=><button className={cn('emoji-pick',icon===opt&&'emoji-pick-active')} type="button" onClick={()=>setIcon(opt)} key={opt}>{opt}</button>)}</div></Field><FormButtons saving={saving} onCancel={onClose} submitLabel="Create page"/></form></Overlay>;
}
