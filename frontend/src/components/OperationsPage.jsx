import { motion, useReducedMotion } from 'motion/react'
import Starfield from './Starfield'
import Moon from './Moon'
import Landscape from './Landscape'
import Navbar from './Navbar'
import '../styles/atmosphere.css'
import '../styles/pixel.css'
import '../styles/complaint.css'
import '../styles/archive.css'
import '../styles/operations.css'

// New shared shell only for pages 05 and 06. Previous pages are untouched.
export default function OperationsPage({ number, name, heading, accent, description, notice, children, live = false }) {
  const reduced = useReducedMotion()
  return (
    <main className="midnight-station pixel-home phase-four operations-page">
      <Starfield />
      <Moon />
      <Landscape />
      <Navbar />
      <section className="station-content">
        <motion.div className="station-intro" initial={reduced ? false : { opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.8 }}>
          <p className="station-eyebrow">{number} / {name}</p>
          <h1 className="station-heading">{heading}<br /><span>{accent}</span></h1>
          <p className="station-description">{description}</p>
        </motion.div>
        <motion.div className="ops-content" initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.6 }}>
          {children}
        </motion.div>
        <p className="station-demo-note">{live ? '✦ LIVE SUPPORTFLOW MODE' : '✦ LOCAL DEMONSTRATION MODE'}<br />{notice}</p>
      </section>
      <footer className="station-footer"><span>{number} / {name}</span><span>BUILT FOR HUMANS ✦</span></footer>
    </main>
  )
}
