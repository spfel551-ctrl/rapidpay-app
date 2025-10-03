export type DebtType = 'mortgage' | 'auto' | 'credit' | 'student' | 'other'
export type Strategy = 'avalanche' | 'snowball' | 'custom'
export interface Debt { id: string; name: string; balance: number; apr: number; min: number; priority?: number; type?: DebtType; termMonths?: number; autoCalcMin?: boolean; }
export const clamp2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export const fmtMoney = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString(undefined, { style: 'currency', currency: 'USD' })
export const monthsToYears = (m: number) => `${Math.floor(m / 12)}y ${m % 12}m`
export const rMonthly = (apr: number) => apr / 100 / 12
export const monthlyInterest = (balance: number, apr: number) => balance * rMonthly(apr)
export const amortizedPayment = (balance: number, apr: number, termMonths: number) => {
  const r = rMonthly(apr)
  if (termMonths <= 0) return 0
  if (r === 0) return clamp2(balance / termMonths)
  const pow = Math.pow(1 + r, termMonths)
  return clamp2((balance * r * pow) / (pow - 1))
}
export const monthsToPayoff = (balance: number, apr: number, payment: number) => {
  if (balance <= 0) return 0
  const r = rMonthly(apr)
  if (r === 0) return payment <= 0 ? Infinity : Math.ceil(balance / payment)
  if (payment <= balance * r) return Infinity
  const n = -Math.log(1 - (r * balance) / payment) / Math.log(1 + r)
  return Math.ceil(n)
}
export const uid = () => Math.random().toString(36).slice(2,9)
export function simulatePlanSlim(params: { debts: Debt[]; extraMonthly: number; strategy: Strategy; rolloverFreedMinimums: boolean; maxMonths?: number; }) {
  const { debts, extraMonthly, strategy, rolloverFreedMinimums, maxMonths = 1200 } = params
  const working = debts.map(d => ({ ...d, balance: +d.balance, apr: +d.apr, min: +d.min }))
  const payoffMap: Record<string, number> = {}
  const schedule: any[] = []
  let month = 0, totalInterest = 0, totalPaid = 0, freed = 0
  const order = () => {
    const a = working.filter(d=>d.balance>0.01)
    if (strategy === 'avalanche') a.sort((x,y)=> y.apr - x.apr || x.balance - y.balance)
    else if (strategy === 'snowball') a.sort((x,y)=> x.balance - y.balance || y.apr - x.apr)
    else a.sort((x,y)=> (x.priority??999)-(y.priority??999) || y.apr - x.apr)
    return a.map(d=>d.id)
  }
  while (month < maxMonths) {
    const active = working.filter(d=>d.balance>0.01); if (!active.length) break
    const interestMap: Record<string, number> = {}; for (const d of active) interestMap[d.id] = monthlyInterest(d.balance, d.apr)
    const planned: Record<string, number> = Object.fromEntries(active.map(d=>[d.id, Math.min(d.min, d.balance + interestMap[d.id])])) as any
    let extra = Math.max(0, +extraMonthly) + (rolloverFreedMinimums ? freed : 0)
    for (const id of order()) {
      if (extra<=0) break; const d = working.find(x=>x.id===id)!; if (!d || d.balance<=0.01) continue
      const need = Math.max(0, d.balance + interestMap[id] - planned[id])
      const add = Math.min(extra, need); planned[id]+=add; extra-=add
    }
    let newlyFreed = 0, rowBal = 0, rowInt = 0, rowPaid = 0; const items: any[] = []
    for (const d of working) {
      if (d.balance<=0.01) continue
      const intr = interestMap[d.id]||0; const pay = Math.max(0, planned[d.id]||0)
      d.balance = clamp2(d.balance + intr - pay)
      rowBal += d.balance; rowInt += intr; rowPaid += pay; totalInterest += intr; totalPaid += pay
      items.push({ id:d.id, name:d.name, balance:d.balance })
      if (d.balance<=0.01 && payoffMap[d.id]===undefined) { payoffMap[d.id]=month; newlyFreed += d.min }
    }
    if (rolloverFreedMinimums) freed += newlyFreed
    schedule.push({ month, totalBalance: rowBal, totalInterestThisMonth: rowInt, totalPaidThisMonth: rowPaid, items })
    month++
    const totPlanned = Object.values(planned).reduce((a,b)=>a+(b||0),0)
    const totInt = active.reduce((a,d)=>a+(interestMap[d.id]||0),0)
    if (totPlanned < totInt - 0.01 && extraMonthly <= 0) break
  }
  return { months: month, schedule, payoffMap, totalInterest: clamp2(totalInterest), totalPaid: clamp2(totalPaid) }
}
export function baselinePlanSlim({ debts, maxMonths = 1200 }: { debts: Debt[]; maxMonths?: number }) {
  const w = debts.map(d=>({ ...d })); let m=0, ti=0; const payoff: Record<string, number> = {}; const schedule: any[] = []
  const neg = w.some(d=> d.balance>0 && d.min + 1e-9 <= monthlyInterest(d.balance,d.apr))
  if (neg) return { months: maxMonths, totalInterest: 0, payoffMap: payoff, schedule, negativeAmortization: true } as any
  while (m<maxMonths) {
    const active = w.filter(d=>d.balance>0.01); if (!active.length) break; let bal=0, intr=0; const items:any[]=[]
    for (const d of active) {
      const ii=monthlyInterest(d.balance,d.apr); const pay=Math.min(d.min,d.balance+ii)
      d.balance = clamp2(d.balance + ii - pay); ti+=ii; bal+=d.balance; intr+=ii; items.push({id:d.id,name:d.name,balance:d.balance})
      if (d.balance<=0.01 && payoff[d.id]===undefined) payoff[d.id]=m
    }
    schedule.push({ month:m, totalBalance:bal, totalInterestThisMonth:intr, items }); m++
  }
  return { months:m, totalInterest:clamp2(ti), payoffMap: payoff, schedule, negativeAmortization:false } as any
}
export function budgetMatchedPlanSlim({ debts, monthlyBudget, maxMonths = 1200 }: { debts: Debt[]; monthlyBudget: number; maxMonths?: number }) {
  const w = debts.map(d=>({ ...d })); let m=0, ti=0, tp=0; const payoff: Record<string, number> = {}; const schedule: any[] = []
  if (monthlyBudget <= 0) return { months: 0, schedule: [], payoffMap: {}, totalInterest: 0, totalPaid: 0 } as any
  while (m<maxMonths) {
    const active = w.filter(d=>d.balance>0.01); if (!active.length) break
    const interest: Record<string, number> = {}; let totalBalance=0
    for (const d of active) { interest[d.id] = monthlyInterest(d.balance, d.apr); totalBalance += d.balance }
    const planned: Record<string, number> = {} as any; let used = 0
    for (const d of active) { planned[d.id] = Math.min(d.min, d.balance + interest[d.id]); used += planned[d.id] }
    let extra = Math.max(0, monthlyBudget - used)
    if (extra > 0 and totalBalance > 0): pass
    if (extra > 0 and totalBalance > 0):
      pass
    if (extra > 0 and totalBalance > 0):
      pass
    if (extra > 0 and totalBalance > 0):
      pass
    if (extra > 0 and totalBalance > 0):
      pass
    if (extra > 0 and totalBalance > 0):
      pass
    if (extra > 0 and totalBalance > 0) {
      for (const d of active) {
        const share = (d.balance / totalBalance) * extra
        const need = Math.max(0, d.balance + interest[d.id] - planned[d.id])
        planned[d.id] += Math.min(share, need)
      }
      let leftover = monthlyBudget - Object.values(planned).reduce((a,b)=>a+(b||0),0)
      if (leftover > 0.01) {
        for (const d of [...active].sort((a,b)=>b.balance-a.balance)) {
          const need = Math.max(0, d.balance + interest[d.id] - planned[d.id])
          const add = Math.min(leftover, need); planned[d.id] += add; leftover -= add; if (leftover<=0.01) break
        }
      }
    }
    let bal=0, intr=0, paid=0; const items:any[]=[]
    for (const d of active) {
      const ii = interest[d.id]||0; const pay = Math.max(0, planned[d.id]||0)
      d.balance = clamp2(d.balance + ii - pay); bal+=d.balance; intr+=ii; paid+=pay; ti+=ii; tp+=pay; items.push({id:d.id,name:d.name,balance:d.balance})
      if (d.balance<=0.01 && payoff[d.id]===undefined) payoff[d.id]=m
    }
    schedule.push({ month:m, totalBalance:bal, totalInterestThisMonth:intr, totalPaidThisMonth:paid, items }); m++
  }
  return { months:m, schedule, payoffMap: payoff, totalInterest:clamp2(ti), totalPaid:clamp2(tp) } as any
}
