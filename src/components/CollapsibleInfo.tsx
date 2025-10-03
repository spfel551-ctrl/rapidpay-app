import React, { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

export function CollapsibleInfo(){
  const [open, setOpen] = useState(false)
  return (
    <section className="bg-white rounded-2xl shadow-sm border md:col-span-2">
      <button className="w-full flex items-center justify-between px-4 py-3" onClick={()=>setOpen(o=>!o)}>
        <h2 className="font-semibold">How This App Works</h2>
        {open ? <ChevronDown className="w-4 h-4"/> : <ChevronRight className="w-4 h-4"/>}
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-slate-600 space-y-2">
          <ol className="list-decimal pl-5 space-y-1">
            <li>Starts with a slim engine for instant load.</li>
            <li>Saves projects locally via <code>localStorage</code> (no server).</li>
            <li>Shows time & interest savings for motivation.</li>
          </ol>
        </div>
      )}
    </section>
  )
}
