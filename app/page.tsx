'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, Check, ChevronRight, CirclePlus, Dumbbell, FolderKanban, Home, MoreHorizontal, Pencil, Plus, Target, Trash2, BookOpen } from 'lucide-react'

type Task = { id: string; title: string; done: boolean; date: string; projectId?: string }
type Project = { id: string; name: string; description: string }
type Event = { id: string; title: string; date: string; time: string }
type Goal = { id: string; title: string; progress: number }
type Store = { tasks: Task[]; projects: Project[]; events: Event[]; goals: Goal[] }
const initial: Store = { tasks: [], projects: [], events: [], goals: [] }
function uid() { return Math.random().toString(36).slice(2, 10) }

export default function Fluxo() {
  const [store, setStore] = useState<Store>(initial)
  const [tab, setTab] = useState('inicio')
  const [showAdd, setShowAdd] = useState(false)
  const [modal, setModal] = useState<'task'|'project'|'event'|'goal'|null>(null)
  const [theme, setTheme] = useState<'system'|'light'|'dark'>('system')

  useEffect(() => {
    try { const saved = localStorage.getItem('fluxo-store'); if (saved) setStore(JSON.parse(saved)); const savedTheme = localStorage.getItem('fluxo-theme') as typeof theme | null; if (savedTheme) setTheme(savedTheme) } catch {}
  }, [])
  useEffect(() => { localStorage.setItem('fluxo-store', JSON.stringify(store)) }, [store])
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('fluxo-theme', theme) }, [theme])

  const today = new Date().toISOString().slice(0, 10)
  const pending = store.tasks.filter(t => !t.done)
  const overdue = pending.filter(t => t.date && t.date < today)
  const todayTasks = store.tasks.filter(t => !t.date || t.date === today)
  const projectProgress = (p: Project) => { const tasks = store.tasks.filter(t => t.projectId === p.id); return tasks.length ? Math.round(tasks.filter(t => t.done).length / tasks.length * 100) : 0 }
  const overallProgress = store.tasks.length ? Math.round(store.tasks.filter(t => t.done).length / store.tasks.length * 100) : 0

  function add(type: NonNullable<typeof modal>, data: any) {
    if (type === 'task') setStore(s => ({...s, tasks:[...s.tasks,{id:uid(), title:data.title, done:false, date:data.date, projectId:data.projectId || undefined}]}))
    if (type === 'project') setStore(s => ({...s, projects:[...s.projects,{id:uid(), name:data.name, description:data.description}]}))
    if (type === 'event') setStore(s => ({...s, events:[...s.events,{id:uid(), ...data}]}))
    if (type === 'goal') setStore(s => ({...s, goals:[...s.goals,{id:uid(), title:data.title, progress:0}]}))
    setModal(null); setShowAdd(false)
  }
  function toggleTask(id:string) { setStore(s=>({...s,tasks:s.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)})) }
  function deleteTask(id:string) { setStore(s=>({...s,tasks:s.tasks.filter(t=>t.id!==id)})) }
  function deleteProject(id:string) { setStore(s=>({...s,projects:s.projects.filter(p=>p.id!==id),tasks:s.tasks.map(t=>t.projectId===id?{...t,projectId:undefined}:t)})) }
  function updateProject(id:string, name:string, description:string) { setStore(s=>({...s,projects:s.projects.map(p=>p.id===id?{...p,name,description}:p)})) }
  function updateGoal(id:string, progress:number) { setStore(s=>({...s,goals:s.goals.map(g=>g.id===id?{...g,progress:Math.max(0,Math.min(100,progress))}:g)})) }

  return <main>
    <header className="topbar"><div className="brand">fluxo</div><button className="theme" onClick={()=>setTheme(theme==='system'?'dark':theme==='dark'?'light':'system')}>{theme==='system'?'Sistema':theme==='dark'?'Escuro':'Claro'}</button></header>
    <section className="content">
      {tab==='inicio' && <>
        <div className="hero"><p className="eyebrow">{new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(new Date())}</p><h1>você só precisa<br/><span>de uma flecha.</span></h1></div>
        <div className="section-head"><div><p className="eyebrow">Agora</p><h2>Hoje</h2></div><button className="add-small" onClick={()=>setShowAdd(true)}><Plus size={17}/> Adicionar</button></div>
        <div className="today-grid">
          <div className="panel main-panel"><div className="panel-title"><span>Tarefas</span><span>{todayTasks.filter(t=>!t.done).length}</span></div>{todayTasks.length===0?<Empty text="Nada para hoje. Crie sua primeira tarefa."/>:todayTasks.slice(0,8).map(t=><TaskRow key={t.id} task={t} onToggle={()=>toggleTask(t.id)} onDelete={()=>deleteTask(t.id)}/>)}</div>
          <div className="panel"><div className="panel-title"><span>Evolução</span><span>{overallProgress}%</span></div><div className="big-progress"><div style={{width:`${overallProgress}%`}}/></div><p className="muted">das tarefas concluídas</p></div>
        </div>
        {overdue.length>0 && <div className="alert"><div><strong>{overdue.length} tarefa{overdue.length>1?'s':''} atrasada{overdue.length>1?'s':''}</strong><p>Coisas que ficaram para trás.</p></div><ChevronRight size={18}/></div>}
        <div className="section-head"><div><p className="eyebrow">Construindo</p><h2>Projetos</h2></div><button className="link-btn" onClick={()=>setTab('projetos')}>Ver todos <ChevronRight size={16}/></button></div>
        <div className="cards">{store.projects.length===0?<Empty text="Seus projetos aparecerão aqui."/>:store.projects.slice(0,3).map(p=><ProjectCard key={p.id} project={p} progress={projectProgress(p)} onDelete={()=>deleteProject(p.id)} onEdit={(name,description)=>updateProject(p.id,name,description)}/>)}</div>
      </>}
      {tab==='agenda' && <Page title="Agenda" eyebrow="Quando"><div className="calendar-placeholder"><CalendarDays size={25}/><h3>Seu tempo, organizado.</h3><p>Adicione compromissos e eles ficam salvos no FLUXO.</p><button className="primary" onClick={()=>setModal('event')}><Plus size={17}/> Novo compromisso</button></div>{[...store.events].sort((a,b)=>`${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).map(e=><div className="event-row" key={e.id}><div className="event-time">{e.time}</div><div><strong>{e.title}</strong><p>{e.date}</p></div></div>)}</Page>}
      {tab==='projetos' && <Page title="Projetos" eyebrow="Construindo"><button className="primary" onClick={()=>setModal('project')}><Plus size={17}/> Novo projeto</button><div className="cards project-list">{store.projects.length===0?<Empty text="Nenhum projeto ainda."/>:store.projects.map(p=><ProjectCard key={p.id} project={p} progress={projectProgress(p)} onDelete={()=>deleteProject(p.id)} onEdit={(name,description)=>updateProject(p.id,name,description)}/>)}</div></Page>}
      {tab==='progresso' && <Page title="Progresso" eyebrow="Evolução"><div className="stats"><Stat label="Tarefas concluídas" value={`${overallProgress}%`}/><Stat label="Projetos ativos" value={String(store.projects.length)}/><Stat label="Tarefas pendentes" value={String(pending.length)}/></div><div className="panel"><div className="panel-title"><span>Metas</span><span>{store.goals.length}</span></div>{store.goals.length===0?<Empty text="Crie uma meta para acompanhar sua evolução."/>:store.goals.map(g=><GoalRow key={g.id} goal={g} onUpdate={v=>updateGoal(g.id,v)}/>)}</div></Page>}
      {tab==='mais' && <Page title="Mais" eyebrow="Seu FLUXO"><div className="menu-card"><MenuItem icon={<Target/>} title="Metas" onClick={()=>setTab('progresso')}/><MenuItem icon={<Dumbbell/>} title="Academia" onClick={()=>setTab('academia')}/><MenuItem icon={<BookOpen/>} title="Estudos" onClick={()=>setTab('estudos')}/><MenuItem icon={<MoreHorizontal/>} title="Preferências"/></div></Page>}
      {tab==='academia' && <Page title="Academia" eyebrow="Seu treino"><div className="panel feature-page"><Dumbbell size={24}/><h2>Seu treino começa aqui.</h2><p>Organize treinos, frequência e evolução sem complicar.</p><button className="primary" onClick={()=>setTab('mais')}>Voltar</button></div></Page>}
      {tab==='estudos' && <Page title="Estudos" eyebrow="Seu aprendizado"><div className="panel feature-page"><BookOpen size={24}/><h2>Seu aprendizado, em fluxo.</h2><p>Organize cursos, matérias e sessões de estudo.</p><button className="primary" onClick={()=>setTab('mais')}>Voltar</button></div></Page>}
    </section>
    <button className="floating" onClick={()=>setShowAdd(!showAdd)}><CirclePlus size={25}/></button>
    {showAdd && <div className="quick-add"><p>Adicionar</p><button onClick={()=>setModal('task')}><Check/> Tarefa</button><button onClick={()=>setModal('event')}><CalendarDays/> Compromisso</button><button onClick={()=>setModal('project')}><FolderKanban/> Projeto</button><button onClick={()=>setModal('goal')}><Target/> Meta</button></div>}
    <nav className="bottom-nav"><Nav active={tab==='inicio'} icon={<Home/>} label="Início" onClick={()=>setTab('inicio')}/><Nav active={tab==='agenda'} icon={<CalendarDays/>} label="Agenda" onClick={()=>setTab('agenda')}/><Nav active={tab==='projetos'} icon={<FolderKanban/>} label="Projetos" onClick={()=>setTab('projetos')}/><Nav active={tab==='progresso'} icon={<Target/>} label="Progresso" onClick={()=>setTab('progresso')}/><Nav active={tab==='mais'||tab==='academia'||tab==='estudos'} icon={<MoreHorizontal/>} label="Mais" onClick={()=>setTab('mais')}/></nav>
    {modal && <Modal type={modal} projects={store.projects} onClose={()=>setModal(null)} onSubmit={(d)=>add(modal,d)}/>} 
  </main>
}
function Page({title,eyebrow,children}:{title:string;eyebrow:string;children:React.ReactNode}){return <><div className="page-title"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>{children}</>}
function Empty({text}:{text:string}){return <div className="empty">{text}</div>}
function TaskRow({task,onToggle,onDelete}:{task:Task;onToggle:()=>void;onDelete:()=>void}){return <button className={`task-row task-click ${task.done?'task-done':''}`} onClick={onToggle}><span className={`check ${task.done?'checked':''}`}>{task.done&&<Check size={13}/>}</span><span className="task-copy"><strong>{task.title}</strong>{task.date&&<span>{task.date}</span>}</span><span className="task-delete" onClick={e=>{e.stopPropagation();onDelete()}}><Trash2 size={15}/></span></button>}
function ProjectCard({project,progress,onDelete,onEdit}:{project:Project;progress:number;onDelete:()=>void;onEdit:(name:string,description:string)=>void}){const [editing,setEditing]=useState(false);const [name,setName]=useState(project.name);const [description,setDescription]=useState(project.description);return <div className="project-card"><div className="card-top"><FolderKanban size={19}/><div><button className="icon-btn" onClick={()=>setEditing(!editing)}><Pencil size={15}/></button><button className="icon-btn" onClick={onDelete}><Trash2 size={15}/></button></div></div>{editing?<><label>Nome<input value={name} onChange={e=>setName(e.target.value)}/></label><label>Descrição<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><button className="primary" onClick={()=>{onEdit(name,description);setEditing(false)}}>Salvar</button></>:<><h3>{project.name}</h3><p>{project.description||'Sem descrição.'}</p><div className="project-progress"><div><span>Progresso por tarefas</span><strong>{progress}%</strong></div><div className="big-progress"><div style={{width:`${progress}%`}}/></div></div></>}</div>}
function GoalRow({goal,onUpdate}:{goal:Goal;onUpdate:(v:number)=>void}){return <div className="goal"><div><strong>{goal.title}</strong><span>{goal.progress}%</span></div><div className="goal-actions"><button onClick={()=>onUpdate(goal.progress-10)}>−10%</button><div className="big-progress"><div style={{width:`${goal.progress}%`}}/></div><button onClick={()=>onUpdate(goal.progress+10)}>+10%</button></div></div>}
function Stat({label,value}:{label:string;value:string}){return <div className="stat"><span>{label}</span><strong>{value}</strong></div>}
function Nav({active,icon,label,onClick}:{active:boolean;icon:React.ReactNode;label:string;onClick:()=>void}){return <button className={`nav-item ${active?'active':''}`} onClick={onClick}>{icon}<span>{label}</span></button>}
function MenuItem({icon,title,onClick}:{icon:React.ReactNode;title:string;onClick?:()=>void}){return <button className="menu-item" onClick={onClick}>{icon}<span>{title}</span><ChevronRight/></button>}
function Modal({type,projects,onClose,onSubmit}:{type:'task'|'project'|'event'|'goal';projects:Project[];onClose:()=>void;onSubmit:(d:any)=>void}){const [title,setTitle]=useState('');const [date,setDate]=useState(new Date().toISOString().slice(0,10));const [time,setTime]=useState('18:00');const [description,setDescription]=useState('');const [projectId,setProjectId]=useState('');const labels={task:'Nova tarefa',project:'Novo projeto',event:'Novo compromisso',goal:'Nova meta'};return <div className="overlay"><div className="modal"><div className="modal-head"><h2>{labels[type]}</h2><button onClick={onClose}>×</button></div><label>Nome<input autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="Como você quer chamar?"/></label>{type==='project'&&<label>Descrição<textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Uma breve descrição"/></label>}{type==='task'&&<><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Projeto<select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">Sem projeto</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label></>}{type==='event'&&<div className="form-grid"><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Horário<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label></div>}<button className="primary full" disabled={!title.trim()} onClick={()=>onSubmit(type==='task'?{title,date,projectId}:type==='project'?{name:title,description}:type==='event'?{title,date,time}:{title})}>Salvar</button></div></div>}
