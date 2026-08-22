'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, Check, ChevronRight, CirclePlus, FolderKanban, Home, Inbox, MoreHorizontal, Plus, Search, Target, Trash2, BookOpen, X, Pencil, Download, Upload, RotateCcw } from 'lucide-react'

type Task={id:string;title:string;done:boolean;date:string;projectId?:string;priority?:boolean}
type Project={id:string;name:string;description:string;demo?:boolean}
type Event={id:string;title:string;date:string;time:string}
type Goal={id:string;title:string;progress:number;projectId?:string}
type Habit={id:string;title:string;frequency:number;checks:Record<string,boolean>}
type Note={id:string;title:string;body:string;tag?:string;createdAt:string}
type Store={tasks:Task[];projects:Project[];events:Event[];goals:Goal[];habits:Habit[];notes:Note[];inbox:string[]}

const empty:Store={tasks:[],projects:[],events:[],goals:[],habits:[],notes:[],inbox:[]}
const uid=()=>Math.random().toString(36).slice(2,10)
const today=()=>new Date().toISOString().slice(0,10)
const pct=(n:number)=>Math.max(0,Math.min(100,Math.round(n)))

export default function Fluxo(){
 const [store,setStore]=useState<Store>(empty)
 const [tab,setTab]=useState('inicio')
 const [name,setName]=useState('')
 const [boot,setBoot]=useState(true)
 const [bootStep,setBootStep]=useState(1)
 const [bootName,setBootName]=useState('')
 const [bootHabits,setBootHabits]=useState<string[]>([])
 const [bootTask,setBootTask]=useState('')
 const [loading,setLoading]=useState(false)
 const [loadPct,setLoadPct]=useState(0)
 const [capture,setCapture]=useState('')
 const [showCapture,setShowCapture]=useState(false)
 const [commands,setCommands]=useState(false)
 const [editor,setEditor]=useState<{kind:string;id?:string}|null>(null)
 const [projectOpen,setProjectOpen]=useState<string|null>(null)

 useEffect(()=>{
  try{
   const saved=localStorage.getItem('fluxo-store')
   if(saved)setStore({...empty,...JSON.parse(saved)})
   const savedName=localStorage.getItem('fluxo-name')||''
   setName(savedName);setBootName(savedName)
   setBoot(localStorage.getItem('fluxo-initialized')!=='1')
  }catch{}
 },[])
 useEffect(()=>{if(!boot)localStorage.setItem('fluxo-store',JSON.stringify(store))},[store,boot])
 useEffect(()=>{
  const handler=(e:KeyboardEvent)=>{
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setCommands(v=>!v)}
   if(e.key==='Escape'){setCommands(false);setShowCapture(false);setEditor(null);setProjectOpen(null)}
  }
  window.addEventListener('keydown',handler)
  return()=>window.removeEventListener('keydown',handler)
 },[])

 const current=today()
 const todayTasks=store.tasks.filter(t=>!t.date||t.date===current)
 const overdue=store.tasks.filter(t=>!t.done&&t.date&&t.date<current)
 const priorities=todayTasks.filter(t=>t.priority&&!t.done).slice(0,3)
 const execution=store.tasks.length?pct(store.tasks.filter(t=>t.done).length/store.tasks.length*100):0
 const events=useMemo(()=>[...store.events].sort((a,b)=>`${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),[store.events])
 const projectProgress=(p:Project)=>{const tasks=store.tasks.filter(t=>t.projectId===p.id);return tasks.length?pct(tasks.filter(t=>t.done).length/tasks.length*100):0}

 function buzz(){try{navigator.vibrate?.(10)}catch{}}
 function resetOnboarding(){localStorage.removeItem('fluxo-initialized');setBoot(true);setBootStep(1);setBootName(name);setBootHabits([]);setBootTask('')}
 function init(){
  if(!bootName.trim()||bootHabits.length<2||!bootTask.trim())return
  setLoading(true);setLoadPct(0)
  let value=0
  const timer=setInterval(()=>{
   value+=20;setLoadPct(value)
   if(value>=100){
    clearInterval(timer)
    const d=current
    const habits=bootHabits.map(title=>({id:uid(),title,frequency:7,checks:{}}))
    const project={id:uid(),name:'REESTRUTURAÇÃO_2026',description:'Exemplo removível do FLUXO OS',demo:true}
    const demo={id:uid(),title:'Explorar o FLUXO OS',done:false,date:d,projectId:project.id}
    const first={id:uid(),title:bootTask.trim(),done:false,date:d,priority:true}
    setStore({tasks:[demo,first],projects:[project],events:[],goals:[],habits,notes:[{id:uid(),title:'COMO USAR O FLUXO OS',body:'Comece pelo Hoje. Capture sem pensar. Organize depois.',tag:'GUIA',createdAt:d}],inbox:[]})
    setName(bootName.trim());localStorage.setItem('fluxo-name',bootName.trim());localStorage.setItem('fluxo-initialized','1')
    setTimeout(()=>{setBoot(false);setLoading(false)},180)
   }
  },90)
 }
 function addCapture(){const value=capture.trim();if(!value)return;setStore(s=>({...s,inbox:[...s.inbox,value]}));setCapture('');setShowCapture(false);buzz()}
 function saveTask(data:any){
  const id=data.id?.startsWith('new:')?uid():(data.id||uid())
  const task:Task={id,title:data.title||'Sem título',date:data.date||current,done:Boolean(data.done),projectId:data.projectId||undefined,priority:Boolean(data.priority)}
  setStore(s=>({...s,tasks:data.id&&!data.id.startsWith('new:')?s.tasks.map(t=>t.id===data.id?task:t):[...s.tasks,task]}));setEditor(null)
 }
 function saveProject(data:any){const project:Project={id:data.id||uid(),name:data.name||'Novo projeto',description:data.description||'',demo:Boolean(data.demo)};setStore(s=>({...s,projects:data.id?s.projects.map(p=>p.id===data.id?project:p):[...s.projects,project]}));setEditor(null)}
 function saveEvent(data:any){const event:Event={id:data.id||uid(),title:data.title||'Compromisso',date:data.date||current,time:data.time||'09:00'};setStore(s=>({...s,events:data.id?s.events.map(e=>e.id===data.id?event:e):[...s.events,event]}));setEditor(null)}
 function saveGoal(data:any){const goal:Goal={id:data.id||uid(),title:data.title||'Nova meta',progress:pct(Number(data.progress)||0),projectId:data.projectId||undefined};setStore(s=>({...s,goals:data.id?s.goals.map(g=>g.id===data.id?goal:g):[...s.goals,goal]}));setEditor(null)}
 function saveHabit(data:any){const old=store.habits.find(h=>h.id===data.id);const habit:Habit={id:data.id||uid(),title:data.title||'Nova rotina',frequency:Number(data.frequency)||7,checks:old?.checks||{}};setStore(s=>({...s,habits:data.id?s.habits.map(h=>h.id===data.id?habit:h):[...s.habits,habit]}));setEditor(null)}
 function saveNote(data:any){const note:Note={id:data.id||uid(),title:data.title||'Nova nota',body:data.body||'',tag:data.tag||'NOTA',createdAt:data.createdAt||current};setStore(s=>({...s,notes:data.id?s.notes.map(n=>n.id===data.id?note:n):[...s.notes,note]}));setEditor(null)}
 function remove(kind:string,id:string){setStore(s=>{if(kind==='task')return {...s,tasks:s.tasks.filter(t=>t.id!==id)};if(kind==='project')return {...s,projects:s.projects.filter(p=>p.id!==id),tasks:s.tasks.filter(t=>t.projectId!==id),goals:s.goals.map(g=>g.projectId===id?{...g,projectId:undefined}:g)};if(kind==='event')return {...s,events:s.events.filter(e=>e.id!==id)};if(kind==='goal')return {...s,goals:s.goals.filter(g=>g.id!==id)};if(kind==='habit')return {...s,habits:s.habits.filter(h=>h.id!==id)};return {...s,notes:s.notes.filter(n=>n.id!==id)}});setEditor(null)}
 function toggleTask(id:string){setStore(s=>({...s,tasks:s.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)}));buzz()}
 function toggleHabit(id:string){const d=current;setStore(s=>({...s,habits:s.habits.map(h=>h.id===id?{...h,checks:{...h.checks,[d]:!h.checks[d]}}:h)}));buzz()}
 function convertInbox(text:string,kind:'task'|'note'){setStore(s=>{const inbox=s.inbox.filter(x=>x!==text);return kind==='task'?{...s,inbox,tasks:[...s.tasks,{id:uid(),title:text,done:false,date:current}]}:{...s,inbox,notes:[...s.notes,{id:uid(),title:text,body:'',tag:'INBOX',createdAt:current}]}})}
 function exportData(){const blob=new Blob([JSON.stringify(store,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`fluxo-backup-${current}.json`;a.click();URL.revokeObjectURL(a.href)}
 function importData(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{setStore({...empty,...JSON.parse(String(reader.result))})}catch{alert('Arquivo de backup inválido.')}};reader.readAsText(file)}

 if(boot)return <Boot step={bootStep} name={bootName} setName={setBootName} habits={bootHabits} setHabits={setBootHabits} task={bootTask} setTask={setBootTask} loading={loading} pct={loadPct} next={()=>setBootStep(x=>Math.min(3,x+1))} init={init}/>
 const project=projectOpen?store.projects.find(p=>p.id===projectOpen):null
 const editorSave:any={task:saveTask,project:saveProject,event:saveEvent,goal:saveGoal,habit:saveHabit,note:saveNote}

 return <main>
  <header className="topbar"><button className="brand" onClick={()=>setTab('inicio')}>fluxo</button><button className="top-search" onClick={()=>setCommands(true)}><Search size={15}/><span>Buscar</span><kbd>⌘K</kbd></button></header>
  <section className="content">
   {tab==='inicio'&&<HomeView name={name} tasks={todayTasks} priorities={priorities} overdue={overdue} projects={store.projects} progress={projectProgress} events={events.slice(0,4)} habits={store.habits} toggleTask={toggleTask} toggleHabit={toggleHabit} capture={()=>setShowCapture(true)} editTask={id=>setEditor({kind:'task',id})} openProject={setProjectOpen} newTask={()=>setEditor({kind:'task'})}/>} 
   {tab==='agenda'&&<ListPage title="Agenda" eyebrow="03 / TEMPO" add={()=>setEditor({kind:'event'})}>{events.map(e=><EventRow key={e.id} event={e} edit={()=>setEditor({kind:'event',id:e.id})}/>)}</ListPage>}
   {tab==='projetos'&&<ListPage title="Projetos" eyebrow="02 / EM_MOVIMENTO" add={()=>setEditor({kind:'project'})}>{store.projects.map(p=><ProjectLine key={p.id} p={p} progress={projectProgress(p)} open={()=>setProjectOpen(p.id)}/>)}</ListPage>}
   {tab==='progresso'&&<ProgressPage store={store} execution={execution} editGoal={id=>setEditor({kind:'goal',id})} newGoal={()=>setEditor({kind:'goal'})}/>} 
   {tab==='rotinas'&&<RoutinePage habits={store.habits} toggle={toggleHabit} edit={id=>setEditor({kind:'habit',id})} add={()=>setEditor({kind:'habit'})}/>} 
   {tab==='acervo'&&<ArchivePage store={store} edit={id=>setEditor({kind:'note',id})} add={()=>setEditor({kind:'note'})} convert={convertInbox}/>} 
   {tab==='mais'&&<SystemPage reset={resetOnboarding} exportData={exportData} importData={importData} go={setTab}/>} 
  </section>
  <button className="floating" onClick={()=>setShowCapture(true)}><CirclePlus size={23}/></button>
  <nav className="bottom-nav"><Nav active={tab==='inicio'} icon={<Home/>} label="Hoje" go={()=>setTab('inicio')}/><Nav active={tab==='agenda'} icon={<CalendarDays/>} label="Agenda" go={()=>setTab('agenda')}/><Nav active={tab==='projetos'} icon={<FolderKanban/>} label="Projetos" go={()=>setTab('projetos')}/><Nav active={tab==='progresso'} icon={<Target/>} label="Progresso" go={()=>setTab('progresso')}/><Nav active={['mais','rotinas','acervo'].includes(tab)} icon={<MoreHorizontal/>} label="Mais" go={()=>setTab('mais')}/></nav>
  {showCapture&&<Capture value={capture} setValue={setCapture} close={()=>setShowCapture(false)} save={addCapture}/>} 
  {commands&&<Commands close={()=>setCommands(false)} actions={{task:()=>setEditor({kind:'task'}),project:()=>setEditor({kind:'project'}),event:()=>setEditor({kind:'event'}),note:()=>setEditor({kind:'note'}),today:()=>setTab('inicio')}}/>}
  {editor&&<Editor kind={editor.kind} id={editor.id} store={store} close={()=>setEditor(null)} save={editorSave[editor.kind]} remove={remove}/>} 
  {project&&<ProjectDetail p={project} tasks={store.tasks.filter(t=>t.projectId===project.id)} progress={projectProgress(project)} close={()=>setProjectOpen(null)} edit={()=>setEditor({kind:'project',id:project.id})} newTask={()=>setEditor({kind:'task',id:`new:${project.id}`})} toggle={toggleTask} editTask={id=>setEditor({kind:'task',id})}/>} 
 </main>
}

function HomeView({name,tasks,priorities,overdue,projects,progress,events,habits,toggleTask,toggleHabit,capture,editTask,openProject,newTask}:any){return <><div className="hero"><p className="eyebrow">// HOJE · {new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit'}).format(new Date())}</p><h1>{name?`olá, ${name}.`:'você só precisa'}<br/><span>de uma flecha.</span></h1></div><div className="capture-bar" onClick={capture}><Inbox size={17}/><span>capturar alguma coisa...</span><ArrowRight size={16}/></div><div className="section-head"><div><p className="eyebrow">01 / FOCO_DIÁRIO</p><h2>Hoje</h2></div><button className="add-small" onClick={newTask}><Plus size={16}/> Tarefa</button></div><div className="today-layout"><div className="panel"><div className="panel-title"><span>// TAREFAS_ATIVAS</span><span>{tasks.filter((t:any)=>!t.done).length} abertas</span></div>{tasks.length?tasks.map((t:any)=><TaskRow key={t.id} task={t} toggle={()=>toggleTask(t.id)} edit={()=>editTask(t.id)}/>):<Empty text="Nada para hoje. O caminho está livre."/>}</div><aside className="side-stack"><div className="panel"><div className="panel-title"><span>// PRIORIDADES</span><span>máx. 3</span></div>{priorities.length?priorities.map((t:any)=><MiniTask key={t.id} task={t} toggle={()=>toggleTask(t.id)}/>):<Empty text="Marque até 3 tarefas como prioridade."/>}</div><div className="panel"><div className="panel-title"><span>// ROTINAS_DE_HOJE</span></div>{habits.length?habits.slice(0,4).map((h:any)=><MiniHabit key={h.id} h={h} toggle={()=>toggleHabit(h.id)}/>):<Empty text="Nenhuma rotina ativa."/>}</div></aside></div>{overdue.length>0&&<div className="alert"><div><strong>{overdue.length} item(ns) atrasado(s).</strong><p>Abra a tarefa para reorganizar.</p></div><ChevronRight size={18}/></div>}<div className="section-head"><div><p className="eyebrow">02 / EM_MOVIMENTO</p><h2>Projetos</h2></div><span className="eyebrow">TOQUE PARA ABRIR</span></div><div className="project-list">{projects.length?projects.slice(0,5).map((p:any)=><ProjectLine key={p.id} p={p} progress={progress(p)} open={()=>openProject(p.id)}/>):<Empty text="Crie um projeto e deixe o trabalho mover o progresso."/>}</div>{events.length>0&&<><div className="section-head"><div><p className="eyebrow">03 / PRÓXIMO</p><h2>Agenda</h2></div></div>{events.map((e:any)=><EventRow key={e.id} event={e}/>)}</>}</>}
function ProjectLine({p,progress,open}:any){return <button className="project-line" onClick={open}><div><strong>{p.name}</strong><span>{p.demo?'[EXEMPLO] ':''}{p.description||'PROJETO // EM_ANDAMENTO'}</span></div><div className="project-meter"><b>[{'■'.repeat(Math.floor(progress/10))}{'□'.repeat(10-Math.floor(progress/10))}] {progress}%</b><div className="big-progress"><i style={{width:`${progress}%`}}/></div></div><ChevronRight size={16}/></button>}
function ProjectDetail({p,tasks,progress,close,edit,newTask,toggle,editTask}:any){return <div className="capture-overlay"><div className="modal project-modal"><button className="close" onClick={close}><X/></button><p className="eyebrow">PROJETO // {p.name}</p><h2>{p.name}</h2><p>{p.description}</p><div className="project-detail-progress"><b>[{'■'.repeat(Math.floor(progress/10))}{'□'.repeat(10-Math.floor(progress/10))}] {progress}%</b><div className="big-progress"><i style={{width:`${progress}%`}}/></div></div><div className="section-head"><div><p className="eyebrow">// TAREFAS_DO_PROJETO</p></div><button className="add-small" onClick={newTask}><Plus size={14}/> Tarefa</button></div>{tasks.length?tasks.map((t:any)=><TaskRow key={t.id} task={t} toggle={()=>toggle(t.id)} edit={()=>editTask(t.id)}/>):<Empty text="Este projeto ainda não tem tarefas."/>}<div className="modal-actions"><button className="secondary" onClick={edit}><Pencil size={14}/> Editar projeto</button></div></div></div>}
function RoutinePage({habits,toggle,edit,add}:any){return <ListPage title="Rotinas" eyebrow="02 / CONSISTÊNCIA" add={add}>{habits.length?habits.map((h:any)=><div className="task-row" key={h.id}><button className={`check ${h.checks?.[today()]?'checked':''}`} onClick={()=>toggle(h.id)}>{h.checks?.[today()]&&<Check size={13}/>}</button><button className="task-main" onClick={()=>edit(h.id)}><strong>{h.title}</strong><span>{h.frequency}X / SEMANA · {h.checks?.[today()]?'CONCLUÍDA_HOJE':'PENDENTE_HOJE'}</span></button><ChevronRight size={15}/></div>):<Empty text="Nenhuma rotina configurada."/>}</ListPage>}
function ArchivePage({store,edit,add,convert}:any){return <ListPage title="Acervo" eyebrow="04 / MEMÓRIA" add={add}>{store.inbox.length>0&&<div className="panel"><div className="panel-title"><span>// INBOX</span><span>TRIAGEM</span></div>{store.inbox.map((x:string)=><div className="inbox-row" key={x}><span>{x}</span><button onClick={()=>convert(x,'task')}>Tarefa</button><button onClick={()=>convert(x,'note')}>Nota</button></div>)}</div>}{store.notes.map((n:any)=><div className="event-row" key={n.id} onClick={()=>edit(n.id)}><div className="event-time">{n.tag||'NOTA'}</div><div><strong>{n.title}</strong><p>{n.body||'Entrada sem conteúdo'}</p></div><ChevronRight size={15}/></div>)}{!store.notes.length&&!store.inbox.length&&<Empty text="Seu acervo começa com uma captura."/>}</ListPage>}
function ProgressPage({store,execution,editGoal,newGoal}:any){return <ListPage title="Progresso" eyebrow="04 / DIREÇÃO" add={newGoal}><div className="stats"><Stat label="Execução" value={`${execution}%`}/><Stat label="Projetos" value={String(store.projects.length)}/><Stat label="Inbox" value={String(store.inbox.length)}/></div><div className="panel"><div className="panel-title"><span>// METAS</span><span>PROGRESSO</span></div>{store.goals.length?store.goals.map((g:any)=><button className="goal" key={g.id} onClick={()=>editGoal(g.id)}><div><span>{g.title}</span><b>{g.progress}%</b></div><div className="big-progress"><i style={{width:`${g.progress}%`}}/></div></button>):<Empty text="Metas sem burocracia. Comece por uma."/>}</div></ListPage>}
function SystemPage({reset,exportData,importData,go}:any){return <Page title="Sistema" eyebrow="05 / CONFIGURAÇÃO"><div className="menu-card"><MenuItem icon={<RotateCcw/>} title="Reiniciar inicialização" onClick={reset}/><MenuItem icon={<Download/>} title="Exportar meus dados" onClick={exportData}/><label className="menu-item"><Upload/><span>Importar backup</span><input hidden type="file" accept="application/json" onChange={importData}/></label><MenuItem icon={<Target/>} title="Metas" onClick={()=>go('progresso')}/><MenuItem icon={<BookOpen/>} title="Acervo" onClick={()=>go('acervo')}/></div></Page>}
function ListPage({title,eyebrow,add,children}:any){return <Page title={title} eyebrow={eyebrow}><button className="primary" onClick={add}><Plus size={16}/> Novo</button>{children}</Page>}
function Page({title,eyebrow,children}:any){return <><div className="page-title"><p className="eyebrow">// {eyebrow}</p><h1>{title}</h1></div>{children}</>}
function TaskRow({task,toggle,edit}:any){return <div className={`task-row ${task.done?'task-done':''}`}><button className={`check ${task.done?'checked':''}`} onClick={toggle}>{task.done&&<Check size={13}/>}</button><button className="task-main" onClick={edit}><strong>{task.title}</strong><span>{task.priority?'[PRIORIDADE_01] ':''}{task.date||'SEM_DATA'}</span></button><ChevronRight size={15}/></div>}
function MiniTask({task,toggle}:any){return <button className="mini-task" onClick={toggle}><span className={`check ${task.done?'checked':''}`}>{task.done&&<Check size={12}/>}</span><span>{task.title}</span></button>}
function MiniHabit({h,toggle}:any){const done=Boolean(h.checks?.[today()]);return <button className="mini-task" onClick={toggle}><span className={`check ${done?'checked':''}`}>{done&&<Check size={12}/>}</span><span>{h.title}</span></button>}
function EventRow({event,edit}:any){return <div className="event-row" onClick={edit}><div className="event-time">{event.time}</div><div><strong>{event.title}</strong><p>{event.date}</p></div><ChevronRight size={15}/></div>}
function Nav({active,icon,label,go}:any){return <button className={active?'nav-item active':'nav-item'} onClick={go}>{icon}<span>{label}</span></button>}
function Empty({text}:any){return <div className="empty"><span>{text}</span></div>}
function Stat({label,value}:any){return <div className="stat"><span>{label}</span><b>{value}</b></div>}
function MenuItem({icon,title,onClick}:any){return <button className="menu-item" onClick={onClick}>{icon}<span>{title}</span><ChevronRight size={15}/></button>}
function Capture({value,setValue,close,save}:any){return <div className="capture-overlay"><div className="modal"><button className="close" onClick={close}><X/></button><p className="eyebrow">// ENTRADA_RÁPIDA</p><h2>Capturar</h2><input autoFocus value={value} onChange={e=>setValue(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')save()}} placeholder="O que você quer guardar?"/><div className="modal-actions"><button className="primary" onClick={save}>Salvar</button></div></div></div>}
function Commands({close,actions}:any){return <div className="capture-overlay" onClick={close}><div className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={close}><X/></button><p className="eyebrow">// COMANDO_RÁPIDO</p><h2>O que fazer?</h2><div className="menu-card"><MenuItem title="Nova tarefa" icon={<Check/>} onClick={()=>{actions.task();close()}}/><MenuItem title="Novo projeto" icon={<FolderKanban/>} onClick={()=>{actions.project();close()}}/><MenuItem title="Novo compromisso" icon={<CalendarDays/>} onClick={()=>{actions.event();close()}}/><MenuItem title="Nova nota" icon={<BookOpen/>} onClick={()=>{actions.note();close()}}/><MenuItem title="Ir para Hoje" icon={<Home/>} onClick={()=>{actions.today();close()}}/></div></div></div>}
function Editor({kind,id,store,close,save,remove}:any){
 const existing=kind==='task'?store.tasks.find((x:Task)=>x.id===id):kind==='project'?store.projects.find((x:Project)=>x.id===id):kind==='event'?store.events.find((x:Event)=>x.id===id):kind==='goal'?store.goals.find((x:Goal)=>x.id===id):kind==='habit'?store.habits.find((x:Habit)=>x.id===id):store.notes.find((x:Note)=>x.id===id)
 const [data,setData]=useState<any>({...existing,id})
 const isNew=Boolean(id?.startsWith('new:'))
 useEffect(()=>{setData({...existing,id})},[id,kind])
 const field=(key:string,label:string,placeholder?:string)=><label className="field"><span>{label}</span><input value={data[key]||''} placeholder={placeholder} onChange={e=>setData((x:any)=>({...x,[key]:e.target.value}))}/></label>
 return <div className="capture-overlay"><div className="modal"><button className="close" onClick={close}><X/></button><p className="eyebrow">// {kind.toUpperCase()}</p><h2>{existing?.name||existing?.title||'Novo registro'}</h2>{(kind==='task')&&<>{field('title','Título')} {field('date','Data')} {field('projectId','Projeto')} <label className="field"><span>Prioridade</span><input type="checkbox" checked={Boolean(data.priority)} onChange={e=>setData((x:any)=>({...x,priority:e.target.checked}))}/></label></>}{kind==='project'&&<>{field('name','Nome')} {field('description','Descrição')}</>}{kind==='event'&&<>{field('title','Título')} {field('date','Data')} {field('time','Horário')}</>}{kind==='goal'&&<>{field('title','Meta')} {field('progress','Progresso (%)')} {field('projectId','Projeto')}</>}{kind==='habit'&&<>{field('title','Rotina')} {field('frequency','Frequência semanal')}</>}{kind==='note'&&<>{field('title','Título')} {field('body','Conteúdo')} {field('tag','Etiqueta')}</>}<div className="modal-actions"><button className="primary" onClick={()=>save(data)}>Salvar</button>{!isNew&&id&&<button className="danger" onClick={()=>remove(kind,id)}><Trash2 size={14}/> Excluir</button>}</div></div></div>}
function Boot({step,name,setName,habits,setHabits,task,setTask,loading,pct,next,init}:any){const options=['TREINO_DIÁRIO','LEITURA_20MIN','INGESTÃO_DE_ÁGUA_2L','ESTUDO_E_FOCO','MEDITAÇÃO_PAUSA','OUTRO'];if(loading)return <div className="boot"><div className="boot-inner"><p className="eyebrow">FLUXO_OS // INICIALIZANDO_V1.0</p><h1>[{'■'.repeat(Math.floor(pct/10))}{'□'.repeat(10-Math.floor(pct/10))}]</h1><p>{pct}% // AMBIENTE PRONTO</p></div></div>;return <div className="boot"><div className="boot-inner"><p className="eyebrow">FLUXO_OS // INICIALIZAÇÃO_V1.0</p>{step===1&&<><h1>DIGITE SEU NOME</h1><input autoFocus value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&name.trim()&&next()} placeholder="Seu nome"/><button className="primary" disabled={!name.trim()} onClick={next}>Continuar <ArrowRight size={16}/></button></>}{step===2&&<><h1>SELECIONE SUAS ROTINAS</h1><p className="muted">MÍNIMO 2</p><div className="habit-chips">{options.map((x:string)=><button key={x} className={habits.includes(x)?'chip active':'chip'} onClick={()=>setHabits((h:string[])=>h.includes(x)?h.filter(v=>v!==x):[...h,x])}>+ {x}</button>)}</div><button className="primary" disabled={habits.length<2} onClick={next}>Continuar <ArrowRight size={16}/></button></>}{step===3&&<><h1>SUA ENTREGA INEGOCIÁVEL</h1><input autoFocus value={task} onChange={e=>setTask(e.target.value)} onKeyDown={e=>e.key==='Enter'&&task.trim()&&init()} placeholder="Sua prioridade de hoje"/><button className="primary" disabled={!task.trim()} onClick={init}>INICIALIZAR // FLUXO_OS</button></>}</div></div>}
