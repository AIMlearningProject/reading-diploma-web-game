import InkFilter from '../components/ink/InkFilter'
import SiteLogo from '../components/SiteLogo'
import homeBG from '../assets/HomeBG1.jpg'
import pandaWalk from '../assets/camp/buddies/panda/walk.png'
import './NotFoundPage.css'

// The page a pupil lands on when the site cannot show what was asked for.
//   notFound  an address no route matches (the server sends every unknown
//             path to index.html, so without this the page was blank)
//   crash     a render error caught by the error boundary in App.jsx
// It uses plain links, not the router: the crash variant renders outside it.
const COPY = {
    notFound: {
        code: 'Virhe 404',
        title: 'Sivua ei löytynyt',
        text: 'Tätä polkua ei ole kartalla. Palataan yhdessä satamaan!',
    },
    crash: {
        code: 'Virhe',
        title: 'Jotain meni pieleen',
        text: 'Sivu ei latautunut oikein. Kokeile ladata se uudelleen.',
    },
}

function NotFoundPage({ variant = 'notFound' }) {
    const copy = COPY[variant]

    return (
        <div className="not-found-page" style={{ '--page-art': `url(${homeBG})` }}>
            <InkFilter />
            <SiteLogo />
            <main className="not-found-card ink-shape ink-drop">
                <img className="not-found-buddy" src={pandaWalk} alt="" width="179" height="277" />
                <div className="not-found-body">
                    <p className="not-found-code">{copy.code}</p>
                    <h2>{copy.title}</h2>
                    <p className="not-found-text">{copy.text}</p>
                    <div className="not-found-actions">
                        {variant === 'crash' && (
                            <button
                                type="button"
                                className="not-found-button not-found-button--main ink-shape ink-shape--thin ink-drop"
                                onClick={() => window.location.reload()}
                            >
                                Lataa uudelleen
                            </button>
                        )}
                        <a
                            href="/"
                            className={`not-found-button ${variant === 'crash' ? '' : 'not-found-button--main'} ink-shape ink-shape--thin ink-drop`}
                        >
                            Etusivulle
                        </a>
                    </div>
                </div>
            </main>
        </div>
    )
}

export default NotFoundPage
