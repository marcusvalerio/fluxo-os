'use client'

import { ChangeEvent, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, BookOpen, CalendarDays, Check, ChevronRight, CirclePlus,
  Download, FolderKanban, Home, Inbox, MoreHorizontal, Pencil, Plus,
  RotateCcw, Search, Target, Trash2, Upload, X
} from 'lucide-react'

type Task = { id: string; title: string; done: boolean; date: string; projectId?: string; priority?: boolean }
type Project = { id: string; name: string; description: string; demo?: boolean }
type EventItem = { id: string; title: string; date: string; time: string }
type Goal = { id: string; title: string; progress: number; projectId?: string }
type Habit = { id: string; title: string; frequency: number; checks: Record<string, boolean> }
type Note = { id: string; title: string; body: string; tag?: string; createdAt: string }
type Store = { tasks: Task[]; projects: Project[]; events: EventItem[]; goals: Goal[]; habits: Habit[]; notes: Note[]; inbox: string[] }

type EditorState = { kind: 'task' | 'project' | 'event' | 'goal' | 'habit' | 'note'; id?: string }

const emptyStore: Store = { tasks: [], projects: [], events: [], goals: [], habits: [], notes: [], inbox: [] }
const uid = () => Math.random().toString(36).slice(2, 10)
const today = () => new Date().toISOString().slice(0, 10)
const pct = (value: number) => Math.max(0, Math.min(100, Math.round(value)))

