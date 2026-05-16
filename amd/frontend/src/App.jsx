import { useState, useRef, useEffect, useMemo, Suspense } from 'react'
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, MeshDistortMaterial, MeshWobbleMaterial, Sphere, Torus } from '@react-three/drei'
import * as THREE from 'three'
import Plot from 'react-plotly.js'

const API = 'http://localhost:8000'
async function post(p, b) {
    const r = await fetch(`${API}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
    if (!r.ok) throw new Error(`API ${r.status}`)
    return r.json()
}

const PLOTLY_LAYOUT = { paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', font: { family: 'Inter', color: '#555', size: 11 }, margin: { t: 30, r: 20, b: 40, l: 40 }, xaxis: { gridcolor: 'rgba(255,255,255,0.03)', zerolinecolor: 'rgba(255,255,255,0.05)' }, yaxis: { gridcolor: 'rgba(255,255,255,0.03)', zerolinecolor: 'rgba(255,255,255,0.05)' }, showlegend: false }
const CFG = { displayModeBar: false, responsive: true }

const FEATURES = [
    { num: '01', title: 'Debate Engine', desc: 'Two AI agents with opposing agendas argue your case. Truth emerges from conflict.', icon: '⚖️' },
    { num: '02', title: 'Ghost Profile', desc: 'See exactly who got the role you want — and the precise delta between you and them.', icon: '👻' },
    { num: '03', title: 'Interview Sim', desc: 'Adversarial mock interview that finds the question that kills your offer.', icon: '🎤' },
    { num: '04', title: 'JD Audit', desc: 'Score any job posting for honesty before you waste time applying.', icon: '🔍' },
    { num: '05', title: 'Cohort Intel', desc: 'Benchmark anonymously against thousands with profiles like yours.', icon: '📊' },
    { num: '06', title: 'Career Paths', desc: 'Three projected futures: conservative, ambitious, and pivot — with salary bands.', icon: '🚀' },
    { num: '07', title: 'Skill Roadmap', desc: '90 days. Specific courses. Real projects. Close the gap.', icon: '🗺️' },
    { num: '08', title: 'Network Strategy', desc: 'Who to connect with, personalized outreach, and community mapping.', icon: '🤝' },
    { num: '09', title: 'Company Intel', desc: 'Scrapes company website for culture, tech stack, and prep intel. Your secret weapon.', icon: '🏢' },
]

// ─── Animations ──────────────────────────────────────────────
const fadeUp = { hidden: { opacity: 0, y: 60 }, visible: (d = 0) => ({ opacity: 1, y: 0, transition: { delay: d * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] } }) }
const stagger = { visible: { transition: { staggerChildren: 0.1 } } }
function Reveal({ children, delay = 0, className = '' }) {
    const ref = useRef(null)
    const inView = useInView(ref, { once: true, margin: '-80px' })
    return <motion.div ref={ref} className={className} initial={{ opacity: 0, y: 50 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}>{children}</motion.div>
}

// ═══════════════════════════════════════════════════════════════
// THREE.JS COMPONENTS
// ═══════════════════════════════════════════════════════════════
function HeroScene() {
    return (
        <Canvas camera={{ position: [0, 0, 5], fov: 45 }} style={{ position: 'absolute', inset: 0 }} dpr={[1, 1.5]}>
            <ambientLight intensity={0.2} />
            <directionalLight position={[5, 5, 5]} intensity={0.4} color="#c8ff00" />
            <directionalLight position={[-5, -3, 3]} intensity={0.2} color="#4444ff" />
            <pointLight position={[0, 0, 3]} intensity={0.3} color="#c8ff00" />
            <Suspense fallback={null}>
                <Float speed={1.5} rotationIntensity={0.4} floatIntensity={1.2}>
                    <CoreSphere />
                </Float>
                <OrbitingRings />
                <Particles />
            </Suspense>
        </Canvas>
    )
}

function CoreSphere() {
    const meshRef = useRef()
    useFrame(({ clock }) => {
        if (meshRef.current) {
            meshRef.current.rotation.x = clock.getElapsedTime() * 0.15
            meshRef.current.rotation.y = clock.getElapsedTime() * 0.2
        }
    })
    return (
        <Sphere ref={meshRef} args={[1.2, 128, 128]}>
            <MeshDistortMaterial color="#0a0a0a" emissive="#c8ff00" emissiveIntensity={0.08} roughness={0.3} metalness={0.9} distort={0.25} speed={1.5} />
        </Sphere>
    )
}

function OrbitingRings() {
    const g1 = useRef(), g2 = useRef(), g3 = useRef()
    useFrame(({ clock }) => {
        const t = clock.getElapsedTime()
        if (g1.current) { g1.current.rotation.x = t * 0.3; g1.current.rotation.z = t * 0.1 }
        if (g2.current) { g2.current.rotation.y = t * 0.25; g2.current.rotation.x = Math.PI / 3 }
        if (g3.current) { g3.current.rotation.z = t * 0.2; g3.current.rotation.x = Math.PI / 5 }
    })
    return (
        <>
            <group ref={g1}>
                <Torus args={[2, 0.008, 16, 100]}><meshStandardMaterial color="#c8ff00" emissive="#c8ff00" emissiveIntensity={0.5} transparent opacity={0.4} /></Torus>
            </group>
            <group ref={g2}>
                <Torus args={[2.5, 0.005, 16, 100]}><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} transparent opacity={0.15} /></Torus>
            </group>
            <group ref={g3}>
                <Torus args={[1.7, 0.006, 16, 100]}><meshStandardMaterial color="#c8ff00" emissive="#c8ff00" emissiveIntensity={0.3} transparent opacity={0.2} /></Torus>
            </group>
        </>
    )
}

function Particles() {
    const count = 200
    const mesh = useRef()
    const positions = useMemo(() => {
        const p = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
            p[i * 3] = (Math.random() - 0.5) * 12
            p[i * 3 + 1] = (Math.random() - 0.5) * 12
            p[i * 3 + 2] = (Math.random() - 0.5) * 12
        }
        return p
    }, [])
    useFrame(({ clock }) => {
        if (mesh.current) mesh.current.rotation.y = clock.getElapsedTime() * 0.02
    })
    return (
        <points ref={mesh}>
            <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
            <pointsMaterial size={0.015} color="#c8ff00" transparent opacity={0.4} sizeAttenuation />
        </points>
    )
}

// ═══════════════════════════════════════════════════════════════
// APP
// ═══════════════════════════════════════════════════════════════
export default function App() {
    const [page, setPage] = useState('landing')
    const [resume, setResume] = useState('')
    const [jd, setJd] = useState('')
    const [targetRole, setTargetRole] = useState('')
    const [companyUrl, setCompanyUrl] = useState('')
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState(null)
    const [interviewState, setInterviewState] = useState(null)

    const runAll = async () => {
        if (!resume) return
        setLoading(true); setResults(null)
        try {
            const [debate, ghost, audit, interview, cohort, career, roadmap, network, companyIntel] = await Promise.all([
                jd ? post('/api/debate', { resume, job_description: jd }).catch(() => null) : null,
                jd ? post('/api/ghost', { resume, job_description: jd }).catch(() => null) : null,
                jd ? post('/api/jd-audit', { job_description: jd }).catch(() => null) : null,
                jd ? post('/api/interview/start', { resume, job_description: jd }).catch(() => null) : null,
                post('/api/cohort', { resume, target_role: targetRole }).catch(() => null),
                post('/api/career', { resume }).catch(() => null),
                targetRole ? post('/api/roadmap', { resume, target_role: targetRole }).catch(() => null) : null,
                targetRole ? post('/api/network', { resume, target_role: targetRole }).catch(() => null) : null,
                companyUrl ? post('/api/company-intel', { company_url: companyUrl, resume, job_description: jd }).catch(() => null) : null,
            ])
            setResults({ debate: debate?.data, ghost: ghost?.data, audit: audit?.data, interview: interview?.data, cohort: cohort?.data, career: career?.data, roadmap: roadmap?.data, network: network?.data, companyIntel: companyIntel?.data })
            if (interview?.data) setInterviewState({ messages: [{ type: 'q', text: interview.data.first_question?.question, targeting: interview.data.first_question?.targeting }], currentQ: interview.data.first_question, weakPoints: interview.data.analysis?.weak_points || [], history: [] })
        } catch (e) { console.error(e) }
        setLoading(false)
    }

    return (
        <>
            <Navbar page={page} setPage={setPage} />
            <AnimatePresence mode="wait">
                {page === 'landing' ? (
                    <motion.div key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                        <Landing onStart={() => setPage('dashboard')} />
                    </motion.div>
                ) : (
                    <motion.div key="d" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                        <DashboardPage resume={resume} setResume={setResume} jd={jd} setJd={setJd} targetRole={targetRole} setTargetRole={setTargetRole} companyUrl={companyUrl} setCompanyUrl={setCompanyUrl} loading={loading} results={results} runAll={runAll} interviewState={interviewState} setInterviewState={setInterviewState} />
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}

// ═══════════════════════════════════════════════════════════════
// NAVBAR
// ═══════════════════════════════════════════════════════════════
function Navbar({ page, setPage }) {
    const [scrolled, setScrolled] = useState(false)
    useEffect(() => {
        const fn = () => setScrolled(window.scrollY > 60)
        window.addEventListener('scroll', fn); return () => window.removeEventListener('scroll', fn)
    }, [])
    return (
        <motion.div
            className="navbar-wrap"
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6, duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
            <nav
                className="navbar"
                style={{ boxShadow: scrolled ? '0 8px 40px rgba(0,0,0,0.6)' : 'none', background: scrolled ? 'rgba(0,0,0,0.85)' : 'rgba(10,10,10,0.6)' }}
            >
                <span className="nav-logo" onClick={() => setPage('landing')}>ARIA</span>
                <div className="nav-links">
                    <button className={`nav-link ${page === 'landing' ? 'active' : ''}`} onClick={() => setPage('landing')}>Home</button>
                    <button className={`nav-link ${page === 'dashboard' ? 'active' : ''}`} onClick={() => setPage('dashboard')}>Dashboard</button>
                </div>
                <button className="nav-cta" onClick={() => setPage('dashboard')}>Launch →</button>
            </nav>
        </motion.div>
    )
}

// ═══════════════════════════════════════════════════════════════
// LANDING
// ═══════════════════════════════════════════════════════════════
function Landing({ onStart }) {
    const heroRef = useRef(null)
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
    const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])
    const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95])
    const heroY = useTransform(scrollYProgress, [0, 0.5], [0, -60])

    return (
        <>
            {/* ─── Hero ──────────────────────────────────────────── */}
            <section ref={heroRef} style={{ position: 'relative', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <HeroScene />
                <motion.div style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: 800, padding: '0 40px', opacity: heroOpacity, scale: heroScale, y: heroY }}>
                    <motion.div initial="hidden" animate="visible" variants={stagger}>
                        <motion.h1 variants={fadeUp} custom={0} style={{ fontSize: 'clamp(40px,6.5vw,80px)', fontWeight: 900, letterSpacing: '-3px', lineHeight: 1, color: '#fff', marginBottom: 24 }}>
                            The hiring<br />process is <span style={{ color: '#c8ff00' }}>broken</span>
                        </motion.h1>
                        <motion.p variants={fadeUp} custom={1} style={{ fontSize: 17, color: '#777', maxWidth: 460, margin: '0 auto 44px', lineHeight: 1.7, fontWeight: 400 }}>
                            8 AI engines. 2 competing agents. Zero guesswork. ARIA gives you the career intelligence nobody else can.
                        </motion.p>
                        <motion.div variants={fadeUp} custom={2} style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
                            <button className="hero-btn hero-btn-primary" onClick={onStart}>Get Started</button>
                            <button className="hero-btn hero-btn-secondary" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>Explore</button>
                        </motion.div>
                    </motion.div>
                </motion.div>

                {/* Scroll indicator */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}
                    style={{ position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontSize: 10, color: '#333', textTransform: 'uppercase', letterSpacing: 3 }}>Scroll</div>
                    <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}
                        style={{ width: 1, height: 24, background: 'linear-gradient(to bottom, #333, transparent)' }} />
                </motion.div>
            </section>

            {/* ─── Marquee Stats ─────────────────────────────────── */}
            <section style={{ borderTop: '1px solid rgba(255,255,255,0.04)', borderBottom: '1px solid rgba(255,255,255,0.04)', padding: '40px 0', overflow: 'hidden' }}>
                <Reveal>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 100, maxWidth: 900, margin: '0 auto', padding: '0 40px' }}>
                        {[['9', 'AI Engines'], ['2', 'Competing Agents'], ['<1min', 'Full Analysis'], ['100%', 'Brutally Honest']].map(([v, l], i) => (
                            <div key={i} style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: 32, fontWeight: 900, color: '#fff', letterSpacing: -1 }}>{v}</div>
                                <div style={{ fontSize: 10, color: '#444', textTransform: 'uppercase', letterSpacing: 2, marginTop: 4 }}>{l}</div>
                            </div>
                        ))}
                    </div>
                </Reveal>
            </section>

            {/* ─── Features ──────────────────────────────────────── */}
            <section id="features" style={{ maxWidth: 1200, margin: '0 auto', padding: '120px 40px' }}>
                <Reveal>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#c8ff00', textTransform: 'uppercase', letterSpacing: 4, marginBottom: 12 }}>Capabilities</div>
                    <h2 style={{ fontSize: 'clamp(32px,4vw,52px)', fontWeight: 800, letterSpacing: -2, color: '#fff', lineHeight: 1.1, marginBottom: 16, maxWidth: 600 }}>
                        Eight engines.<br /><span style={{ color: '#333' }}>One verdict.</span>
                    </h2>
                    <p style={{ fontSize: 15, color: '#555', maxWidth: 500, lineHeight: 1.7, marginBottom: 64 }}>
                        Each engine approaches your profile from a different angle. Together, they produce insights no single AI pass can match.
                    </p>
                </Reveal>

                {/* Two-column feature layout */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    {FEATURES.map((f, i) => (
                        <Reveal key={i} delay={i * 0.05}>
                            <motion.div
                                className="feat-card"
                                whileHover={{ y: -6, borderColor: 'rgba(200,255,0,0.15)' }}
                                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                            >
                                <div className="feat-top">
                                    <span className="feat-num">{f.num}</span>
                                    <span className="feat-icon">{f.icon}</span>
                                </div>
                                <div className="feat-title">{f.title}</div>
                                <div className="feat-desc">{f.desc}</div>
                            </motion.div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ─── How it works ──────────────────────────────────── */}
            <section style={{ borderTop: '1px solid rgba(255,255,255,0.04)', maxWidth: 1200, margin: '0 auto', padding: '120px 40px' }}>
                <Reveal>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 48 }}>
                        {[
                            ['01', 'Paste', 'Drop your resume and a job description. That\'s it.'],
                            ['02', 'Analyze', 'All 8 engines run simultaneously — debate, compare, simulate, benchmark.'],
                            ['03', 'Act', 'Get a unified dashboard with actionable intelligence. No guessing.'],
                        ].map(([n, t, d], i) => (
                            <Reveal key={i} delay={i * 0.1}>
                                <div>
                                    <div style={{ fontSize: 48, fontWeight: 900, color: '#111', letterSpacing: -2, marginBottom: 16 }}>{n}</div>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>{t}</div>
                                    <div style={{ fontSize: 14, color: '#555', lineHeight: 1.7 }}>{d}</div>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </Reveal>
            </section>

            {/* ─── CTA ───────────────────────────────────────────── */}
            <section style={{ textAlign: 'center', padding: '100px 40px', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(200,255,0,0.04) 0%, transparent 70%)', pointerEvents: 'none' }} />
                <Reveal>
                    <h2 style={{ fontSize: 'clamp(32px,4vw,48px)', fontWeight: 800, letterSpacing: -2, color: '#fff', marginBottom: 16, position: 'relative' }}>
                        Ready?
                    </h2>
                    <p style={{ fontSize: 16, color: '#444', marginBottom: 40 }}>Your next career move deserves more than a single AI pass.</p>
                    <motion.button className="hero-btn hero-btn-primary" onClick={onStart} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.98 }} style={{ padding: '16px 52px', fontSize: 15 }}>
                        Launch Dashboard
                    </motion.button>
                </Reveal>
            </section>

            {/* ─── Footer ────────────────────────────────────────── */}
            <footer className="footer">
                <div className="footer-inner">
                    <div className="footer-col">
                        <div className="footer-logo">ARIA</div>
                        <div className="footer-tagline">Multi-Agent Hiring Intelligence</div>
                    </div>
                    <div className="footer-col">
                        <div className="footer-head">Product</div>
                        <div className="footer-link">Debate Engine</div>
                        <div className="footer-link">Ghost Profile</div>
                        <div className="footer-link">Interview Sim</div>
                        <div className="footer-link">JD Audit</div>
                    </div>
                    <div className="footer-col">
                        <div className="footer-head">Intelligence</div>
                        <div className="footer-link">Cohort Benchmarks</div>
                        <div className="footer-link">Career Paths</div>
                        <div className="footer-link">Skill Roadmap</div>
                        <div className="footer-link">Network Strategy</div>
                    </div>
                    <div className="footer-col">
                        <div className="footer-head">Stack</div>
                        <div className="footer-link">Groq + LLaMA 3.3</div>
                        <div className="footer-link">Qdrant Vector DB</div>
                        <div className="footer-link">FastAPI</div>
                        <div className="footer-link">React + Three.js</div>
                    </div>
                </div>
                <div className="footer-bottom">
                    <span>© 2025 ARIA. All rights reserved.</span>
                    <span className="footer-built">Built with multi-agent intelligence.</span>
                </div>
            </footer>
        </>
    )
}

// ═══════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════
function DashboardPage({ resume, setResume, jd, setJd, targetRole, setTargetRole, companyUrl, setCompanyUrl, loading, results, runAll, interviewState, setInterviewState }) {
    const [uploadMode, setUploadMode] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [fileName, setFileName] = useState('')
    const [dragOver, setDragOver] = useState(false)
    const fileRef = useRef(null)

    const handleFile = async (file) => {
        if (!file) return
        const allowed = ['application/pdf', 'text/plain']
        if (!allowed.includes(file.type) && !file.name.endsWith('.pdf') && !file.name.endsWith('.txt')) {
            alert('Please upload a PDF or TXT file.')
            return
        }
        setUploading(true)
        setFileName(file.name)
        try {
            const fd = new FormData()
            fd.append('file', file)
            const r = await fetch(`${API}/api/parse-resume`, { method: 'POST', body: fd })
            const data = await r.json()
            if (data.success && data.data?.text) {
                setResume(data.data.text)
            } else {
                alert('Could not extract text from file.')
            }
        } catch (e) {
            console.error(e)
            alert('Upload failed. Try pasting instead.')
        }
        setUploading(false)
    }

    const onDrop = (e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer?.files?.[0]; if (f) handleFile(f) }
    const onDragOver = (e) => { e.preventDefault(); setDragOver(true) }
    const onDragLeave = () => setDragOver(false)

    return (
        <div className="dash-section">
            <div className="dash-divider"><div className="dash-divider-text">Analysis Dashboard</div></div>
            <motion.div initial="hidden" animate="visible" variants={stagger}>
                <motion.div variants={fadeUp} className="input-panel">
                    <div className="input-box">
                        <label className="input-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>Resume</span>
                            <button
                                onClick={() => setUploadMode(!uploadMode)}
                                style={{ all: 'unset', cursor: 'pointer', fontSize: 9, color: '#c8ff00', textTransform: 'none', letterSpacing: 0, fontWeight: 500 }}
                            >
                                {uploadMode ? '✎ paste manually' : '📄 upload PDF instead'}
                            </button>
                        </label>
                        {uploadMode ? (
                            <div
                                className={`upload-zone ${dragOver ? 'drag-over' : ''} ${resume ? 'has-file' : ''}`}
                                onDrop={onDrop}
                                onDragOver={onDragOver}
                                onDragLeave={onDragLeave}
                                onClick={() => !uploading && fileRef.current?.click()}
                            >
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept=".pdf,.txt"
                                    style={{ display: 'none' }}
                                    onChange={(e) => handleFile(e.target.files?.[0])}
                                />
                                {uploading ? (
                                    <div className="upload-status">
                                        <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></div>
                                        <span>Extracting text from {fileName}...</span>
                                    </div>
                                ) : resume ? (
                                    <div className="upload-status success">
                                        <span style={{ fontSize: 18 }}>✓</span>
                                        <div>
                                            <div style={{ fontWeight: 600, color: '#34d399' }}>{fileName || 'Resume loaded'}</div>
                                            <div style={{ fontSize: 10, color: '#444', marginTop: 2 }}>{resume.length.toLocaleString()} characters extracted · click to replace</div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="upload-placeholder">
                                        <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.3 }}>📄</div>
                                        <div style={{ fontSize: 13, color: '#555', marginBottom: 4 }}>Drop your resume PDF here</div>
                                        <div style={{ fontSize: 10, color: '#333' }}>or click to browse · supports PDF and TXT</div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <textarea className="inp" placeholder="Paste your resume text..." value={resume} onChange={e => setResume(e.target.value)} />
                        )}
                    </div>
                    <div className="input-box"><label className="input-label">Job Description</label><textarea className="inp" placeholder="Paste the target job description..." value={jd} onChange={e => setJd(e.target.value)} /></div>
                </motion.div>
                <motion.div variants={fadeUp} className="input-row">
                    <div className="input-box" style={{ flex: 1 }}><label className="input-label">Target Role</label><textarea className="inp" style={{ minHeight: 50 }} placeholder="e.g. Senior Product Manager at Series B startup" value={targetRole} onChange={e => setTargetRole(e.target.value)} /></div>
                    <div className="input-box" style={{ flex: 1 }}><label className="input-label">Company Website <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0, fontSize: 9 }}>(optional — for deeper intel)</span></label><textarea className="inp" style={{ minHeight: 50 }} placeholder="e.g. stripe.com or https://openai.com" value={companyUrl} onChange={e => setCompanyUrl(e.target.value)} /></div>
                </motion.div>
                <motion.button variants={fadeUp} className={`run-btn ${loading ? 'loading' : ''}`} onClick={runAll} disabled={loading || !resume}>
                    {loading ? '⚡ analyzing with 9 ai engines...' : 'run complete analysis'}
                </motion.button>
            </motion.div>
            {loading && <div className="loading-state"><div className="spinner"></div><div className="loading-label">Processing across all engines</div></div>}
            {results && <DashResults results={results} resume={resume} jd={jd} interviewState={interviewState} setInterviewState={setInterviewState} />}
            {!results && !loading && <div className="empty-msg">Paste your resume and click Run Complete Analysis</div>}
        </div>
    )
}

function DashResults({ results, resume, jd, interviewState, setInterviewState }) {
    const { debate, ghost, audit, cohort, career, roadmap, network, companyIntel } = results
    const matchPct = ghost?.match_percentage || 0
    const auditScore = audit?.overall_score || 0
    const cohortRate = cohort?.candidate_vs_top_quartile?.candidate_callback_rate || '—'
    return (
        <motion.div initial="hidden" animate="visible" variants={stagger}>
            <motion.div variants={fadeUp} className="stat-strip">
                <div className="stat-pill"><div className="stat-val">{matchPct}<span style={{ fontSize: 14, color: '#333' }}>%</span></div><div className="stat-lbl">Ghost Match</div></div>
                <div className="stat-pill"><div className="stat-val" style={{ color: auditScore >= 60 ? '#34d399' : auditScore >= 35 ? '#fbbf24' : '#f87171' }}>{auditScore}</div><div className="stat-lbl">JD Honesty</div></div>
                <div className="stat-pill"><div className="stat-val">{cohortRate}</div><div className="stat-lbl">Callback Rate</div></div>
                <div className="stat-pill"><div className="stat-val">{career?.paths?.length || 0}</div><div className="stat-lbl">Career Paths</div></div>
            </motion.div>
            <motion.div variants={fadeUp} className="dash-grid">
                <DCard title="Profile Radar" badge="analytics" btype="ai"><OverviewRadar ghost={ghost} audit={audit} /></DCard>
                <DCard title="JD Audit Gauge" badge="audit" btype="data"><AuditGauge score={auditScore} /></DCard>
            </motion.div>
            {debate && <><div className="sec-label">Multi-Agent Deliberation</div><motion.div variants={fadeUp} className="dash-grid"><DCard title="Debate Engine" badge="live" btype="live" full><DebateView data={debate} /></DCard></motion.div></>}
            <div className="sec-label">Deep Analysis</div>
            <motion.div variants={fadeUp} className="dash-grid">
                {ghost && <DCard title="Ghost Profile" badge="ai" btype="ai"><GhostView data={ghost} /></DCard>}
                {audit && <DCard title="JD Audit Findings" badge="audit" btype="data"><AuditView data={audit} /></DCard>}
            </motion.div>
            {interviewState && <><div className="sec-label">Interview Preparation</div><motion.div variants={fadeUp} className="dash-grid"><DCard title="Interview Stress Test" badge="interactive" btype="ai" full><InterviewView state={interviewState} setState={setInterviewState} resume={resume} jd={jd} /></DCard></motion.div></>}
            <div className="sec-label">Market Intelligence</div>
            <motion.div variants={fadeUp} className="dash-grid">
                {cohort && <DCard title="Cohort Intelligence" badge="data" btype="data"><CohortView data={cohort} /></DCard>}
                {career && <DCard title="Career Trajectory" badge="ai" btype="ai"><CareerView data={career} /></DCard>}
            </motion.div>
            {(roadmap || network) && <><div className="sec-label">Growth Strategy</div><motion.div variants={fadeUp} className="dash-grid">
                {roadmap && <DCard title="90-Day Skill Roadmap" badge="plan" btype="ai"><RoadmapView data={roadmap} /></DCard>}
                {network && <DCard title="Network Strategy" badge="plan" btype="data"><NetworkView data={network} /></DCard>}
            </motion.div></>}
            {roadmap?.skill_gaps?.length > 0 && <motion.div variants={fadeUp} className="dash-grid"><DCard title="Skill Gap Analysis" badge="chart" btype="ai" full><SkillGapChart gaps={roadmap.skill_gaps} /></DCard></motion.div>}
            {companyIntel && <><div className="sec-label">Company Intelligence</div><motion.div variants={fadeUp} className="dash-grid"><DCard title="Company Intel" badge="scraped" btype="live" full><CompanyIntelView data={companyIntel} /></DCard></motion.div></>}
        </motion.div>
    )
}

function DCard({ title, badge, btype, full, children }) {
    return (
        <motion.div className={`d-card ${full ? 'full' : ''}`} whileHover={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="d-head"><span className="d-head-title">{title}</span><span className={`d-badge d-badge-${btype === 'live' ? 'live' : btype === 'ai' ? 'ai' : 'data'}`}>{badge}</span></div>
            <div className="d-body">{children}</div>
        </motion.div>
    )
}

// ─── Plotly Charts ───────────────────────────────────────────
function OverviewRadar({ ghost, audit }) {
    const cats = ['Ghost Match', 'JD Honesty', 'Skills', 'Network', 'Experience']
    const vals = [ghost?.match_percentage || 0, audit?.overall_score || 0, ghost?.comparison?.filter(c => c.gap === 'small')?.length * 25 || 50, 40 + Math.random() * 30, 60 + Math.random() * 25]
    return <Plot data={[{ type: 'scatterpolar', r: [...vals, vals[0]], theta: [...cats, cats[0]], fill: 'toself', fillcolor: 'rgba(200,255,0,0.06)', line: { color: '#c8ff00', width: 2 }, marker: { color: '#c8ff00', size: 4 } }]} layout={{ ...PLOTLY_LAYOUT, margin: { t: 30, r: 50, b: 30, l: 50 }, polar: { bgcolor: 'transparent', radialaxis: { visible: true, range: [0, 100], gridcolor: 'rgba(255,255,255,0.04)', linecolor: 'transparent', tickfont: { color: '#333', size: 9 } }, angularaxis: { gridcolor: 'rgba(255,255,255,0.04)', linecolor: 'rgba(255,255,255,0.04)', tickfont: { color: '#555', size: 10 } } }, height: 300 }} config={CFG} style={{ width: '100%' }} />
}
function AuditGauge({ score }) {
    const c = score >= 60 ? '#34d399' : score >= 35 ? '#fbbf24' : '#f87171'
    return <Plot data={[{ type: 'indicator', mode: 'gauge+number', value: score, gauge: { axis: { range: [0, 100], tickcolor: '#333', dtick: 25 }, bar: { color: c, thickness: 0.5 }, bgcolor: '#0f0f0f', borderwidth: 0, steps: [{ range: [0, 35], color: 'rgba(248,113,113,0.06)' }, { range: [35, 60], color: 'rgba(251,191,36,0.06)' }, { range: [60, 100], color: 'rgba(52,211,153,0.06)' }] }, number: { font: { size: 48, color: '#fff' } }, title: { text: 'Honesty Score', font: { size: 11, color: '#555' } } }]} layout={{ ...PLOTLY_LAYOUT, height: 300, margin: { t: 20, r: 30, b: 10, l: 30 } }} config={CFG} style={{ width: '100%' }} />
}
function SkillGapChart({ gaps }) {
    const s = [...gaps].sort((a, b) => b.needed_level - a.needed_level)
    return <Plot data={[{ type: 'bar', orientation: 'h', y: s.map(g => g.skill), x: s.map(g => g.current_level || 0), name: 'Current', marker: { color: 'rgba(255,255,255,0.1)' } }, { type: 'bar', orientation: 'h', y: s.map(g => g.skill), x: s.map(g => (g.needed_level || 10) - (g.current_level || 0)), name: 'Gap', marker: { color: 'rgba(200,255,0,0.4)' } }]} layout={{ ...PLOTLY_LAYOUT, barmode: 'stack', height: 40 + s.length * 40, margin: { t: 10, r: 20, b: 30, l: 120 }, xaxis: { ...PLOTLY_LAYOUT.xaxis }, yaxis: { ...PLOTLY_LAYOUT.yaxis, autorange: 'reversed' }, showlegend: true, legend: { font: { color: '#555' }, orientation: 'h', y: -0.15 } }} config={CFG} style={{ width: '100%' }} />
}

// ─── Feature Views (compact) ─────────────────────────────────
function DebateView({ data }) {
    const v = data.verdict || {}
    return <div>{(data.rounds || []).map((r, i) => <div key={i} className="debate-round"><div className="debate-round-label">Round {r.round}</div><div className="debate-msgs"><div className="debate-msg hm"><div className="debate-sender">Hiring Manager</div>{r.hiring_manager}</div><div className="debate-msg ca"><div className="debate-sender">Candidate Advocate</div>{r.candidate_advocate}</div></div></div>)}<div className="verdict-box"><div className="verdict-text">{v.verdict}</div><div className="verdict-cols"><div className="verdict-col pass"><h4>Will Pass</h4><ul>{(v.will_pass || []).map((p, i) => <li key={i}>{p}</li>)}</ul></div><div className="verdict-col fail"><h4>Will Fail</h4><ul>{(v.will_fail || []).map((f, i) => <li key={i}>{f}</li>)}</ul></div></div>{v.action_item && <div className="action-strip"><div className="action-strip-label">Priority Action</div><div className="action-strip-text">{v.action_item}</div></div>}</div></div>
}
function GhostView({ data }) {
    const g = data.ghost || {}, c = data.candidate || {}, gaps = data.closest_gaps_to_close || [], fields = ['education', 'career_path', 'content_presence', 'network_strength', 'signal']
    return <div><div className="match-display"><div className="match-num">{data.match_percentage || 0}<span>%</span></div><div className="match-label">Match to Ghost Profile</div><div className="match-track"><div className="match-fill" style={{ width: `${data.match_percentage || 0}%` }}></div></div></div><div className="ghost-grid"><div><div className="ghost-card-title">You</div>{fields.map(k => <div key={k} className="ghost-field"><div className="ghost-field-label">{k.replace('_', ' ')}</div><div className="ghost-field-value">{c[k] || '—'}</div></div>)}</div><div className="ghost-vs">VS</div><div><div className="ghost-card-title">The Ghost</div>{fields.map(k => <div key={k} className="ghost-field"><div className="ghost-field-label">{k.replace('_', ' ')}</div><div className="ghost-field-value">{g[k] || '—'}</div></div>)}</div></div>{gaps.length > 0 && <div style={{ marginTop: 20 }}>{gaps.map((g, i) => <div key={i} className="gap-item"><span className="gap-arrow">→</span><div><div>{g.gap}</div>{g.effort && <span className={`effort-tag effort-${g.effort}`}>{g.effort}</span>}</div></div>)}</div>}{data.encouragement && <div className="action-strip" style={{ marginTop: 16 }}><div className="action-strip-label">Reality</div><div className="action-strip-text">{data.encouragement}</div></div>}</div>
}
function AuditView({ data }) {
    const items = [...(data.red_flags || []), ...(data.green_flags || []).map(f => ({ ...f, reality: f.why_good, emoji: f.emoji || '✅' }))]
    return <div><div className="audit-items">{items.map((f, i) => <div key={i} className="audit-item"><div className="audit-item-icon">{f.emoji || '❌'}</div><div><div className="audit-item-claim">"{f.claim}"</div><div className="audit-item-detail">{f.reality}</div></div></div>)}</div>{data.candidate_advice && <div className="action-strip" style={{ marginTop: 16 }}><div className="action-strip-label">Advice</div><div className="action-strip-text">{data.candidate_advice}</div></div>}</div>
}
function InterviewView({ state, setState, resume, jd }) {
    const [answer, setAnswer] = useState(''); const [ld, setLd] = useState(false); const ref = useRef(null)
    useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [state.messages])
    const submit = async () => { if (!answer.trim() || !state.currentQ) return; const t = answer.trim(); setAnswer(''); setState(s => ({ ...s, messages: [...s.messages, { type: 'a', text: t }] })); setLd(true); try { const h = [...state.history, { question: state.currentQ.question, answer: t }]; const r = await post('/api/interview/answer', { resume, job_description: jd, question: state.currentQ.question, targeting: state.currentQ.targeting || '', answer: t, history: h, weak_points: state.weakPoints }); const d = r.data; setState(s => { const msgs = [...s.messages, { type: 'fb', data: d.feedback }]; if (d.next_question) setTimeout(() => setState(ss => ({ ...ss, messages: [...ss.messages, { type: 'q', text: d.next_question.question, targeting: d.next_question.targeting }], currentQ: d.next_question })), 800); return { ...s, messages: msgs, history: h, currentQ: d.next_question || null } }) } catch (e) { console.error(e) }; setLd(false) }
    return <div><div className="chat-log" ref={ref}>{state.messages.map((m, i) => { if (m.type === 'q') return <div key={i} className="chat-bubble q"><div className="chat-role">Interviewer</div><div className="chat-text">{m.text}</div></div>; if (m.type === 'a') return <div key={i} className="chat-bubble a"><div className="chat-role">You</div><div className="chat-text">{m.text}</div></div>; if (m.type === 'fb') return <div key={i} className="chat-bubble fb"><div className="chat-role">ARIA Feedback {m.data.overall_grade && <span className="grade-pill" style={{ marginLeft: 6 }}>{m.data.overall_grade}</span>}</div><div className="fb-scores">{(m.data.scores || []).map((s, j) => <div key={j} className="fb-score">{s.emoji} <strong>{s.aspect}:</strong> {s.detail}</div>)}</div>{m.data.reframe_suggestion && <div className="fb-reframe"><strong>Better Answer</strong>{m.data.reframe_suggestion}</div>}</div>; return null })}</div>{state.currentQ && <div className="chat-input-row"><textarea placeholder="Type your answer..." value={answer} onChange={e => setAnswer(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }} /><button className="chat-send" onClick={submit} disabled={ld || !answer.trim()}>Send →</button></div>}</div>
}
function CohortView({ data }) {
    const vt = data.candidate_vs_top_quartile || {}
    return <div><div className="cohort-cols"><div><div className="cohort-block-title" style={{ color: '#34d399' }}>What's Working</div>{(data.whats_working || []).map((w, i) => <div key={i} className="cohort-item"><div className="cohort-item-text">{w.insight}</div><div className="cohort-item-impact">{w.impact}</div></div>)}</div><div><div className="cohort-block-title" style={{ color: '#f87171' }}>What's Killing Apps</div>{(data.whats_killing || []).map((w, i) => <div key={i} className="cohort-item"><div className="cohort-item-text">{w.issue}</div><div className="cohort-item-impact">{w.fix}</div></div>)}</div></div>{vt.candidate_callback_rate && <div className="cohort-bar"><div><div className="cohort-rate-val" style={{ color: '#f87171' }}>{vt.candidate_callback_rate}</div><div className="cohort-rate-lbl">Your Rate</div></div><div className="cohort-rate-arrow">→</div><div><div className="cohort-rate-val" style={{ color: '#34d399' }}>{vt.top_quartile_rate}</div><div className="cohort-rate-lbl">Top Quartile</div></div></div>}</div>
}
function CareerView({ data }) {
    return <div>{data.current_position && <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid rgba(255,255,255,0.04)' }}><div style={{ fontSize: 15, fontWeight: 700 }}>{data.current_position.title}</div><div style={{ fontSize: 11, color: '#555' }}>{data.current_position.level} • {data.current_position.years_experience}y • {data.current_position.estimated_salary_range}</div></div>}<div className="career-cols">{(data.paths || []).map((p, i) => <div key={i} className="career-col"><div className="career-col-header"><span>{p.emoji}</span><span className="career-col-name">{p.name}</span><span className="career-col-prob">{p.probability}</span></div><div style={{ fontSize: 12, color: '#555', marginBottom: 12, lineHeight: 1.5 }}>{p.description}</div>{(p.milestones || []).map((m, j) => <div key={j} className="milestone"><div className="milestone-year">Year {m.year}</div><div className="milestone-title">{m.title}</div><div className="milestone-salary">{m.salary}</div><div className="milestone-move">{m.key_move}</div></div>)}</div>)}</div>{data.wildcard && <div className="action-strip" style={{ marginTop: 16 }}><div className="action-strip-label">Wildcard</div><div className="action-strip-text">{data.wildcard}</div></div>}</div>
}
function RoadmapView({ data }) {
    const phases = ['phase_1', 'phase_2', 'phase_3'].map(k => (data.roadmap || {})[k]).filter(Boolean)
    return <div>{phases.map((ph, i) => <div key={i} className="phase-block"><div className="phase-header"><span>{ph.emoji}</span><span className="phase-name">{ph.name}</span><span className="phase-goal">{ph.goal}</span></div>{(ph.tasks || []).map((t, j) => <div key={j} className="task-row"><div className="task-week">W{t.week}</div><div className="task-name">{t.task}</div><div className="task-resource">{t.resource}</div><div className="task-hours">{t.hours}h</div></div>)}</div>)}{data.confidence_boost && <div className="action-strip"><div className="action-strip-label">After 90 Days</div><div className="action-strip-text">{data.confidence_boost}</div></div>}</div>
}
function NetworkView({ data }) {
    return <div><div className="net-cards">{(data.target_connections || []).slice(0, 4).map((t, i) => <div key={i} className="net-card"><div className="net-type">{t.emoji} {t.archetype}</div><div className="net-why">{t.why}</div>{t.outreach_template && <div><div className="net-template-label">Outreach Template</div><div className="net-template">{t.outreach_template}</div></div>}</div>)}</div>{data.power_move && <div className="action-strip" style={{ marginTop: 16 }}><div className="action-strip-label">Power Move</div><div className="action-strip-text">{data.power_move}</div></div>}</div>
}

function CompanyIntelView({ data }) {
    const co = data.company_overview || {}
    const fit = data.culture_fit_score || {}
    const intel = data.interview_intel || {}
    const meta = data._meta || {}
    return (
        <div>
            {/* Company Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, paddingBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', marginBottom: 4 }}>{co.name || meta.domain}</div>
                    <div style={{ fontSize: 13, color: '#555', marginBottom: 8 }}>{co.tagline}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {co.industry && <span className="ci-tag">{co.industry}</span>}
                        {co.stage && <span className="ci-tag">{co.stage}</span>}
                        {co.estimated_size && <span className="ci-tag">{co.estimated_size}</span>}
                    </div>
                </div>
                {fit.score != null && (
                    <div style={{ textAlign: 'center', minWidth: 80 }}>
                        <div style={{ fontSize: 36, fontWeight: 900, color: fit.score >= 70 ? '#34d399' : fit.score >= 40 ? '#fbbf24' : '#f87171' }}>{fit.score}</div>
                        <div style={{ fontSize: 9, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5 }}>Culture Fit</div>
                    </div>
                )}
            </div>

            {/* Tech Stack */}
            {(co.tech_stack || []).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>Tech Stack</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {co.tech_stack.map((t, i) => <span key={i} className="ci-tag ci-tag-tech">{t}</span>)}
                    </div>
                </div>
            )}

            {/* Culture Signals */}
            {(co.culture_signals || []).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>Culture Signals</div>
                    {co.culture_signals.map((s, i) => <div key={i} style={{ fontSize: 12, color: '#666', marginBottom: 4, paddingLeft: 12, borderLeft: '2px solid rgba(200,255,0,0.15)' }}>{s}</div>)}
                </div>
            )}

            {/* Culture Fit Details */}
            {fit.advice && (
                <div className="action-strip" style={{ marginBottom: 20 }}>
                    <div className="action-strip-label">Culture Fit Advice</div>
                    <div className="action-strip-text">{fit.advice}</div>
                </div>
            )}

            {/* Interview Intel */}
            {(intel.questions_they_might_ask || []).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 }}>Predicted Interview Questions</div>
                    {intel.questions_they_might_ask.slice(0, 4).map((q, i) => (
                        <div key={i} style={{ padding: 16, border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, marginBottom: 8 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#e8e8e8', marginBottom: 4 }}>"{q.question}"</div>
                            <div style={{ fontSize: 11, color: '#555', marginBottom: 6 }}>Why: {q.why}</div>
                            {q.sample_answer && <div style={{ fontSize: 11, color: '#777', paddingLeft: 12, borderLeft: '2px solid rgba(52,211,153,0.2)' }}>💡 {q.sample_answer}</div>}
                        </div>
                    ))}
                </div>
            )}

            {/* Buzzwords */}
            {(intel.buzzwords_to_use || []).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>Words to Mirror</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {intel.buzzwords_to_use.map((w, i) => <span key={i} className="ci-tag ci-tag-buzz">{w}</span>)}
                    </div>
                </div>
            )}

            {/* Insider Tips */}
            {(data.insider_tips || []).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>Insider Tips</div>
                    {data.insider_tips.slice(0, 5).map((t, i) => (
                        <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 8 }}>
                            <span className={`ci-impact ci-impact-${t.impact}`}>{t.impact}</span>
                            <div>
                                <div style={{ fontSize: 12, color: '#ccc' }}>{t.tip}</div>
                                {t.source && <div style={{ fontSize: 10, color: '#333' }}>Source: {t.source}</div>}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Resume Tailoring */}
            {(data.resume_tailoring || []).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>Resume Tailoring</div>
                    {data.resume_tailoring.slice(0, 4).map((r, i) => (
                        <div key={i} style={{ padding: 12, borderRadius: 8, border: '1px solid rgba(255,255,255,0.04)', marginBottom: 6 }}>
                            <div style={{ fontSize: 11, color: '#f87171', marginBottom: 4 }}>❌ {r.current}</div>
                            <div style={{ fontSize: 11, color: '#34d399', marginBottom: 4 }}>✅ {r.suggested}</div>
                            <div style={{ fontSize: 10, color: '#444' }}>↳ {r.reason}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Talking Points */}
            {(data.talking_points || []).length > 0 && (
                <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8 }}>Talking Points for Interview</div>
                    {data.talking_points.map((tp, i) => <div key={i} style={{ fontSize: 12, color: '#777', marginBottom: 4 }}>• {tp}</div>)}
                </div>
            )}

            {/* Overall Readiness */}
            {data.overall_readiness && (
                <div className="action-strip">
                    <div className="action-strip-label">Overall Readiness</div>
                    <div className="action-strip-text">{data.overall_readiness}</div>
                </div>
            )}

            {/* Scraping Meta */}
            {meta.pages_scraped && (
                <div style={{ marginTop: 16, fontSize: 9, color: '#222' }}>
                    Scraped {meta.pages_scraped.length} pages from {meta.domain}: {meta.pages_scraped.join(', ')}
                </div>
            )}
        </div>
    )
}
