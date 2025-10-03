import React, { useContext, useMemo } from 'react'
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, Legend, BarChart, Bar } from 'recharts'
import { EngineContext } from '../context'
import { budgetMatchedPlanSlim, clamp2, fmtMoney, monthsToYears } from '../engine'
import type { ProjectState, Strategy } from '../App'

export function TotalsPanel({ project, setProject }: { project: ProjectState, setProject: React.Dispatch<React.SetStateAction<ProjectState>> }){
  const { engine } = useContext(EngineContext)
  const [comparison, setComparison] = React.useState<'minimums' | 'budgetMatched'>(() => (localStorage.getItem('rapidpay.comparison') as any) || 'minimums')
  React.useEffect(()=>{ localStorage.setItem('rapidpay.comparison', comparison) }, [comparison])

  const totals = useMemo(()=>{
    const active = project.debts.filter(d=>d.balance>0); if (!active.length) return null
    const sim = engine.simulatePlan; const baseFn = engine.baselinePlan
    const opt = sim({ debts: active, extraMonthly: +project.extra, strategy: project.strategy, rolloverFreedMinimums: project.rollover })

    let base: any; let neg=false; let baseLabel = 'Baseline (Mins Only)'
    if (comparison === 'minimums') {
      base = baseFn({ debts: active }); neg = !!base.negativeAmortization; baseLabel = 'Baseline (Mins Only)'
    } else {
      const firstMonthSpend = opt.schedule[0]?.totalPaidThisMonth ?? active.reduce((s,d)=>s+d.min,0) + Math.max(0, +project.extra)
      base = budgetMatchedPlanSlim({ debts: active, monthlyBudget: firstMonthSpend })
      neg = false; baseLabel = 'Budget-Matched (No Targeting)'
    }

    const timeSaved = neg ? null : Math.max(0, base.months - opt.months)
    let interestSaved = neg ? null : Math.max(0, base.totalInterest - opt.totalInterest)

    const totalBalance = active.reduce((s,d)=>s+d.balance,0)
    if (interestSaved!=null && interestSaved > totalBalance * 3) interestSaved = totalBalance * 3

    const maxLen = Math.max(opt.schedule.length, base.schedule.length)
    const balanceChart = Array.from({ length: maxLen }, (_, i) => ({ month:i, optimizedBal: opt.schedule[i]?.totalBalance ?? 0, baselineBal: base.schedule[i]?.totalBalance ?? 0 }))
    const interestChart = opt.schedule.map((m:any)=>({ month:m.month, interest: clamp2(m.totalInterestThisMonth), principal: Math.max(0, clamp2((m.totalPaidThisMonth||0) - m.totalInterestThisMonth)) }))
    return { opt, base, neg, timeSaved, interestSaved, balanceChart, interestChart, baseLabel }
  }, [project, engine, comparison])

  return (
    <section className="bg-white rounded-2xl shadow-sm border p-4">
      <div className="flex justify-between items-center mb-2">
        <h2 className="font-semibold">Results & Strategy</h2>
        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Slim Engine ✓</span>
      </div>
      <div className="grid grid-cols-3 gap-3 items-end">
        <label className="flex flex-col"><span className="text-slate-500">Extra $/mo</span><input type="number" min={0} step={1} value={project.extra} onChange={e=>setProject(p=>({...p, extra:+(e.target as HTMLInputElement).value}))} className="bg-white border px-2 py-1 rounded-md"/></label>
        <label className="flex flex-col"><span className="text-slate-500">Strategy</span><select value={project.strategy} onChange={e=>setProject(p=>({...p, strategy: (e.target as HTMLSelectElement).value as Strategy}))} className="bg-white border px-2 py-1 rounded-md"><option value="avalanche">Avalanche (Highest APR)</option><option value="snowball">Snowball (Lowest Balance)</option><option value="custom">Custom Priority</option></select></label>
        <label className="flex flex-col"><span className="text-slate-500">Comparison</span><select value={comparison} onChange={e=>setComparison((e.target as HTMLSelectElement).value as any)} className="bg-white border px-2 py-1 rounded-md"><option value="minimums">Minimums Only</option><option value="budgetMatched">Budget-Matched (No Targeting)</option></select></label>
      </div>
      {totals ? (
        <div className="mt-4 space-y-4">
          <div className="grid md:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Debt-Free Date (Optimized)</div><div className="text-2xl font-bold">{monthsToYears(totals.opt.months)}</div><div className="text-slate-500">{totals.opt.months} months</div></div>
            <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Time Saved</div><div className="text-2xl font-bold">{totals.timeSaved==null?'—':monthsToYears(totals.timeSaved)}</div><div className="text-slate-500">vs. {totals.baseLabel}</div></div>
            <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Total Interest Saved</div><div className="text-2xl font-bold">{totals.interestSaved==null? '—' : fmtMoney(totals.interestSaved)}</div><div className="text-slate-500">vs. {totals.baseLabel}</div></div>
          </div>
          <div>
            <h3 className="font-semibold text-sm mb-1">Total Balance Over Time</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={totals.balanceChart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v:number)=>fmtMoney(v).replace('$','').replace('.00','')} />
                <Tooltip formatter={(v:number)=>fmtMoney(v)} />
                <Legend />
                <Area type="monotone" dataKey="optimizedBal" name="Optimized Plan" />
                <Area type="monotone" dataKey="baselineBal" name={totals.baseLabel} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="font-semibold text-sm mb-1">Monthly Payments (Interest vs Principal)</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={totals.interestChart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v:number)=>fmtMoney(v).replace('$','').replace('.00','')} />
                <Tooltip formatter={(v:number)=>fmtMoney(v)} />
                <Legend />
                <Bar dataKey="interest" name="Interest Paid" stackId="a" />
                <Bar dataKey="principal" name="Principal Paid" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="mt-4 text-slate-600">Add at least one debt to see your results.</div>
      )}
    </section>
  )
}
