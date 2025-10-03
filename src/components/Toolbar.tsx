import React, { useRef } from 'react'
import { FilePlus2, Save, Trash, Upload, Download } from 'lucide-react'
import type { ProjectState } from '../App'

const LS_KEY_PROJECTS = 'rapidpay.projects'
const LS_KEY_LAST = 'rapidpay.lastProjectId'

function loadProjects(): ProjectState[] { try { return JSON.parse(localStorage.getItem(LS_KEY_PROJECTS)||'[]') } catch { return [] } }
function saveProjects(list: ProjectState[]) { localStorage.setItem(LS_KEY_PROJECTS, JSON.stringify(list)) }
function upsertProject(p: ProjectState){ const all=loadProjects(); const i=all.findIndex(x=>x.id===p.id); if(i>=0) all[i]=p; else all.push(p); saveProjects(all); localStorage.setItem(LS_KEY_LAST,p.id) }
function deleteProjectById(id: string){ const all=loadProjects().filter(x=>x.id!==id); saveProjects(all); if(localStorage.getItem(LS_KEY_LAST)===id) localStorage.removeItem(LS_KEY_LAST) }

function downloadJSON(filename: string, data: any){
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url)
}

function isProjectLike(obj: any): obj is ProjectState {
  return obj && typeof obj === 'object' && typeof obj.name === 'string' && Array.isArray(obj.debts) && typeof obj.extra === 'number'
}

export default function Toolbar({ project, setProject, onProjectChange }: { project: ProjectState; setProject: React.Dispatch<React.SetStateAction<ProjectState>>; onProjectChange: (p: ProjectState) => void; }){
  const [projects, setProjects] = React.useState<ProjectState[]>(loadProjects())
  const [currentId, setCurrentId] = React.useState<string | null>(localStorage.getItem(LS_KEY_LAST))
  const fileRef = useRef<HTMLInputElement>(null)

  const reload = () => setProjects(loadProjects())
  const newProject = () => { const np = { ...project, id: Math.random().toString(36).slice(2,9), name: 'My New Plan', updatedAt: Date.now() }; onProjectChange(np); setCurrentId(np.id) }
  const saveProject = () => { const p = { ...project, updatedAt: Date.now() }; upsertProject(p); setCurrentId(p.id); reload() }
  const loadProject = (id: string) => { const p = loadProjects().find(x=>x.id===id); if(!p) return; onProjectChange(p); setCurrentId(id) }
  const del = () => { if(!currentId) return; deleteProjectById(currentId); reload(); const rest = loadProjects(); rest.length? loadProject(rest.sort((a,b)=>b.updatedAt-a.updatedAt)[0].id) : newProject() }

  const exportCurrent = () => downloadJSON(`rapidpay-project-${project.name.replace(/\s+/g,'_')}.json`, project)
  const exportAll = () => downloadJSON(`rapidpay-projects.json`, loadProjects())

  const importProjects = (evt: React.ChangeEvent<HTMLInputElement>) => {
    const file = evt.target.files?.[0]; if(!file) return; const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isProjectLike).map((p: any) => ({ ...p, id: p.id || Math.random().toString(36).slice(2,9), updatedAt: Date.now() }))
          if (valid.length) { const merged = [...loadProjects(), ...valid]; saveProjects(merged); setProjects(merged); setCurrentId(valid[0].id); onProjectChange(valid[0]) }
        } else if (isProjectLike(parsed)) {
          const p: ProjectState = { ...parsed, id: parsed.id || Math.random().toString(36).slice(2,9), updatedAt: Date.now() }
          upsertProject(p); setProjects(loadProjects()); setCurrentId(p.id); onProjectChange(p)
        } else { alert('Invalid project JSON.') }
      } catch (e) { alert('Failed to import: ' + (e as Error).message) }
      finally { if (fileRef.current) fileRef.current.value = '' }
    }
    reader.readAsText(file)
  }

  return (
    <section className="bg-white rounded-2xl shadow-sm border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <input value={project.name} onChange={e=>setProject(p=>({...p, name: (e.target as HTMLInputElement).value}))} placeholder="Project name" className="bg-white border px-2 py-1 rounded-xl" style={{minWidth:180}}/>
        <button onClick={newProject} className="px-3 py-1.5 rounded-xl border bg-white hover:bg-slate-50 flex items-center gap-2" title="New Project"><FilePlus2 className="w-4 h-4"/>New</button>
        <button onClick={saveProject} className="px-3 py-1.5 rounded-xl border bg-white hover:bg-slate-50 flex items-center gap-2" title="Save Project"><Save className="w-4 h-4"/>Save</button>
        <select value={currentId??''} onChange={e=>loadProject((e.target as HTMLSelectElement).value)} className="bg-white border px-2 py-1 rounded-xl">
          <option value="">— Load Project —</option>
          {projects.sort((a,b)=>b.updatedAt-a.updatedAt).map(p=> (<option key={p.id} value={p.id}>{p.name}</option>))}
        </select>
        {currentId && (<button onClick={del} className="px-2 py-1 rounded-xl border bg-white hover:bg-rose-50 text-rose-600" title="Delete current"><Trash className="w-4 h-4"/></button>)}
        <button onClick={exportCurrent} className="px-3 py-1.5 rounded-xl border bg-white hover:bg-slate-50 flex items-center gap-2" title="Export current project"><Download className="w-4 h-4"/>Export</button>
        <button onClick={exportAll} className="px-3 py-1.5 rounded-xl border bg-white hover:bg-slate-50 flex items-center gap-2" title="Export all projects"><Download className="w-4 h-4"/>Export All</button>
        <button onClick={()=>fileRef.current?.click()} className="px-3 py-1.5 rounded-xl border bg-white hover:bg-slate-50 flex items-center gap-2" title="Import project(s)"><Upload className="w-4 h-4"/>Import</button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importProjects} />
      </div>
    </section>
  )
}
