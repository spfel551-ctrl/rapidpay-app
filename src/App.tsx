import React from 'react'
import { EngineProvider } from './context'
import Toolbar from './components/Toolbar'
import { DebtList } from './components/DebtList'
import { TotalsPanel } from './components/TotalsPanel'
import { CollapsibleInfo } from './components/CollapsibleInfo'
import { StrategyDefinitions } from './components/StrategyDefinitions'
import type { Debt, Strategy } from './engine'

export interface ProjectState { id: string; name: string; debts: Debt[]; extra: number; strategy: Strategy; rollover: boolean; updatedAt: number; }

function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [storedValue, setStoredValue] = React.useState<T>(() => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : initialValue; } catch { return initialValue; }
  })
  const setValue = (value: T | ((v: T) => T)) => {
    try { const next = value instanceof Function ? value(storedValue) : value; setStoredValue(next); localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }
  return [storedValue, setValue]
}

const initialDebts: Debt[] = [
  { id: 'm', name:'Mortgage', type:'mortgage', balance:320000, apr:6.25, termMonths:360, autoCalcMin:true, min: 0 },
  { id: 'a', name:'Auto Loan', type:'auto', balance:27500, apr:5.5, termMonths:60, autoCalcMin:true, min: 0 },
  { id: 'v', name:'Visa Card', type:'credit', balance:5200, apr:22.9, min:120 },
]

export default function App(){
  const [project, setProject] = useLocalStorage<ProjectState>('rapidpay.project', {
    id: Math.random().toString(36).slice(2,9),
    name: 'My Debt Plan',
    debts: initialDebts,
    extra: 250,
    strategy: 'avalanche',
    rollover: true,
    updatedAt: Date.now()
  })

  return (
    <EngineProvider>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="font-bold text-lg">RapidPay</h1>
          </div>
        </header>
        <main className="max-w-5xl mx-auto p-4 grid md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Toolbar project={project} setProject={setProject} onProjectChange={setProject} />
          </div>
          <DebtList debts={project.debts} setDebts={(update)=> setProject(p=> ({ ...p, debts: typeof update === 'function' ? (update as any)(p.debts) : update }))} />
          <TotalsPanel project={project} setProject={setProject} />
          <CollapsibleInfo />
          <StrategyDefinitions />
        </main>
      </div>
    </EngineProvider>
  )
}
