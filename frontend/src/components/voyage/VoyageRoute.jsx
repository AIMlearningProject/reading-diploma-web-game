// The pupil's voyage on the dashboard: the eight continents as stops on one
// dotted route, the way the game's maps draw a route between their stops.
// Each stop says in words where the pupil stands on that continent, so a state
// is never told by colour alone.
//
// The stops run in level order because that is the order of the progress rows,
// not an order of travel: every continent is open from the start, and nothing
// here suggests which one comes next.

import CONTINENTS from '../../constants/continents'
import InkIcon from '../ink/InkIcon'
import tickIcon from '../../assets/icons/tick.png'
import hourglassIcon from '../../assets/icons/hourglass.png'
import './VoyageRoute.css'

// What a progress row means to the pupil. The words are the pupil's, not the
// teacher's: "resubmit" is "Hylätty" on the teacher's side, but what the pupil
// needs to hear is what to do.
export function stopOf(entry) {
    const status = entry?.level_status ?? 'incomplete'
    const pct = Math.max(0, Math.min(100, Math.round(entry?.current_progress ?? 0)))
    if (status === 'reviewed') return { state: 'reviewed', label: 'Hyväksytty', done: true }
    if (status === 'complete') return { state: 'complete', label: 'Opettaja tarkistaa', done: true }
    if (status === 'resubmit') return { state: 'resubmit', label: 'Vastaa uudelleen', done: false }
    if (pct > 0) return { state: 'reading', label: `${pct} % luettu`, done: false, pct }
    return { state: 'untouched', label: 'Aloittamatta', done: false }
}

function Pin({ level, state }) {
    if (state === 'reviewed') return <InkIcon src={tickIcon} size={32} />
    if (state === 'complete') return <InkIcon src={hourglassIcon} size={26} />
    return level
}

export default function VoyageRoute({ progress }) {
    return (
        <ol className="voyage-route">
            {CONTINENTS.map(({ level, name }) => {
                const stop = stopOf(progress.find(p => p.level === level))
                return (
                    <li key={level} className={`voyage-stop voyage-stop--${stop.state}`}>
                        <span className="voyage-stop-pin ink-shape ink-shape--round ink-shape--thin" aria-hidden="true">
                            <Pin level={level} state={stop.state} />
                        </span>
                        <span className="voyage-stop-name">{name}</span>
                        <span className="voyage-stop-state">{stop.label}</span>
                        {stop.state === 'reading' && (
                            <span
                                className="voyage-stop-bar ink-shape ink-shape--hair"
                                style={{ '--ink-value': `${stop.pct}%` }}
                                aria-hidden="true"
                            />
                        )}
                    </li>
                )
            })}
        </ol>
    )
}