export default function Fluxo() {
  const [store, setStore] = useState<Store>(emptyStore)
  const [tab, setTab] = useState('inicio')
  const [name, setName] = useState('')
  const [boot, setBoot] = useState(true)
  const [capture, setCapture] = useState('')
  const [showCapture, setShowCapture] = useState(false)
  const [commands, setCommands] = useState(false)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [projectOpen, setProjectOpen] = useState<string | null>(null)
  const [bootStep, setBootStep] = useState(1)
  const [bootName, setBootName] = useState('')
  const [bootHabits, setBootHabits] = useState<string[]>([])
  const [bootTask, setBootTask] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadPct, setLoadPct] = useState(0)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('fluxo-store')
      const savedName = localStorage.getItem('fluxo-name') || ''
      if (saved) setStore({ ...emptyStore, ...JSON.parse(saved) })
      if (savedName) {
        setName(savedName)
        setBootName(savedName)
      }
      setBoot(localStorage.getItem('fluxo-initialized') !== '1')
    } catch {
      setBoot(true)
    }
  }, [])

  useEffect(() => {
    if (!boot) localStorage.setItem('fluxo-store', JSON.stringify(store))
  }, [store, boot])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommands(value => !value)
      }
      if (event.key === 'Escape') {
        setCommands(false)
        setShowCapture(false)
        setEditor(null)
        setProjectOpen(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const current = today()
  const todayTasks = store.tasks.filter(task => !task.date || task.date === current)
  const overdue = store.tasks.filter(task => !task.done && task.date && task.date < current)
  const priorities = todayTasks.filter(task => task.priority && !task.done).slice(0, 3)
  const execution = store.tasks.length
    ? pct((store.tasks.filter(task => task.done).length / store.tasks.length) * 100)
    : 0
  const events = useMemo(
    () => [...store.events].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    [store.events]
  )

  const projectProgress = (project: Project) => {
    const tasks = store.tasks.filter(task => task.projectId === project.id)
    return tasks.length ? pct((tasks.filter(task => task.done).length / tasks.length) * 100) : 0
  }

  const buzz = () => {
    try { navigator.vibrate?.(10) } catch {}
  }

  const resetOnboarding = () => {
    localStorage.removeItem('fluxo-initialized')
    setBoot(true)
    setBootStep(1)
    setBootName(name)
    setBootHabits([])
    setBootTask('')
  }

  const initialize = () => {
    if (!bootName.trim() || bootHabits.length < 2 || !bootTask.trim()) return
    setLoading(true)
    let progress = 0
    const timer = window.setInterval(() => {
      progress += 20
      setLoadPct(progress)
      if (progress >= 100) {
        window.clearInterval(timer)
        const date = current
        const habits: Habit[] = bootHabits.map(title => ({ id: uid(), title, frequency: 7, checks: {} }))
        const demoProject: Project = {
          id: uid(), name: 'REESTRUTURAÇÃO_2026', description: 'Exemplo removível do FLUXO OS', demo: true
        }
        const demoTask: Task = {
          id: uid(), title: 'Explorar o FLUXO OS', done: false, date, projectId: demoProject.id
        }
        const firstTask: Task = {
          id: uid(), title: bootTask.trim(), done: false, date, priority: true
        }
        setStore({
          tasks: [demoTask, firstTask],
          projects: [demoProject],
          events: [],
          goals: [],
          habits,
          notes: [{ id: uid(), title: 'COMO USAR O FLUXO OS', body: 'Comece pelo Hoje. Capture sem pensar. Organize depois.', tag: 'GUIA', createdAt: date }],
          inbox: []
        })
        setName(bootName.trim())
        localStorage.setItem('fluxo-name', bootName.trim())
        localStorage.setItem('fluxo-initialized', '1')
        window.setTimeout(() => {
          setBoot(false)
          setLoading(false)
        }, 220)
      }
    }, 100)
  }

  const addCapture = () => {
    const value = capture.trim()
    if (!value) return
    setStore(state => ({ ...state, inbox: [...state.inbox, value] }))
    setCapture('')
    setShowCapture(false)
    buzz()
  }

  const saveTask = (data: any) => {
    const isNewProjectTask = typeof data.id === 'string' && data.id.startsWith('new:')
    const task: Task = {
      id: isNewProjectTask ? uid() : data.id || uid(),
      title: String(data.title || '').trim(),
      date: data.date || current,
      done: Boolean(data.done),
      projectId: isNewProjectTask ? data.id.slice(4) : data.projectId || undefined,
      priority: Boolean(data.priority)
    }
    if (!task.title) return
    setStore(state => ({
      ...state,
      tasks: data.id && !isNewProjectTask
        ? state.tasks.map(item => item.id === data.id ? task : item)
        : [...state.tasks, task]
    }))
    setEditor(null)
  }

  const saveProject = (data: any) => {
    const project: Project = {
      id: data.id || uid(),
      name: String(data.name || '').trim(),
      description: String(data.description || '').trim(),
      demo: Boolean(data.demo)
    }
    if (!project.name) return
    setStore(state => ({
      ...state,
      projects: data.id ? state.projects.map(item => item.id === data.id ? project : item) : [...state.projects, project]
    }))
    setEditor(null)
  }

  const saveEvent = (data: any) => {
    const item: EventItem = { id: data.id || uid(), title: String(data.title || '').trim(), date: data.date || current, time: data.time || '09:00' }
    if (!item.title) return
    setStore(state => ({ ...state, events: data.id ? state.events.map(event => event.id === data.id ? item : event) : [...state.events, item] }))
    setEditor(null)
  }

  const saveGoal = (data: any) => {
    const goal: Goal = { id: data.id || uid(), title: String(data.title || '').trim(), progress: pct(Number(data.progress) || 0), projectId: data.projectId || undefined }
    if (!goal.title) return
    setStore(state => ({ ...state, goals: data.id ? state.goals.map(item => item.id === data.id ? goal : item) : [...state.goals, goal] }))
    setEditor(null)
  }

  const saveHabit = (data: any) => {
    const previous = store.habits.find(item => item.id === data.id)
    const habit: Habit = { id: data.id || uid(), title: String(data.title || '').trim(), frequency: Math.max(1, Math.min(7, Number(data.frequency) || 7)), checks: previous?.checks || {} }
    if (!habit.title) return
    setStore(state => ({ ...state, habits: data.id ? state.habits.map(item => item.id === data.id ? habit : item) : [...state.habits, habit] }))
    setEditor(null)
  }

  const saveNote = (data: any) => {
    const note: Note = { id: data.id || uid(), title: String(data.title || '').trim(), body: String(data.body || ''), tag: data.tag || undefined, createdAt: data.createdAt || current }
    if (!note.title) return
    setStore(state => ({ ...state, notes: data.id ? state.notes.map(item => item.id === data.id ? note : item) : [...state.notes, note] }))
    setEditor(null)
  }

  const remove = (kind: string, id: string) => {
    setStore(state => {
      if (kind === 'task') return { ...state, tasks: state.tasks.filter(item => item.id !== id) }
      if (kind === 'project') return { ...state, projects: state.projects.filter(item => item.id !== id), tasks: state.tasks.filter(item => item.projectId !== id), goals: state.goals.map(goal => goal.projectId === id ? { ...goal, projectId: undefined } : goal) }
      if (kind === 'event') return { ...state, events: state.events.filter(item => item.id !== id) }
      if (kind === 'goal') return { ...state, goals: state.goals.filter(item => item.id !== id) }
      if (kind === 'habit') return { ...state, habits: state.habits.filter(item => item.id !== id) }
      return { ...state, notes: state.notes.filter(item => item.id !== id) }
    })
  }

  const toggleTask = (id: string) => {
    setStore(state => ({ ...state, tasks: state.tasks.map(task => task.id === id ? { ...task, done: !task.done } : task) }))
    buzz()
  }

  const toggleHabit = (id: string) => {
    setStore(state => ({ ...state, habits: state.habits.map(habit => habit.id === id ? { ...habit, checks: { ...habit.checks, [current]: !habit.checks[current] } } : habit) }))
    buzz()
  }

  const convertInbox = (text: string, kind: 'task' | 'note') => {
    setStore(state => {
      const inbox = state.inbox.filter(item => item !== text)
      if (kind === 'task') return { ...state, inbox, tasks: [...state.tasks, { id: uid(), title: text, done: false, date: current }] }
      return { ...state, inbox, notes: [...state.notes, { id: uid(), title: text, body: '', tag: 'INBOX', createdAt: current }] }
    })
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `fluxo-backup-${current}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importData = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        setStore({ ...emptyStore, ...parsed })
      } catch {
        window.alert('Arquivo de backup inválido.')
      }
    }
    reader.readAsText(file)
  }

  if (boot) {
    return <Boot step={bootStep} name={bootName} setName={setBootName} habits={bootHabits} setHabits={setBootHabits} task={bootTask} setTask={setBootTask} loading={loading} progress={loadPct} next={() => setBootStep(step => Math.min(3, step + 1))} initialize={initialize} />
  }

  const openedProject = projectOpen ? store.projects.find(project => project.id === projectOpen) : null

  return (
    <main>
      <header className="topbar">
        <button className="brand" onClick={() => setTab('inicio')}>fluxo</button>
        <button className="top-search" onClick={() => setCommands(true)}><Search size={15} /><span>Buscar</span><kbd>⌘K</kbd></button>
      </header>

      <section className="content">
        {tab === 'inicio' && <HomeView name={name} tasks={todayTasks} priorities={priorities} overdue={overdue} projects={store.projects} progress={projectProgress} events={events.slice(0, 4)} habits={store.habits} toggleTask={toggleTask} toggleHabit={toggleHabit} capture={() => setShowCapture(true)} editTask={id => setEditor({ kind: 'task', id })} openProject={setProjectOpen} newTask={() => setEditor({ kind: 'task' })} />}
        {tab === 'agenda' && <ListPage title="Agenda" eyebrow="03 / TEMPO" add={() => setEditor({ kind: 'event' })}>{events.map(event => <EventRow key={event.id} event={event} onClick={() => setEditor({ kind: 'event', id: event.id })} />)}</ListPage>}
        {tab === 'projetos' && <ListPage title="Projetos" eyebrow="02 / EM_MOVIMENTO" add={() => setEditor({ kind: 'project' })}>{store.projects.map(project => <ProjectLine key={project.id} project={project} progress={projectProgress(project)} open={() => setProjectOpen(project.id)} />)}</ListPage>}
        {tab === 'progresso' && <ProgressPage store={store} execution={execution} editGoal={id => setEditor({ kind: 'goal', id })} newGoal={() => setEditor({ kind: 'goal' })} />}
        {tab === 'rotinas' && <RoutinePage habits={store.habits} toggle={toggleHabit} edit={id => setEditor({ kind: 'habit', id })} add={() => setEditor({ kind: 'habit' })} />}
        {tab === 'acervo' && <ArchivePage store={store} edit={id => setEditor({ kind: 'note', id })} add={() => setEditor({ kind: 'note' })} convert={convertInbox} />}
        {tab === 'mais' && <SystemPage reset={resetOnboarding} exportData={exportData} importData={importData} go={setTab} />}
      </section>

      <button className="floating" onClick={() => setShowCapture(true)}><CirclePlus size={23} /></button>
      <nav className="bottom-nav">
        <Nav active={tab === 'inicio'} icon={<Home />} label="Hoje" go={() => setTab('inicio')} />
        <Nav active={tab === 'agenda'} icon={<CalendarDays />} label="Agenda" go={() => setTab('agenda')} />
        <Nav active={tab === 'projetos'} icon={<FolderKanban />} label="Projetos" go={() => setTab('projetos')} />
        <Nav active={tab === 'progresso'} icon={<Target />} label="Progresso" go={() => setTab('progresso')} />
        <Nav active={['mais', 'rotinas', 'acervo'].includes(tab)} icon={<MoreHorizontal />} label="Mais" go={() => setTab('mais')} />
      </nav>

      {showCapture && <Capture value={capture} setValue={setCapture} close={() => setShowCapture(false)} save={addCapture} />}
      {commands && <Commands close={() => setCommands(false)} actions={{ task: () => setEditor({ kind: 'task' }), project: () => setEditor({ kind: 'project' }), event: () => setEditor({ kind: 'event' }), note: () => setEditor({ kind: 'note' }), today: () => setTab('inicio') }} />}
      {editor && <Editor kind={editor.kind} id={editor.id} store={store} close={() => setEditor(null)} save={{ task: saveTask, project: saveProject, event: saveEvent, goal: saveGoal, habit: saveHabit, note: saveNote }[editor.kind]} remove={remove} />}
      {openedProject && <ProjectDetail project={openedProject} tasks={store.tasks.filter(task => task.projectId === openedProject.id)} progress={projectProgress(openedProject)} close={() => setProjectOpen(null)} edit={() => setEditor({ kind: 'project', id: openedProject.id })} newTask={() => setEditor({ kind: 'task', id: `new:${openedProject.id}` })} toggle={toggleTask} editTask={id => setEditor({ kind: 'task', id })} />}
    </main>
  )
}

function HomeView({ name, tasks, priorities, overdue, projects, progress, events, habits, toggleTask, toggleHabit, capture, editTask, openProject, newTask }: any) {
  return <>
    <div className="hero"><p className="eyebrow">// HOJE · {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date())}</p><h1>{name ? `olá, ${name}.` : 'você só precisa'}<br /><span>de uma flecha.</span></h1></div>
    <div className="capture-bar" onClick={capture}><Inbox size={17} /><span>capturar alguma coisa...</span><ArrowRight size={16} /></div>
    <div className="section-head"><div><p className="eyebrow">01 / FOCO_DIÁRIO</p><h2>Hoje</h2></div><button className="add-small" onClick={newTask}><Plus size={16} /> Tarefa</button></div>
    <div className="today-layout">
      <div className="panel"><div className="panel-title"><span>// TAREFAS_ATIVAS</span><span>{tasks.filter((task: Task) => !task.done).length} abertas</span></div>{tasks.length ? tasks.map((task: Task) => <TaskRow key={task.id} task={task} toggle={() => toggleTask(task.id)} edit={() => editTask(task.id)} />) : <Empty text="Nada para hoje. O caminho está livre." />}</div>
      <aside className="side-stack">
        <div className="panel"><div className="panel-title"><span>// PRIORIDADES</span><span>máx. 3</span></div>{priorities.length ? priorities.map((task: Task) => <MiniTask key={task.id} task={task} toggle={() => toggleTask(task.id)} />) : <Empty text="Marque até 3 tarefas como prioridade." />}</div>
        <div className="panel"><div className="panel-title"><span>// ROTINAS_DE_HOJE</span></div>{habits.length ? habits.slice(0, 4).map((habit: Habit) => <MiniHabit key={habit.id} habit={habit} toggle={() => toggleHabit(habit.id)} />) : <Empty text="Nenhuma rotina ativa." />}</div>
      </aside>
    </div>
    {overdue.length > 0 && <div className="alert"><div><strong>{overdue.length} item(ns) atrasado(s).</strong><p>Abra a tarefa para reorganizar.</p></div><ChevronRight size={18} /></div>}
    <div className="section-head"><div><p className="eyebrow">02 / EM_MOVIMENTO</p><h2>Projetos</h2></div><span className="eyebrow">TOQUE PARA ABRIR</span></div>
    <div className="project-list">{projects.length ? projects.slice(0, 5).map((project: Project) => <ProjectLine key={project.id} project={project} progress={progress(project)} open={() => openProject(project.id)} />) : <Empty text="Crie um projeto e deixe o trabalho mover o progresso." />}</div>
    {events.length > 0 && <><div className="section-head"><div><p className="eyebrow">03 / PRÓXIMO</p><h2>Agenda</h2></div></div>{events.map((event: EventItem) => <EventRow key={event.id} event={event} />)}</>}
  </>
}

function ProjectLine({ project, progress, open }: any) {
  const filled = Math.floor(progress / 10)
  return <button className="project-line" onClick={open}><div><strong>{project.name}</strong><span>{project.demo ? '[EXEMPLO] ' : ''}{project.description || 'PROJETO // EM_ANDAMENTO'}</span></div><div className="project-meter"><b>[{'■'.repeat(filled)}{'□'.repeat(10 - filled)}] {progress}%</b><div className="big-progress"><i style={{ width: `${progress}%` }} /></div></div><ChevronRight size={16} /></button>
}

function ProjectDetail({ project, tasks, progress, close, edit, newTask, toggle, editTask }: any) {
  const filled = Math.floor(progress / 10)
  return <div className="capture-overlay"><div className="modal project-modal"><button className="close" onClick={close}><X /></button><p className="eyebrow">PROJETO // {project.name}</p><h2>{project.name}</h2><p className="muted">{project.description}</p><div className="project-detail-progress"><b>[{'■'.repeat(filled)}{'□'.repeat(10 - filled)}] {progress}%</b><div className="big-progress"><i style={{ width: `${progress}%` }} /></div></div><div className="section-head"><div><p className="eyebrow">// TAREFAS_DO_PROJETO</p></div><button className="add-small" onClick={newTask}><Plus size={14} /> Tarefa</button></div>{tasks.length ? tasks.map((task: Task) => <TaskRow key={task.id} task={task} toggle={() => toggle(task.id)} edit={() => editTask(task.id)} />) : <Empty text="Este projeto ainda não tem tarefas." />}<div className="modal-actions"><button className="secondary" onClick={edit}><Pencil size={14} /> Editar projeto</button></div></div></div>
}

function RoutinePage({ habits, toggle, edit, add }: any) {
  return <ListPage title="Rotinas" eyebrow="02 / CONSISTÊNCIA" add={add}>{habits.length ? habits.map((habit: Habit) => <div className="task-row" key={habit.id}><button className={`check ${habit.checks?.[today()] ? 'checked' : ''}`} onClick={() => toggle(habit.id)}>{habit.checks?.[today()] && <Check size={13} />}</button><button className="task-main" onClick={() => edit(habit.id)}><strong>{habit.title}</strong><span>{habit.frequency}X / SEMANA · {habit.checks?.[today()] ? 'CONCLUÍDA_HOJE' : 'PENDENTE_HOJE'}</span></button><ChevronRight size={15} /></div>) : <Empty text="Nenhuma rotina configurada." />}</ListPage>
}

function ArchivePage({ store, edit, add, convert }: any) {
  return <ListPage title="Acervo" eyebrow="04 / MEMÓRIA" add={add}>{store.inbox.length > 0 && <div className="panel"><div className="panel-title"><span>// INBOX</span><span>TRIAGEM</span></div>{store.inbox.map((text: string, index: number) => <div className="inbox-row" key={`${text}-${index}`}><span>{text}</span><button onClick={() => convert(text, 'task')}>Tarefa</button><button onClick={() => convert(text, 'note')}>Nota</button></div>)}</div>}{store.notes.map((note: Note) => <div className="event-row" key={note.id} onClick={() => edit(note.id)}><div className="event-time">{note.tag || 'NOTA'}</div><div><strong>{note.title}</strong><p>{note.body || 'Entrada sem conteúdo'}</p></div><ChevronRight size={15} /></div>)}{!store.notes.length && !store.inbox.length && <Empty text="Seu acervo começa com uma captura." />}</ListPage>
}

function ProgressPage({ store, execution, editGoal, newGoal }: any) {
  return <ListPage title="Progresso" eyebrow="04 / DIREÇÃO" add={newGoal}>
    <div className="stats"><Stat label="Execução" value={`${execution}%`} /><Stat label="Projetos" value={String(store.projects.length)} /><Stat label="Inbox" value={String(store.inbox.length)} /></div>
    <div className="panel">
      <div className="panel-title"><span>// METAS</span><span>PROGRESSO</span></div>
      {store.goals.length > 0 ? store.goals.map((goal: Goal) => (
        <button className="goal" key={goal.id} onClick={() => editGoal(goal.id)}>
          <div><span>{goal.title}</span><b>{goal.progress}%</b></div>
          <div className="big-progress"><i style={{ width: `${goal.progress}%` }} /></div>
        </button>
      )) : <Empty text="Metas sem burocracia. Comece por uma." />}
    </div>
  </ListPage>
}

function SystemPage({ reset, exportData, importData, go }: any) {
  return <Page title="Sistema" eyebrow="05 / CONFIGURAÇÃO"><div className="menu-card"><MenuItem icon={<RotateCcw />} title="Reiniciar inicialização" onClick={reset} /><MenuItem icon={<Download />} title="Exportar meus dados" onClick={exportData} /><label className="menu-item"><Upload /><span>Importar backup</span><input hidden type="file" accept="application/json" onChange={importData} /></label><MenuItem icon={<Target />} title="Metas" onClick={() => go('progresso')} /><MenuItem icon={<BookOpen />} title="Acervo" onClick={() => go('acervo')} /></div></Page>
}

function ListPage({ title, eyebrow, add, children }: any) { return <Page title={title} eyebrow={eyebrow}><button className="primary" onClick={add}><Plus size={16} /> Novo</button>{children}</Page> }
function Page({ title, eyebrow, children }: any) { return <><div className="page-title"><p className="eyebrow">// {eyebrow}</p><h1>{title}</h1></div>{children}</> }
function EventRow({ event, onClick }: any) { return <div className="event-row" onClick={onClick}><div className="event-time">{event.time}</div><div><strong>{event.title}</strong><p>{event.date}</p></div><ChevronRight size={15} /></div> }
function TaskRow({ task, toggle, edit }: any) { return <div className={`task-row ${task.done ? 'task-done' : ''}`}><button className={`check ${task.done ? 'checked' : ''}`} onClick={toggle}>{task.done && <Check size={13} />}</button><button className="task-main" onClick={edit}><strong>{task.title}</strong><span>{task.priority ? '[PRIORIDADE_01] ' : ''}{task.date || 'SEM_DATA'}</span></button><ChevronRight size={15} /></div> }
function MiniTask({ task, toggle }: any) { return <button className="mini-task" onClick={toggle}><span className={`check ${task.done ? 'checked' : ''}`}>{task.done && <Check size={12} />}</span><span>{task.title}</span></button> }
function MiniHabit({ habit, toggle }: any) { const done = Boolean(habit.checks?.[today()]); return <button className="mini-task" onClick={toggle}><span className={`check ${done ? 'checked' : ''}`}>{done && <Check size={12} />}</span><span>{habit.title}</span></button> }
function Empty({ text }: any) { return <div className="empty">{text}</div> }
function Stat({ label, value }: any) { return <div className="stat"><span>{label}</span><strong>{value}</strong></div> }
function MenuItem({ icon, title, onClick }: any) { return <button className="menu-item" onClick={onClick}>{icon}<span>{title}</span><ChevronRight size={15} /></button> }
function Nav({ active, icon, label, go }: any) { return <button className={`nav-item ${active ? 'active' : ''}`} onClick={go}>{icon}<span>{label}</span></button> }
function Capture({ value, setValue, close, save }: any) { return <div className="capture-overlay"><div className="capture-modal"><button className="close" onClick={close}><X /></button><p className="eyebrow">// ENTRADA_RÁPIDA</p><input autoFocus value={value} onChange={event => setValue(event.target.value)} onKeyDown={event => event.key === 'Enter' && save()} placeholder="O que está na sua cabeça?" /><div className="capture-foot"><span>Enter para guardar</span><ArrowRight size={16} /></div></div></div> }
function Commands({ close, actions }: any) { const [query, setQuery] = useState(''); const list = [['Criar tarefa', 'task'], ['Criar projeto', 'project'], ['Criar compromisso', 'event'], ['Criar nota', 'note'], ['Ir para Hoje', 'today']].filter(item => item[0].toLowerCase().includes(query.toLowerCase())); return <div className="capture-overlay"><div className="command"><div className="command-search"><Search size={15} /><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar ou fazer alguma coisa..." /></div>{list.map(([label, key]) => <button key={key} onClick={() => { actions[key](); close() }}>{label}<ArrowRight size={14} /></button>)}</div></div> }

function Editor({ kind, id, store, close, save, remove }: any) {
  const current = today()
  let data: any
  if (kind === 'task') data = store.tasks.find((item: Task) => item.id === id)
  else if (kind === 'project') data = store.projects.find((item: Project) => item.id === id)
  else if (kind === 'event') data = store.events.find((item: EventItem) => item.id === id)
  else if (kind === 'goal') data = store.goals.find((item: Goal) => item.id === id)
  else if (kind === 'habit') data = store.habits.find((item: Habit) => item.id === id)
  else data = store.notes.find((item: Note) => item.id === id)

  const [form, setForm] = useState<any>(() => data || { title: '', name: '', date: current, time: '09:00', description: '', progress: 0, frequency: 7, body: '', tag: '', projectId: id?.startsWith('new:') ? id.slice(4) : '' })
  const title = kind === 'project' ? 'PROJETO' : kind === 'event' ? 'COMPROMISSO' : kind === 'goal' ? 'META' : kind === 'habit' ? 'ROTINA' : kind === 'note' ? 'NOTA' : 'TAREFA'
  const update = (key: string, value: any) => setForm((state: any) => ({ ...state, [key]: value }))

  return <div className="capture-overlay"><div className="modal"><button className="close" onClick={close}><X /></button><p className="eyebrow">// EDITAR_{title}</p><h2>{data ? 'Editar' : 'Novo'} {title.toLowerCase()}</h2>
    {kind === 'project' && <><label>Nome<input value={form.name || ''} onChange={event => update('name', event.target.value)} /></label><label>Descrição<textarea value={form.description || ''} onChange={event => update('description', event.target.value)} /></label></>}
    {kind === 'event' && <><label>Título<input value={form.title || ''} onChange={event => update('title', event.target.value)} /></label><label>Data<input type="date" value={form.date || current} onChange={event => update('date', event.target.value)} /></label><label>Hora<input type="time" value={form.time || '09:00'} onChange={event => update('time', event.target.value)} /></label></>}
    {kind === 'goal' && <><label>Título<input value={form.title || ''} onChange={event => update('title', event.target.value)} /></label><label>Progresso<input type="number" min="0" max="100" value={form.progress ?? 0} onChange={event => update('progress', event.target.value)} /></label><label>Projeto<select value={form.projectId || ''} onChange={event => update('projectId', event.target.value)}><option value="">Sem projeto</option>{store.projects.map((project: Project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label></>}
    {kind === 'habit' && <><label>Nome<input value={form.title || ''} onChange={event => update('title', event.target.value)} /></label><label>Frequência por semana<input type="number" min="1" max="7" value={form.frequency ?? 7} onChange={event => update('frequency', event.target.value)} /></label></>}
    {kind === 'note' && <><label>Título<input value={form.title || ''} onChange={event => update('title', event.target.value)} /></label><label>Texto<textarea value={form.body || ''} onChange={event => update('body', event.target.value)} /></label><label>Tag<input value={form.tag || ''} onChange={event => update('tag', event.target.value)} /></label></>}
    {kind === 'task' && <><label>Título<input value={form.title || ''} onChange={event => update('title', event.target.value)} /></label><label>Data<input type="date" value={form.date || current} onChange={event => update('date', event.target.value)} /></label><label>Projeto<select value={form.projectId || ''} onChange={event => update('projectId', event.target.value)}><option value="">Sem projeto</option>{store.projects.map((project: Project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="check-option"><input type="checkbox" checked={Boolean(form.priority)} onChange={event => update('priority', event.target.checked)} /> Prioridade do dia</label></>}
    <div className="modal-actions"><button className="primary" onClick={() => save(form)}>Salvar</button>{data && <button className="danger" onClick={() => { if (window.confirm('Excluir este item?')) { remove(kind, id); close() } }}><Trash2 size={14} /> Excluir</button>}</div>
  </div></div>
}

function Boot({ step, name, setName, habits, setHabits, task, setTask, loading, progress, next, initialize }: any) {
  const options = ['TREINO_DIÁRIO', 'LEITURA_20MIN', 'INGESTÃO_DE_ÁGUA_2L', 'ESTUDO_E_FOCO', 'MEDITAÇÃO_PAUSA', 'OUTRO // PERSONALIZADO']
  const filled = Math.floor(progress / 10)
  return <main className="onboarding"><div className="boot-scan" /><div className="boot-wrap"><p className="boot-brand">FLUXO_OS // INICIALIZAÇÃO_V1.0</p><div className="boot-progress"><span>{String(step).padStart(2, '0')} / 03</span><i style={{ width: `${step * 33.333}%` }} /></div>{loading ? <div className="boot-load"><p>INICIALIZANDO // FLUXO_OS</p><strong>[{'■'.repeat(filled)}{'□'.repeat(10 - filled)}]</strong><span>{progress}% // AMBIENTE_PRONTO</span></div> : <div className="onboarding-step">
    {step === 1 && <><p className="eyebrow">01 // IDENTIFICAÇÃO</p><h1>DIGITE SEU NOME<br />PARA CONFIGURAR<br />O ESPAÇO PESSOAL:</h1><div className="boot-input"><span>›</span><input autoFocus value={name} onChange={event => setName(event.target.value)} onKeyDown={event => event.key === 'Enter' && name.trim() && next()} placeholder="seu nome" /><b>_</b></div><button className="boot-action" disabled={!name.trim()} onClick={next}>CONTINUAR // →</button></>}
    {step === 2 && <><p className="eyebrow">02 // PILARES</p><h1>SELECIONE SUAS<br />ROTINAS ESSENCIAIS</h1><p className="boot-help">MÍNIMO 2 PARA INICIALIZAR.</p><div className="boot-chips">{options.map(option => <button className={habits.includes(option) ? 'selected' : ''} key={option} onClick={() => setHabits((state: string[]) => state.includes(option) ? state.filter(item => item !== option) : [...state, option])}>[+ {option}]<small>{habits.includes(option) ? 'STATUS: ATIVADO' : ''}</small></button>)}</div><button className="boot-action" disabled={habits.length < 2} onClick={next}>CONTINUAR // →</button></>}
    {step === 3 && <><p className="eyebrow">03 // FOCO_DE_HOJE</p><h1>QUAL É A SUA ENTREGA<br />INEGOCIÁVEL PARA HOJE?</h1><div className="boot-input"><span>[PRIORIDADE_01]</span><input autoFocus value={task} onChange={event => setTask(event.target.value)} onKeyDown={event => event.key === 'Enter' && task.trim() && initialize()} placeholder="sua tarefa crítica" /><b>_</b></div><button className="boot-action" disabled={!task.trim()} onClick={initialize}>INICIALIZAR // FLUXO_OS</button></>}
  </div>}</div></main>
}
