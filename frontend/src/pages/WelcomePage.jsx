import bookIcon from '../assets/icons/book_50.png'
import compassIcon from '../assets/icons/compass_50.png'
import InkIcon from '../components/ink/InkIcon'
import { FEEDBACK_FORM_URL } from '../links'
import { useNavigate } from 'react-router-dom'
import InkFilter from '../components/ink/InkFilter'
import './WelcomePage.css'
import homeBG from '../assets/HomeBG1.jpg'
import SiteLogo from '../components/SiteLogo'
import FundingNotice from '../components/FundingNotice'

// The two ways in. The pupil's comes first and largest: most people who open
// the game are pupils, and a pupil should not have to read to find the door.
const WAYS = [
    {
        key: 'pupil',
        to: '/login/student',
        icon: bookIcon,
        title: 'Olen oppilas',
        text: 'Kirjaudu ja jatka matkaa'
    },
    {
        key: 'teacher',
        to: '/login/teacher',
        icon: compassIcon,
        title: 'Olen opettaja',
        text: 'Hallinnoi oppilaita ja kirjoja'
    }
]

function WelcomePage() {
    const navigate = useNavigate()

    return (
        <div className="welcome-page scene-page" style={{ '--page-art': `url(${homeBG})` }}>
            <InkFilter />
            <main className="scene-stage welcome-stage">
                <SiteLogo className="welcome-title" />
                <p className="welcome-lead scene-on-sky">Lue kirjoja ja purjehdi maailman ympäri.</p>

                <nav className="welcome-ways" aria-label="Kirjaudu sisään">
                    {WAYS.map(way => (
                        <button
                            key={way.key}
                            type="button"
                            className={`welcome-way welcome-way--${way.key} ink-shape ink-drop`}
                            onClick={() => navigate(way.to)}
                        >
                            <span className="welcome-way-icon ink-shape ink-shape--round ink-shape--thin">
                                <InkIcon src={way.icon} size={50} />
                            </span>
                            <span className="welcome-way-words">
                                <span className="welcome-way-title">{way.title}</span>
                                <span className="welcome-way-text">{way.text}</span>
                            </span>
                            <span className="welcome-way-arrow" aria-hidden="true">
                                <svg viewBox="0 0 28 20" width="28" height="20">
                                    <path d="M2 10h21M15 3l8 7-8 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                        </button>
                    ))}
                </nav>

                {/* The notes stand in the sky under the doors, on a pale glow of
                    their own, smaller and lighter than the doors above. */}
                <div className="welcome-notes">
                    <p>
                        Jätä palautetta / leave feedback{' '}
                        <a href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer">
                            Google Forms
                        </a>
                    </p>
                    <p>Tarvitsetko apua? Ota yhteys opettajaasi.</p>
                </div>
            </main>

            <FundingNotice />
        </div>
    )
}

export default WelcomePage
