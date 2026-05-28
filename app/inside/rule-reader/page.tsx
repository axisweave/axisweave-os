'use client'

import { useState } from 'react'

type RuleResult = {
  summary: string
  deadlines: string[]
  boothHeight: string[]
  rigging: string[]
  eac: string[]
  shipping: string[]
  costRelated: string[]
  riskFlags: string[]
  projectNotes: string[]
}

export default function RuleReaderPage() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<RuleResult | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleAnalyze() {
    if (!input.trim()) return

    setLoading(true)
    setResult(null)

    try {
      const res = await fetch('/api/ai/rule-reader/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: input,
        }),
      })

      const data = await res.json()

      if (data.result) {
        setResult(data.result)
      } else {
        alert(data.error || 'Failed to analyze rules.')
      }
    } catch (error) {
      console.error(error)
      alert('Something went wrong.')
    }

    setLoading(false)
  }

  return (
    <main className="min-h-screen bg-white text-slate-900 px-8 py-10">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-600">
            AXISWEAVE OS
          </p>

          <h1 className="mt-3 text-4xl font-semibold tracking-tight">
            Rule Reader Agent
          </h1>

          <p className="mt-4 max-w-3xl text-slate-600 leading-7">
            Paste official exhibitor manuals, Freeman service kit content,
            venue regulations, or organizer rules. The agent will extract
            deadlines, booth restrictions, rigging requirements, shipping
            notes, cost-related items, and execution risks for cross-border
            exhibition projects.
          </p>
        </div>

        {/* Main Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">
                Rule Source Text
              </h2>

              <div className="text-xs text-slate-400">
                Paste official content here
              </div>
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste Freeman rules, venue manual text, exhibitor guidelines..."
              className="w-full h-[600px] rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-900 outline-none focus:border-cyan-500 resize-none"
            />

            <button
              onClick={handleAnalyze}
              disabled={loading || !input.trim()}
              className="mt-5 w-full rounded-2xl bg-cyan-500 hover:bg-cyan-600 transition-colors text-white py-3 font-medium disabled:opacity-40"
            >
              {loading ? 'Analyzing Rules...' : 'Analyze Rules'}
            </button>
          </div>

          {/* Right */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm p-6 overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">
                Extracted Rule Report
              </h2>

              <div className="text-xs text-slate-400">
                AI-generated project summary
              </div>
            </div>

            {!result && (
              <div className="h-[600px] rounded-2xl border border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-sm">
                The structured rule report will appear here.
              </div>
            )}

            {result && (
              <div className="space-y-5">
                <Block
                  title="Executive Summary"
                  items={[result.summary]}
                />

                <Block
                  title="Deadlines & Key Dates"
                  items={result.deadlines}
                />

                <Block
                  title="Booth Height & Structure"
                  items={result.boothHeight}
                />

                <Block
                  title="Rigging & Hanging Sign"
                  items={result.rigging}
                />

                <Block
                  title="EAC & Labor Rules"
                  items={result.eac}
                />

                <Block
                  title="Shipping & Material Handling"
                  items={result.shipping}
                />

                <Block
                  title="Cost-related Items"
                  items={result.costRelated}
                />

                <Block
                  title="Risk Flags"
                  items={result.riskFlags}
                  highlight
                />

                <Block
                  title="Project Manager Notes"
                  items={result.projectNotes}
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

function Block({
  title,
  items,
  highlight,
}: {
  title: string
  items: string[]
  highlight?: boolean
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h3
        className={
          highlight
            ? 'text-amber-600 font-semibold'
            : 'text-cyan-700 font-semibold'
        }
      >
        {title}
      </h3>

      <ul className="mt-3 space-y-2 text-sm text-slate-700 leading-6">
        {items && items.length > 0 ? (
          items.map((item, index) => (
            <li key={index}>
              • {item}
            </li>
          ))
        ) : (
          <li className="text-slate-400">
            No specific information found.
          </li>
        )}
      </ul>
    </div>
  )
}