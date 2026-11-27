import { useEffect, useState } from 'react'

export default function Breaches() {
  const [breaches, setBreaches] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/breaches')
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then(setBreaches)
      .catch(() => setError('Could not load breaches. Check that Flask and MySQL are running.'))
  }, [])

  return (
    <section>
      <h1 className="text-2xl font-bold">Breaches in the local index</h1>
      {error && <p className="mt-4 text-red-700">{error}</p>}
      {!error && !breaches && <p className="mt-4 text-slate-500">Loading…</p>}
      <ul className="mt-4 space-y-3">
        {breaches?.map((b) => (
          <li key={b.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="font-semibold">{b.name}</h2>
              <span className="text-sm text-slate-500">
                {b.breach_date} · severity {b.severity}/5
              </span>
            </div>
            <p className="mt-1 text-slate-700">{b.description}</p>
            <p className="mt-2 text-sm text-slate-500">
              Leaked: {b.data_classes.split(',').join(', ')}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
