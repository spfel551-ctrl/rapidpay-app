import React, { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

export function StrategyDefinitions(){
  const [open, setOpen] = useState(false)
  return (
    <section className="bg-white rounded-2xl shadow-sm border md:col-span-2">
      <button className="w-full flex items-center justify-between px-4 py-3" onClick={()=>setOpen(o=>!o)}>
        <h2 className="font-semibold">Strategy Definitions & Advantages</h2>
        {open ? <ChevronDown className="w-4 h-4"/> : <ChevronRight className="w-4 h-4"/>}
      </button>
      {open && (
        <div className="px-4 pb-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-2 pr-4">Strategy</th>
                <th className="py-2 pr-4">How it Works</th>
                <th className="py-2 pr-4">Best For</th>
                <th className="py-2">Advantages</th>
              </tr>
            </thead>
            <tbody className="align-top">
              <tr className="border-t">
                <td className="py-2 pr-4 font-medium">Avalanche</td>
                <td className="py-2 pr-4">Pay highest APR first, minimums on others.</td>
                <td className="py-2 pr-4">Minimizing total interest.</td>
                <td className="py-2">Mathematically optimal in dollars saved.</td>
              </tr>
              <tr className="border-t">
                <td className="py-2 pr-4 font-medium">Snowball</td>
                <td className="py-2 pr-4">Pay smallest balance first, then roll.</td>
                <td className="py-2 pr-4">Motivation via quick wins.</td>
                <td className="py-2">Easier to stick with; slightly more interest than Avalanche.</td>
              </tr>
              <tr className="border-t">
                <td className="py-2 pr-4 font-medium">Custom Priority</td>
                <td className="py-2 pr-4">You set priorities per debt.</td>
                <td className="py-2 pr-4">Special cases / personal preferences.</td>
                <td className="py-2">Flexible; blends behavioral/financial goals.</td>
              </tr>
              <tr className="border-t">
                <td className="py-2 pr-4 font-medium">Budget-Matched</td>
                <td className="py-2 pr-4">Same monthly dollars as optimized, distributed pro‑rata.</td>
                <td className="py-2 pr-4">Fair comparison of targeting vs just spending more.</td>
                <td className="py-2">Apples-to-apples time/interest comparison.</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
