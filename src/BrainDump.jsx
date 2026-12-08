import React, { useState, useRef } from 'react';
import { Plus, Pencil, Trash2, Pin, Archive, RotateCcw, ChevronDown, ChevronRight, X, Tag, ArrowRight, Download } from 'lucide-react';
import { uid, isoLocal } from './lib.js';
import { downloadBlob } from './Archive.jsx';

const ENTRY = 'brain_entry';
const CATEGORY = 'brain_category';
const SCOPE = 'brain-dump';
const statuses = ['Not started', 'In progress', 'Waiting', 'Completed'];
const colors = ['#e9dff8', '#ddf1e4', '#f8dfe7', '#dfebf9', '#fff0c8', '#f5e3d5'];
const cleanTag = text => text.trim().replace(/^@/, '').toUpperCase();
const validTag = text => /^[\p{L}\p{N}_-]+$/u.test(text);
const byName = (a,b) => a.payload.name.localeCompare(b.payload.name);
const parseLine = line => {
  const match = line.match(/(?:^|\s)@\s*([\p{L}\p{N}_-]+)\s*$/u);
  return { title: (match ? line.slice(0, match.index) : line).trim().replace(/^[-*]\s+/, ''), tag: match ? cleanTag(match[1]) : '' };
};
const stamp = () => new Date().toISOString();
const dayOf = row => { const d = new Date(row.payload.created || row.created_at || ''); return Number.isNaN(d.getTime()) ? 'Unknown date' : isoLocal(d); };
const fresh = () => ({ title: '', category_id: '', status: 'Not started', priority: '', due: '', notes: '', links: '', subtasks: [], pinned: false, archived: false, completed_at: '', created: stamp() });
const iconChoices = ['🏷️','💼','📚','🏠','💡','💻','💰','❤️','🛒','✈️','📌'];
const safeColor = c => /^#[0-9a-f]{6}$/i.test(c||'') ? c : colors[0];
function IconAction({icon: Icon, label, onClick, disabled, danger=false}) {
  return <button type="button" title={label} aria-label={label} disabled={disabled} className={'bd-icon'+(danger?' bd-danger':'')} onClick={onClick}><Icon size={16}/></button>;
}
function useBrain(store, notify) {
  const [busy,setBusy] = useState(false);
  const lock = useRef(false);
  const categories = store.items.filter(x=>x.kind===CATEGORY&&x.scope===SCOPE).sort(byName);
  const entries = store.items.filter(x=>x.kind===ENTRY&&x.scope===SCOPE);
  async function run(fn) {
    if(lock.current||!store.ready)return;
    lock.current=true;setBusy(true);
    try { return await fn(); } catch(e) { notify(e.message||'Could not save changes'); } finally { lock.current=false;setBusy(false); }
  }
  async function capture(text, onSaved) {
    const lines=text.split(/\r?\n/).map(parseLine).filter(x=>x.title);
    if(!lines.length)throw Error('Enter at least one thought.');
    const known=new Map(categories.map(c=>[cleanTag(c.payload.name),c]));
    let count=0;
    for(const line of lines) {
      let cat=known.get(line.tag);
      if(line.tag&&!cat){cat=await store.save(CATEGORY,SCOPE,{name:line.tag,color:colors[known.size%colors.length],icon:'🏷️',archived:false});known.set(line.tag,cat);}
      if(cat?.payload.archived){cat=await store.save(CATEGORY,SCOPE,{...cat.payload,archived:false},cat.id);known.set(line.tag,cat);}
      await store.save(ENTRY,SCOPE,{...fresh(),title:line.title,category_id:cat?.id||''});
      count++;onSaved?.();
    }
    notify(`${count} ${count===1?'thought':'thoughts'} added`);
  }
  return {busy,run,categories,entries,capture};
}
function Capture({brain,store,compact=false,onDone}) {
  const [draft,setDraft]=useState('');
  const pending=useRef('');
  const submit=e=>{e.preventDefault();const lines=draft.split(/\r?\n/).filter(line=>parseLine(line).title);pending.current=lines.join('\n');brain.run(async()=>{await brain.capture(pending.current,()=>{pending.current=pending.current.split('\n').slice(1).join('\n');setDraft(pending.current)});onDone?.()});};
  return <form className="bd-capture" onSubmit={submit}>
    <label htmlFor={compact?'bd-quick':'bd-capture'}>What's on your mind?</label>
    <textarea id={compact?'bd-quick':'bd-capture'} rows={compact?4:3} value={draft} disabled={brain.busy} onChange={e=>setDraft(e.target.value)} placeholder={'Update station data @LOKA\nRevise Chapter 5 @STUDY\nOne thought per line; add any @category.'}/>
    <div className="bd-tools"><div className="bd-tags">{brain.categories.filter(c=>!c.payload.archived).slice(0,8).map(c=><button type="button" key={c.id} style={{background:safeColor(c.payload.color)}} className="bd-tag" disabled={brain.busy} onClick={()=>setDraft(s=>s.replace(/\s+@\s*[\p{L}\p{N}_-]+\s*$/u,'')+' @'+c.payload.name)}>@{c.payload.name}</button>)}</div><button className="btn btn-primary" disabled={!store.ready||brain.busy||!draft.split(/\r?\n/).some(line=>parseLine(line).title)}><Plus size={16}/> Add {draft.split('\n').filter(s=>s.trim()).length>1?'thoughts':'thought'}</button></div>
    <small>New @tags are created automatically. No deadline or course is required.</small>
  </form>;
}
export function QuickBrainDump({store,notify,onDone}) { const brain=useBrain(store,notify);return <div className="bd-page"><Capture brain={brain} store={store} compact onDone={onDone}/></div>; }
export default function BrainDump({store,notify,db,upsert}) {
  const brain=useBrain(store,notify);
  const {entries,categories,busy,run}=brain;
  const [view,setView]=useState('List'),[query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[hideDone,setHideDone]=useState(false),[archived,setArchived]=useState(false);
  const [manage,setManage]=useState(false),[catDraft,setCatDraft]=useState(null),[edit,setEdit]=useState(null),[expanded,setExpanded]=useState({}),[conversion,setConversion]=useState(null);
  const disabled=busy||!store.ready;
  const catFor=id=>categories.find(c=>c.id===id);
  const active=entries.filter(e=>!e.payload.archived);
  const shown=entries.filter(e=>!!e.payload.archived===archived&&(filter==='all'||(filter==='none'?!catFor(e.payload.category_id):e.payload.category_id===filter))&&(!hideDone||e.payload.status!=='Completed')&&[e.payload.title,e.payload.notes,e.payload.links,catFor(e.payload.category_id)?.payload.name,...(e.payload.subtasks||[]).map(s=>s.title)].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>Number(!!b.payload.pinned)-Number(!!a.payload.pinned)||String(b.payload.created||b.created_at||'').localeCompare(String(a.payload.created||a.created_at||'')));
  const saveEntry=(row,patch)=>store.save(ENTRY,SCOPE,{...row.payload,...patch},row.id);
  const changeStatus=(row,status)=>run(()=>saveEntry(row,{status,completed_at:status==='Completed'?(row.payload.completed_at||stamp()):''}));
  const groups=view==='Board'?statuses.map(s=>[s,shown.filter(e=>e.payload.status===s)]):view==='Category'?[...categories.map(c=>['@'+c.payload.name,shown.filter(e=>e.payload.category_id===c.id)]),['Uncategorized',shown.filter(e=>!catFor(e.payload.category_id))]]:view==='Daily journal'?[...new Set(shown.map(e=>dayOf(e)))].sort().reverse().map(d=>[d,shown.filter(e=>dayOf(e)===d)]):[['',shown]];
  function exportData(csv) {
    if(!csv){downloadBlob(new Blob([JSON.stringify({categories,entries},null,2)],{type:'application/json'}),'brain-dump.json');return;}
    const quote=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';
    const rows=[['Thought','Category','Status','Priority','Due date','Created','Completed','Notes','Links','Subtasks','Pinned','Archived'],...entries.map(e=>{const p=e.payload;return [p.title,catFor(p.category_id)?.payload.name||'',p.status,p.priority,p.due,p.created,p.completed_at,p.notes,p.links,JSON.stringify(p.subtasks||[]),p.pinned,p.archived]})];
    downloadBlob(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'brain-dump.csv');
  }
  function saveCategory(e){e.preventDefault();run(async()=>{const name=cleanTag(catDraft.name);if(!validTag(name))throw Error('Use letters, numbers, underscores or hyphens in a category.');if(categories.some(c=>c.id!==catDraft.id&&cleanTag(c.payload.name)===name))throw Error('This category already exists.');const {id,...p}=catDraft;await store.save(CATEGORY,SCOPE,{...p,name,color:safeColor(p.color)},id);setCatDraft(null)});}
  function saveEdit(e){e.preventDefault();run(async()=>{const row=entries.find(r=>r.id===edit.id);if(!row)throw Error('Entry no longer exists');const {id,...p}=edit;if(!p.title.trim())throw Error('Enter a thought');await saveEntry(row,{...p,title:p.title.trim(),completed_at:p.status==='Completed'?(p.completed_at||stamp()):''});setEdit(null)});}
  const startConversion=(row,type)=>setConversion({entry:row.id,type,semester:db.semesters.find(s=>!s.archived)?.id||'',course:'',project:''});
  async function convert(e){e.preventDefault();run(async()=>{const row=entries.find(r=>r.id===conversion.entry);if(!row)throw Error('Entry no longer exists');const p=row.payload;const sem=db.semesters.find(s=>s.id===conversion.semester&&!s.archived);if(!sem)throw Error('Choose an active semester');
    if(conversion.type==='task') {
      const id=row.id;const existing=db.tasks.find(t=>t.id===id);if(existing&&existing.semester_id!==sem.id)throw Error('Already converted to a task in another semester');
      const course=db.courses.find(c=>c.id===conversion.course&&c.semester_id===sem.id);
      if(!existing)await upsert('tasks',{id,semester_id:sem.id,course_id:course?.id||null,week:null,due_date:p.due||null,task_type:'Others',status:p.status==='Completed'?'Done':p.status==='Waiting'?'On hold':p.status,priority:p.priority||'Medium',replied:'Not applicable',task_name:p.title,description:[p.notes,p.links,...(p.subtasks||[]).map(s=>`${s.done?'[x]':'[ ]'} ${s.title}`)].filter(Boolean).join('\n'),assignee:'Me'});
      await saveEntry(row,{task_id:id});
    } else {
      const project=store.items.find(x=>x.kind==='group_project'&&x.id===conversion.project&&x.scope===sem.id);if(!project)throw Error('Choose a group project');
      const existing=store.items.find(x=>x.kind==='project_check'&&x.payload.brain_entry_id===row.id&&x.payload.project_id===project.id);
      const target=existing||await store.save('project_check',sem.id,{project_id:project.id,text:p.title,checked:p.status==='Completed',remark:[p.notes,p.links,...(p.subtasks||[]).map(s=>s.title)].filter(Boolean).join('\n'),brain_entry_id:row.id});
      await saveEntry(row,{project_check_id:target.id});
    }
    setConversion(null);notify('Converted successfully. The original thought is retained.');});}
  const renderRow=row=>{const p=row.payload,cat=catFor(p.category_id),subs=p.subtasks||[];return <article className="bd-row" key={row.id}>
    <div className="bd-row-main"><input type="checkbox" aria-label={`Complete ${p.title}`} checked={p.status==='Completed'} disabled={disabled} onChange={e=>changeStatus(row,e.target.checked?'Completed':'Not started')}/><div className="bd-thought"><strong className={p.status==='Completed'?'bd-complete':''}>{p.title}</strong>{p.due&&<small>Due {p.due}</small>}{(p.task_id||p.project_check_id)&&<small>Converted to a task or checklist</small>}</div>{cat&&<span className="bd-tag" style={{background:safeColor(cat.payload.color)}}>{cat.payload.icon} @{cat.payload.name}</span>}<select aria-label={`Status of ${p.title}`} className={'bd-status bd-status-'+statuses.indexOf(p.status)} disabled={disabled} value={p.status} onChange={e=>changeStatus(row,e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select><div className="bd-actions"><IconAction icon={Pin} label={p.pinned?'Unpin':'Pin'} disabled={disabled} onClick={()=>run(()=>saveEntry(row,{pinned:!p.pinned}))}/><IconAction icon={Pencil} label="Edit thought" disabled={disabled} onClick={()=>{setConversion(null);setEdit({id:row.id,...p})}}/><IconAction icon={p.archived?RotateCcw:Archive} label={p.archived?'Restore':'Archive'} disabled={disabled} onClick={()=>run(()=>saveEntry(row,{archived:!p.archived}))}/><IconAction icon={Trash2} label="Delete thought" danger disabled={disabled} onClick={()=>confirm('Permanently delete this thought? Converted tasks will remain.')&&run(()=>store.remove(row.id))}/></div></div>
    {!!subs.length&&<div className="bd-sub"><button type="button" onClick={()=>setExpanded(s=>({...s,[row.id]:!s[row.id]}))}>{expanded[row.id]?<ChevronDown size={14}/>:<ChevronRight size={14}/>} {subs.filter(s=>s.done).length}/{subs.length} subtasks</button>{expanded[row.id]&&subs.map(s=><label key={s.id}><input type="checkbox" checked={!!s.done} disabled={disabled} onChange={e=>run(()=>saveEntry(row,{subtasks:subs.map(x=>x.id===s.id?{...x,done:e.target.checked}:x)}))}/>{s.title}</label>)}</div>}
  </article>};
  return <section className="bd-page">
    <header className="sh-hero"><span>MY PERSONAL WORKSPACE</span><h1>Brain Dump</h1><p>Capture now. Organise later.</p></header>
    <div className="bd-stats">{[['Total thoughts',active.length,'#e9dff8'],['Pending',active.filter(e=>e.payload.status!=='Completed').length,'#fff0c8'],['Completed',active.filter(e=>e.payload.status==='Completed').length,'#ddf1e4']].map(([label,n,color])=><div key={label} style={{background:color}}><small>{label}</small><strong>{n}</strong></div>)}</div>
    {!store.ready&&<p role="status">Waiting for workspace data. If this persists, check the V2 migration.</p>}
    <div className="bd-panel"><Capture brain={brain} store={store}/></div>
    <div className="bd-panel"><div className="bd-tools"><h2>My thoughts</h2><button className="btn btn-outline" onClick={()=>setManage(v=>!v)}><Tag size={15}/> Categories</button><button className="btn btn-outline" onClick={()=>exportData(false)}><Download size={15}/> JSON</button><button className="btn btn-outline" onClick={()=>exportData(true)}>CSV</button></div>
    {manage&&<div className="bd-manager"><div className="bd-tools"><h3>Manage categories</h3><button className="btn btn-outline" onClick={()=>setCatDraft({name:'',color:colors[categories.length%colors.length],icon:'🏷️',archived:false})}>+ New category</button></div>{categories.map(c=><div className="bd-category" key={c.id}><span className="bd-tag" style={{background:safeColor(c.payload.color)}}>{c.payload.icon} @{c.payload.name}</span><small>{entries.filter(e=>e.payload.category_id===c.id).length} thoughts {c.payload.archived?'· Archived':''}</small><div className="bd-actions"><IconAction icon={Pencil} label="Edit category" disabled={disabled} onClick={()=>setCatDraft({id:c.id,...c.payload})}/><IconAction icon={c.payload.archived?RotateCcw:Archive} label={c.payload.archived?'Restore category':'Archive category'} disabled={disabled} onClick={()=>run(()=>store.save(CATEGORY,SCOPE,{...c.payload,archived:!c.payload.archived},c.id))}/><IconAction icon={Trash2} label="Delete category" danger disabled={disabled} onClick={()=>confirm('Delete category? Its thoughts will become uncategorized.')&&run(async()=>{await store.remove(c.id);if(filter===c.id)setFilter('all')})}/></div></div>)}
    {catDraft&&<form className="bd-edit" onSubmit={saveCategory}><label>Category name<input required value={catDraft.name} onChange={e=>setCatDraft({...catDraft,name:e.target.value})}/></label><label>Colour<input type="color" value={safeColor(catDraft.color)} onChange={e=>setCatDraft({...catDraft,color:e.target.value})}/></label><label>Icon<select value={catDraft.icon} onChange={e=>setCatDraft({...catDraft,icon:e.target.value})}>{iconChoices.map(i=><option key={i}>{i}</option>)}</select></label><div className="bd-tools"><button className="btn btn-primary" disabled={disabled}>Save category</button><button type="button" onClick={()=>setCatDraft(null)}>Cancel</button></div></form>}</div>}
    <div className="bd-tools bd-filters"><input aria-label="Search thoughts" placeholder="Search thoughts…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter category" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All categories</option><option value="none">Uncategorized</option>{categories.map(c=><option key={c.id} value={c.id}>@{c.payload.name}{c.payload.archived?' (archived)':''}</option>)}</select><label><input type="checkbox" checked={hideDone} onChange={e=>setHideDone(e.target.checked)}/> Hide completed</label><label><input type="checkbox" checked={archived} onChange={e=>setArchived(e.target.checked)}/> Archived</label></div>
    <div className="bd-tabs">{['List','Board','Category','Daily journal'].map(v=><button key={v} className={view===v?'active':''} onClick={()=>setView(v)}>{v}</button>)}</div>
    {edit&&<form className="bd-edit" onSubmit={saveEdit}><div className="bd-tools"><h3>Edit thought</h3><IconAction icon={X} label="Close editor" onClick={()=>setEdit(null)}/></div><label>Thought<input required value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></label><label>Category<select value={catFor(edit.category_id)?edit.category_id:''} onChange={e=>setEdit({...edit,category_id:e.target.value})}><option value="">Uncategorized</option>{categories.map(c=><option key={c.id} value={c.id}>@{c.payload.name}</option>)}</select></label><label>Status<select value={edit.status} onChange={e=>setEdit({...edit,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><label>Priority<select value={edit.priority||''} onChange={e=>setEdit({...edit,priority:e.target.value})}>{['','Low','Medium','High','Urgent'].map(s=><option value={s} key={s}>{s||'None'}</option>)}</select></label><label>Due date<input type="date" value={edit.due||''} onChange={e=>setEdit({...edit,due:e.target.value})}/></label><label>Remarks<textarea rows={3} value={edit.notes||''} onChange={e=>setEdit({...edit,notes:e.target.value})}/></label><label>Related links (one per line)<textarea rows={2} value={edit.links||''} onChange={e=>setEdit({...edit,links:e.target.value})}/></label><h3>Subtasks</h3>{(edit.subtasks||[]).map(s=><div className="bd-tools" key={s.id}><input type="checkbox" aria-label="Subtask completed" checked={s.done} onChange={e=>setEdit({...edit,subtasks:edit.subtasks.map(x=>x.id===s.id?{...x,done:e.target.checked}:x)})}/><input required aria-label="Subtask title" value={s.title} onChange={e=>setEdit({...edit,subtasks:edit.subtasks.map(x=>x.id===s.id?{...x,title:e.target.value}:x)})}/><IconAction icon={Trash2} label="Delete subtask" onClick={()=>setEdit({...edit,subtasks:edit.subtasks.filter(x=>x.id!==s.id)})}/></div>)}<button type="button" className="btn btn-outline" onClick={()=>setEdit({...edit,subtasks:[...(edit.subtasks||[]),{id:uid(),title:'',done:false}]})}>+ Add subtask</button><div className="bd-tools"><button className="btn btn-primary" disabled={disabled}>Save changes</button><button type="button" onClick={()=>setEdit(null)}>Cancel</button><button type="button" className="btn btn-outline" disabled={disabled} onClick={()=>{startConversion(entries.find(r=>r.id===edit.id),'task');setEdit(null)}}><ArrowRight size={15}/> Convert to task</button><button type="button" className="btn btn-outline" disabled={disabled} onClick={()=>{startConversion(entries.find(r=>r.id===edit.id),'project');setEdit(null)}}>Convert to project checklist</button></div><small>Save any edits before converting.</small></form>}
    {conversion&&<form className="bd-edit" onSubmit={convert}><h3>Convert to {conversion.type==='task'?'semester task':'project checklist'}</h3><label>Semester<select required value={conversion.semester} onChange={e=>setConversion({...conversion,semester:e.target.value,course:'',project:''})}><option value="">Choose semester</option>{db.semesters.filter(s=>!s.archived).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>{conversion.type==='task'?<label>Course<select value={conversion.course} onChange={e=>setConversion({...conversion,course:e.target.value})}><option value="">Unassigned</option>{db.courses.filter(c=>c.semester_id===conversion.semester).map(c=><option key={c.id} value={c.id}>{c.code}</option>)}</select></label>:<label>Project<select required value={conversion.project} onChange={e=>setConversion({...conversion,project:e.target.value})}><option value="">Choose project</option>{store.items.filter(x=>x.kind==='group_project'&&x.scope===conversion.semester).map(x=><option key={x.id} value={x.id}>{x.payload.name}</option>)}</select></label>}<div className="bd-tools"><button className="btn btn-primary" disabled={disabled}>Convert</button><button type="button" onClick={()=>setConversion(null)}>Cancel</button></div></form>}
    <div className={view==='Board'?'bd-board':'bd-list'}>{groups.filter(([label,rows])=>view==='Board'||rows.length).map(([label,rows])=><section className="bd-group" key={label}>{label&&<h3>{label} <small>{rows.length}</small></h3>}{rows.map(renderRow)}{!rows.length&&<p className="bd-empty">No thoughts</p>}</section>)}</div>{!shown.length&&view!=='Board'&&<p className="bd-empty">No matching thoughts. Add one above.</p>}</div>
  </section>;
}
