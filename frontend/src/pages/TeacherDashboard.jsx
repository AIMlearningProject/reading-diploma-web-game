import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import StudentManager from '../components/StudentManager'
import BookManager from '../components/BookManager'
import TeacherProfileCard from '../components/TeacherProfileCard'
import TransferRequestPopup from '../components/popups/TransferRequestPopup'
import AccountDeletionPopup from '../components/popups/AccountDeletionPopup'
import homeBG from '../assets/HomeBG1.jpg'
import siteBoat from '../assets/siteBoat.png'
import './TeacherDashboard.css'
import { BooksProvider } from '../contexts/BooksContext'

// The teacher's three jobs, one view each. The class comes first: it is what a
// teacher opens the page for, and it holds the answers waiting to be marked.
const VIEWS = [
    { key: 'class', label: 'Luokka', title: 'Luokka' },
    { key: 'books', label: 'Kirjat', title: 'Kirjat' },
    { key: 'profile', label: 'Oma profiili', title: 'Oma profiili', lead: 'Hallinnoi opettajatunnustasi ja oppilaiden siirtopyyntöjä.' }
]

function TeacherDashboard() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const [view, setView] = useState('class')
    const [showTransferPopup, setShowTransferPopup] = useState(false)
    const [showAccountDeletionPopup, setShowAccountDeletionPopup] = useState(false)
    // The class in two numbers, counted by the class view: answers waiting for
    // the teacher's mark and pupils. Kept here so the rail's badge stays while
    // another view is open.
    const [summary, setSummary] = useState({ awaitingReview: 0, studentCount: 0 })

    const handleLogout = async () => {
        await logout()
        navigate('/')
    }

    const current = VIEWS.find(v => v.key === view)
    const displayName = user?.name || user?.email || 'Opettaja'
    const { awaitingReview, studentCount } = summary

    return (
        <div className="dashboard teacher-dashboard" style={{ '--page-art': `url(${homeBG})` }}>
            <aside className="td-rail" aria-label="Työpöydän valikko">
                <div className="td-rail-brand">
                    <img className="td-rail-boat" src={siteBoat} alt="" width="75" height="73" />
                    <span>
                        <strong>Opettajan hallintapaneeli</strong>
                        <small>Lukudiplomi</small>
                    </span>
                </div>
                <nav className="td-rail-nav" aria-label="Opettajan näkymät">
                    {VIEWS.map(v => (
                        <button
                            key={v.key}
                            type="button"
                            className={`td-rail-link${view === v.key ? ' td-rail-link--active' : ''}`}
                            aria-current={view === v.key ? 'page' : undefined}
                            aria-label={v.key === 'class' && awaitingReview > 0 ? `${v.label}, ${awaitingReview} odottaa tarkistusta` : undefined}
                            onClick={() => {
                                setView(v.key)
                                window.scrollTo(0, 0)
                            }}
                        >
                            {v.label}
                            {/* Answers waiting, on the sun; with none, the size of the class. */}
                            {v.key === 'class' && awaitingReview > 0 && (
                                <span className="td-rail-badge td-rail-badge--due" aria-hidden="true">{awaitingReview}</span>
                            )}
                            {v.key === 'class' && awaitingReview === 0 && studentCount > 0 && (
                                <span className="td-rail-badge" aria-hidden="true">{studentCount}</span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="td-rail-foot">
                    <div className="td-rail-teacher">
                        <span className="td-rail-initial" aria-hidden="true">{displayName.trim().charAt(0).toUpperCase()}</span>
                        <span className="td-rail-who">
                            <strong>{displayName}</strong>
                            {user?.email && <small>{user.email}</small>}
                        </span>
                    </div>
                    <button className="logout-button" onClick={handleLogout}>
                        Kirjaudu ulos
                    </button>
                </div>
            </aside>

            <main className="td-main">
                <header className="td-main-head">
                    <h1>{current.title}</h1>
                    {view === 'class' ? <p>Tervetuloa, {displayName}.</p> : current.lead && <p>{current.lead}</p>}
                </header>

                <AccountDeletionPopup
                    open={showAccountDeletionPopup}
                    onClose={() => setShowAccountDeletionPopup(false)}
                    setShowTransferPopup={setShowTransferPopup}
                />
                <TransferRequestPopup
                    open={showTransferPopup}
                    onClose={() => setShowTransferPopup(false)}
                />

                {/* The books stay loaded across the views: the class view shows the
                    titles of the books a pupil has read. */}
                <BooksProvider>
                    {view === 'class' && <StudentManager onSummaryChange={setSummary} />}
                    {view === 'books' && <BookManager />}
                </BooksProvider>
                {view === 'profile' && (
                    <TeacherProfileCard
                        setShowTransferPopup={setShowTransferPopup}
                        setShowAccountDeletionPopup={setShowAccountDeletionPopup}
                    />
                )}
            </main>
        </div>
    )
}

export default TeacherDashboard
