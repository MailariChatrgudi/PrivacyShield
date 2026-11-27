import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import About from './pages/About.jsx'
import Breaches from './pages/Breaches.jsx'
import Check from './pages/Check.jsx'
import Requests from './pages/Requests.jsx'
import Scan from './pages/Scan.jsx'

export default function App() {
  return (
    <>
      <Navbar />
      <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
        Demo project: all breach data is synthetic.
      </p>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Check />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/breaches" element={<Breaches />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </main>
    </>
  )
}
