import React, { useEffect } from 'react'
import { Trash2, Plus } from 'lucide-react'
import type { Debt } from '../engine'
import { amortizedPayment, monthlyInterest, monthsToPayoff, fmtMoney, uid } from '../engine'

function DebtItem({ debt, onUpdate, onRemove, index }: { debt: Debt; onUpdate: (id: string, patch: Partial<Debt>) => void; onRemove: (id: string) => void; index: number; }) {
  useEffect(()=>{
    if (!debt.autoCalcMin) return
    if (debt.type==='mortgage' || debt.type==='auto') {
      const tm = debt.termMonths || (debt.type==='mortgage'?360:60)
      const newMin = amortizedPayment(debt.balance, debt.apr, tm)
      if (Math.abs((debt.min||0) - newMin) > 0.01) onUpdate(debt.id, { min: newMin })
    }
  }, [debt.balance, debt.apr, debt.termMonths, debt.type, debt.autoCalcMin])

  return (
    <div className="border rounded-xl p-3 bg-slate-50/50">
      <div className="flex items-center justify-between gap-2">
        <input value={debt.name} onChange={e => onUpdate(debt.id, { name: (e.target as HTMLInputElement).value })} className="bg-white border px-2 py-1 rounded-md w-40"/>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Priority</span>
          <input type="number" value={debt.priority ?? index + 1} onChange={e => onUpdate(debt.id, { priority: +(e.target as HTMLInputElement).value })} className="bg-white border px-2 py-1 rounded-md w-16"/>
        </div>
        <button onClick={() => onRemove(debt.id)} className="text-rose-600 p-1" title="Remove"><Trash2 className="w-4 h-4"/></button>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
        <label className="flex flex-col"><span className="text-slate-500">Balance</span><input type="number" step={0.01} value={debt.balance} onChange={e => onUpdate(debt.id, { balance: +(e.target as HTMLInputElement).value })} className="bg-white border px-2 py-1 rounded-md"/></label>
        <label className="flex flex-col"><span className="text-slate-500">APR %</span><input type="number" step={0.01} value={debt.apr} onChange={e => onUpdate(debt.id, { apr: +(e.target as HTMLInputElement).value })} className="bg-white border px-2 py-1 rounded-md"/></label>
        <label className="flex flex-col"><span className="text-slate-500">Min $/mo</span><input type="number" step={0.01} value={debt.min} onChange={e => onUpdate(debt.id, { min: +(e.target as HTMLInputElement).value, autoCalcMin:false })} className="bg-white border px-2 py-1 rounded-md"/></label>
      </div>
      {(debt.type==='mortgage' || debt.type==='auto') && (
        <div className="mt-2 grid grid-cols-3 gap-2 text-xs items-end">
          <label className="flex flex-col">
            <span className="text-slate-500">Term (months)</span>
            {debt.type==='mortgage' ? (
              <select value={debt.termMonths ?? 360} onChange={e=>onUpdate(debt.id,{ termMonths:+(e.target as HTMLSelectElement).value, autoCalcMin:true })} className="bg-white border px-2 py-1 rounded-md">
                <option value={180}>180 (15y)</option>
                <option value={360}>360 (30y)</option>
              </select>
            ) : (
              <input type="number" min={12} step={1} value={debt.termMonths ?? 60} onChange={e=>onUpdate(debt.id,{ termMonths:+(e.target as HTMLInputElement).value, autoCalcMin:true })} className="bg-white border px-2 py-1 rounded-md"/>
            )}
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={!!debt.autoCalcMin} onChange={e=>onUpdate(debt.id,{ autoCalcMin:(e.target as HTMLInputElement).checked })}/>
            <span>Auto-calc min from term</span>
          </label>
          <div className="text-slate-500">Est. amortized min: {fmtMoney(amortizedPayment(debt.balance, debt.apr, debt.termMonths || (debt.type==='mortgage'?360:60)))}</div>
        </div>
      )}
      <div className="mt-2 text-xs text-slate-600">Est. interest this month: {fmtMoney(monthlyInterest(debt.balance, debt.apr))}</div>
      <div className="mt-1 text-xs text-slate-500">Payoff at current min: {(() => { const n = monthsToPayoff(debt.balance, debt.apr, debt.min); return n === Infinity ? <span className='text-amber-700 font-semibold'>— (debt is growing)</span> : `${n} mo`; })()}</div>
    </div>
  )
}

export function DebtList({ debts, setDebts }: { debts: Debt[]; setDebts: React.Dispatch<React.SetStateAction<Debt[]>> }) {
  const addDebt = () => setDebts(d=>[...d,{ id: uid(), name:'New Bill', type:'other', balance:1000, apr:18.99, min:35, priority:d.length+1 }])
  const removeDebt = (id:string)=> setDebts(d=>d.filter(x=>x.id!==id))
  const updateDebt = (id:string, patch: Partial<Debt>)=> setDebts(d=> d.map(x=> x.id===id? { ...x, ...patch } : x))
  return (
    <section className="bg-white rounded-2xl shadow-sm border p-4">
      <h2 className="font-semibold mb-3">Your Debts</h2>
      <div className="space-y-3">
        {debts.map((debt, idx) => <DebtItem key={debt.id} debt={debt} onUpdate={updateDebt} onRemove={removeDebt} index={idx} />)}
        <button onClick={addDebt} className="w-full mt-2 px-3 py-2 rounded-xl border bg-white hover:bg-slate-50 flex items-center justify-center gap-2"><Plus className="w-4 h-4"/>Add Debt</button>
      </div>
    </section>
  )
}
