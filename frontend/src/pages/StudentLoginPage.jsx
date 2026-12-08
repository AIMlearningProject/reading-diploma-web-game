import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import InkFilter from '../components/ink/InkFilter'
import './StudentLoginPage.css'
import homeBG from '../assets/HomeBG1.jpg'
import SiteLogo from '../components/SiteLogo'
import { fetchLogin } from '../services/api'

// Seeded accounts for the public test period (db/seeds/01_test_data.js). When it
// ends, remove this list and the .student-login-test-card block below.
const TEST_TEACHER = 'teacher'
const TEST_ACCOUNTS = [
    { name: 'student', password: 'student', note: 'Uusi pelaaja, kaikki tasot aloittamatta.' },
    { name: 'Aino', password: 'Test123!', note: 'Kaksi tasoa suoritettu, kolmas kesken.' },
    { name: 'Onni', password: 'Test123!', note: 'Koko diplomi suoritettu, kaikki minipelit auki.' },
]

function StudentLoginPage() {
    const navigate = useNavigate()
    const { checkAuth } = useAuth()
    const [teacherName, setTeacherName] = useState('')
    const [studentName, setStudentName] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const formRef = useRef(null)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSubmitting(true)
        try {
            // Trimmed here too, so the fields show what was actually sent.
            const cleanTeacher = teacherName.trim()
            const cleanStudent = studentName.trim()
            setTeacherName(cleanTeacher)
            setStudentName(cleanStudent)
            await fetchLogin(cleanStudent, password, cleanTeacher)
            await checkAuth()
            navigate('/game')
        } catch (err) {
            setError(err?.message || 'Yhteysvirhe')
            setSubmitting(false)
        }
    }

    // Fills the form from the test accounts card. On a narrow screen the card sits
    // above the form, so the form is scrolled into view to show what was filled.
    const fillTestAccount = (account) => {
        setTeacherName(TEST_TEACHER)
        setStudentName(account.name)
        setPassword(account.password)
        setError('')
        const form = formRef.current
        if (form && form.getBoundingClientRect().top > window.innerHeight / 2) {
            form.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
    }

    return (
        <div className="student-login-page scene-page" style={{ '--page-art': `url(${homeBG})` }}>
            <InkFilter />
            <main className="scene-stage student-login-stage">
                <div className="student-login-top">
                    <button className="back-button ink-shape ink-shape--thin ink-drop" onClick={() => navigate('/')}>
                        &larr; Takaisin
                    </button>
                    <SiteLogo />
                </div>
                <div className="student-login-columns">
                    <div className="student-login-card ink-shape ink-drop">
                        <h2>Jatka matkaa</h2>
                        <p className="subtitle">Kirjaudu opettajasi antamilla tunnuksilla.</p>

                        <form className="login-form" onSubmit={handleSubmit} ref={formRef}>
                            <div className="form-group">
                                <label htmlFor="sl-teacher">Opettajan nimi</label>
                                <span className="ink-field">
                                    <input
                                        id="sl-teacher"
                                        type="text"
                                        autoComplete="off"
                                        value={teacherName}
                                        onChange={(e) => setTeacherName(e.target.value)}
                                        required
                                    />
                                </span>
                            </div>
                            <div className="form-group">
                                <label htmlFor="sl-student">Oma nimesi</label>
                                <span className="ink-field">
                                    <input
                                        id="sl-student"
                                        type="text"
                                        autoComplete="username"
                                        value={studentName}
                                        onChange={(e) => setStudentName(e.target.value)}
                                        required
                                    />
                                </span>
                            </div>
                            <div className="form-group">
                                <label htmlFor="sl-password">Salasana</label>
                                <span className="ink-field">
                                    <input
                                        id="sl-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="sl-pwd-toggle"
                                        onClick={() => setShowPassword(v => !v)}
                                        aria-pressed={showPassword}
                                        aria-label={showPassword ? 'Piilota salasana' : 'Näytä salasana'}
                                    >
                                        {showPassword ? 'Piilota' : 'Näytä'}
                                    </button>
                                </span>
                            </div>
                            {error && <p className="error-message">{error}</p>}
                            <button type="submit" className="login-submit ink-shape ink-shape--thin ink-drop" disabled={submitting}>
                                {submitting ? 'Kirjaudutaan...' : 'Kirjaudu'}
                            </button>
                        </form>
                        <p className="login-divider">tai</p>
                        <button type="button" className="google-button ink-shape ink-shape--thin ink-drop" onClick={() => window.location.assign('/auth/google')}>
                            Kirjaudu Google-tilillä
                        </button>
                    </div>
                    <aside className="student-login-card student-login-test-card ink-shape ink-drop">
                        <h2>Testitunnukset</h2>
                        <p className="subtitle">Testijakson aikana voit kokeilla peliä näillä tunnuksilla.</p>
                        {/* translate="no" and notranslate keep browser translators off the
                            names and passwords, which have to be typed exactly as shown. */}
                        <dl className="student-login-test-row">
                            <dt>Opettajan nimi</dt>
                            <dd translate="no" className="notranslate">{TEST_TEACHER}</dd>
                        </dl>
                        {TEST_ACCOUNTS.map(account => (
                            <div className="student-login-test-account" key={account.name}>
                                <dl className="student-login-test-row">
                                    <dt>Oppilaan nimi</dt>
                                    <dd translate="no" className="notranslate">{account.name}</dd>
                                    <dt>Salasana</dt>
                                    <dd translate="no" className="notranslate">{account.password}</dd>
                                </dl>
                                <div className="student-login-test-footer">
                                    <p className="student-login-test-note">{account.note}</p>
                                    <button
                                        type="button"
                                        className="student-login-test-fill ink-shape ink-shape--thin ink-drop"
                                        onClick={() => fillTestAccount(account)}
                                    >
                                        Täytä
                                    </button>
                                </div>
                            </div>
                        ))}
                        <p className="student-login-test-warning">Tunnukset ovat yhteisiä ja palautuvat alkutilaan, kun kirjaudut ulos. Älä kirjoita niihin oikeita tietoja.</p>
                    </aside>
                </div>
            </main>
        </div>
    )
}

export default StudentLoginPage
