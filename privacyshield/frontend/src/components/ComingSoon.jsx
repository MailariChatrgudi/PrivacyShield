export default function ComingSoon({ title, day, children }) {
  return (
    <section>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-slate-600">{children}</p>
      <p className="mt-6 rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500">
        Coming on Day {day}
      </p>
    </section>
  )
}
