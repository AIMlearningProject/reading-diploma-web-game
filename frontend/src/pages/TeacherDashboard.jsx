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
    { key: 'profile', label: 'Oma profiili', title: 'Oma profiili' }
]

function TeacherDashboard() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const [view, setView] = useState('class')
    const [showTransferPopup, setShowTransferPopup] = useState(false)
    const [showAccountDeletionPopup, setShowAccountDeletionPopup] = useState(false)
    // Answers waiting for the teacher's mark, counted by the class view. Kept
    // here so the badge stays while another view is open.
    const [awaitingReview, setAwaitingReview] = useState(0)

    const handleLogout = async () => {
        await logout()
        navigate('/')
    }

    const current = VIEWS.find(v => v.key === view)

    return (
        <div className="dashboard teacher-dashboard" style={{ '--page-art': `url(${homeBG})` }}>
            <aside className="td-rail">
                <div className="td-rail-brand">
                    <img className="td-rail-boat" src={siteBoat} alt="" width="75" height="73" />
                    <span>
                        <strong>Lukudiplomi</strong>
                        <small>Opettajan työpöytä</small>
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
                            {v.key === 'class' && awaitingReview > 0 && (
                                <span className="td-rail-badge" aria-hidden="true">
                                    {awaitingReview}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="td-rail-foot">
                    <span className="td-rail-user">{user?.name || user?.email}</span>
                    <button className="logout-button" onClick={handleLogout}>
                        Kirjaudu ulos
                    </button>
                </div>
            </aside>

            <main className="td-main">
                <header className="td-main-head">
                    <h1>{current.title}</h1>
                    {view === 'class' && <p>Tervetuloa, {user?.name || user?.email}.</p>}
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
                    {view === 'class' && <StudentManager onAwaitingReviewChange={setAwaitingReview} />}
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
