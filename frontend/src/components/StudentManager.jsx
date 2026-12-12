import { useState, useEffect, useContext, useMemo } from 'react'
import BooksContext from '../contexts/BooksContext'
import InviteSection from './InviteSection'
import StatusLegend from './StatusLegend'
import { CONTINENTS as LEVELS } from '../constants/continents'
import { LEVEL_STATUS, LEVEL_STATUS_LABEL } from '../constants/levelStatus'
import {
    createStudent,
    deleteStudent,
    fetchMyStudents,
    fetchStudentProgress,
    fetchStudentSubmissions,
    resetStudentPassword,
    updateSubmissionStatus,
    updateUserEmail,
    updateUserName,
    updateUserGrade
} from '../services/api'


// The roster filters. A pupil matches a state when any of their eight
// continents is in it.
const ROSTER_FILTERS = [
    { key: 'all', label: 'Kaikki' },
    { key: 'complete', label: 'Tarkistettavat' },
    { key: 'resubmit', label: 'Korjattavat' }
]

function StudentManager({ onSummaryChange }) {
    const [students, setStudents] = useState([])
    const [name, setName] = useState('')
    const [password, setPassword] = useState('')
    const [email, setEmail] = useState('')
    const [error, setError] = useState('')
    const [editingId, setEditingId] = useState(null)
    const [editName, setEditName] = useState('')
    const [resetPwdId, setResetPwdId] = useState(null)
    const [resetPwd, setResetPwd] = useState('')
    const [resetPwdError, setResetPwdError] = useState('')
    const [editEmailId, setEditEmailId] = useState(null)
    const [editEmail, setEditEmail] = useState('')
    const [editEmailError, setEditEmailError] = useState('')
    const [progressMap, setProgressMap] = useState({})
    const [submissionsMap, setSubmissionsMap] = useState({})
    const [expandedId, setExpandedId] = useState(null)
    const [loadingSubs, setLoadingSubs] = useState(false)

    const [adding, setAdding] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [levelFilter, setLevelFilter] = useState('all')

    const { books } = useContext(BooksContext)

    const fetchStudents = async () => {
        try {
            const res = await fetchMyStudents()
            setStudents(res)
        } catch (err) {
            setError(err?.message || 'Yhteysvirhe')
        }
    }

    useEffect(() => {
        fetchStudents()
    }, [])

    useEffect(() => {
        if (students.length === 0) return
        const loadProgress = async () => {
            const entries = await Promise.allSettled(
                students.map(s => fetchStudentProgress(s.id))
            )
            const map = {}
            students.forEach((s, i) => {
                map[s.id] = entries[i].status === 'fulfilled' ? entries[i].value : []
            })
            setProgressMap(map)
        }
        loadProgress()
    }, [students])

    const handleAdd = async (e) => {
        e.preventDefault()
        setError('')
        try {
            const body = { name, password }
            if (email.trim()) body.email = email.trim()
            await createStudent(body)
            setName('')
            setPassword('')
            setEmail('')
            setAdding(false)
            fetchStudents()
        } catch (err) {
            setError(err?.message || 'Yhteysvirhe')
        }
    }


    // Saves straight away: it is one value from a drop-down, so an edit/save
    // pair would only get in the way.
    const handleGradeChange = async (id, grade) => {
        try {
            await updateUserGrade(id, grade)
            setStudents(prev => prev.map(s => (s.id === id ? { ...s, grade } : s)))
        } catch (err) {
            setError(err?.message || 'Luokka-asteen tallennus epäonnistui')
        }
    }

    const handleEditSave = async (id) => {
        if (!editName.trim()) return
        try {
            await updateUserName(id, editName.trim())
            setEditingId(null)
            fetchStudents()
        } catch (err) {
            setError(err?.message || 'Yhteysvirhe')
        }
    }

    const handlePasswordReset = async (id) => {
        if (resetPwd.length < 3) {
            setResetPwdError('Salasanan on oltava vähintään 3 merkkiä')
            return
        }
        setResetPwdError('')
        try {
            await resetStudentPassword(id, resetPwd)
            setResetPwdId(null)
            setResetPwd('')
        } catch (err) {
            setResetPwdError(err?.message || 'Yhteysvirhe')
        }
    }

    const handleEmailSave = async (id) => {
        setEditEmailError('')
        try {
            await updateUserEmail(id, editEmail.trim())
            setEditEmailId(null)
            fetchStudents()
        } catch (err) {
            setEditEmailError(err?.message || 'Yhteysvirhe')
        }
    }

    const handleDelete = async (id, studentName) => {
        if (!window.confirm(`Haluatko varmasti poistaa oppilaan "${studentName}"?`)) return
        try {
            await deleteStudent(id)
            fetchStudents()
        } catch (err) {
            setError(err?.message || 'Yhteysvirhe')
        }
    }

    const handleToggleSubmissions = async (studentId) => {
        if (expandedId === studentId) {
            setExpandedId(null)
            return
        }
        setExpandedId(studentId)
        if (!submissionsMap[studentId]) {
            setLoadingSubs(true)
            try {
                const data = await fetchStudentSubmissions(studentId)
                setSubmissionsMap(prev => ({ ...prev, [studentId]: data }))
            } catch {
                setSubmissionsMap(prev => ({ ...prev, [studentId]: [] }))
            } finally {
                setLoadingSubs(false)
            }
        }
    }

    // Opens a pupil (never closes one) and brings a level of theirs into view:
    // the review queue and the roster's continent squares both lead here. A
    // level hidden by the started-only filter is shown by turning it off.
    const openStudent = async (studentId, level) => {
        if (level && !isStarted((progressMap[studentId] || []).find(p => p.level === level))) {
            setLevelFilter('all')
        }
        if (expandedId !== studentId) await handleToggleSubmissions(studentId)
        requestAnimationFrame(() => {
            const target = document.getElementById(level ? `td-level-${studentId}-${level}` : `td-student-${studentId}`)
            target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        })
    }

    const handleLevelStatusChange = async (studentId, level, newStatus) => {
        const updatedEntry = await updateSubmissionStatus(level, studentId, newStatus)
        setProgressMap(prev => {
            const studentProgress = prev[studentId] ? [...prev[studentId]] : []
            const idx = studentProgress.findIndex(p => p.level === level)
            if (idx !== -1 && updatedEntry) {
                studentProgress[idx] = { ...studentProgress[idx], level_status: updatedEntry.level_status }
            }
            return { ...prev, [studentId]: studentProgress }
        })
    }

    // A continent counts as started once it has a state of its own or any
    // reading on it.
    const isStarted = (entry) =>
        !!entry && (entry.level_status !== 'incomplete' || (entry.current_progress || 0) > 0)

    const stateOf = (studentId, level) =>
        (progressMap[studentId] || []).find(p => p.level === level)?.level_status || 'incomplete'

    // Every continent a pupil has finished and sent in, waiting for the
    // teacher's mark. This is the teacher's to-do list, so it leads the page.
    const reviewQueue = students.flatMap(s =>
        LEVELS
            .filter(({ level }) => stateOf(s.id, level) === 'complete')
            .map(continent => ({ student: s, ...continent }))
    )
    // The rail shows these numbers beside the class view.
    useEffect(() => {
        onSummaryChange?.({ awaitingReview: reviewQueue.length, studentCount: students.length })
    }, [reviewQueue.length, students.length, onSummaryChange])

    const countState = (state) =>
        students.reduce((n, s) => n + LEVELS.filter(({ level }) => stateOf(s.id, level) === state).length, 0)

    // The roster as the teacher has narrowed it: by name or e-mail, and by
    // the state of the pupil's continents.
    const visibleStudents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return students.filter(s => {
            if (q && !`${s.name} ${s.email || ''}`.toLowerCase().includes(q)) return false
            if (statusFilter === 'all') return true
            return (progressMap[s.id] || []).some(p => p.level_status === statusFilter)
        })
    }, [students, progressMap, searchQuery, statusFilter])

    const pencil = (
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" width="13" height="13">
            <path d="M9.5 1.5L12.5 4.5L4.5 12.5H1.5V9.5L9.5 1.5Z" />
            <path d="M7.5 3.5L10.5 6.5" />
        </svg>
    )

    const chevron = (open) => (
        <svg
            className={`expand-chevron ${open ? 'expand-chevron--open' : ''}`}
            viewBox="0 0 12 12" width="12" height="12"
            fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round"
        >
            <path d="M3 4.5L6 7.5L9 4.5" />
        </svg>
    )

    // A count at the top filters the roster to the pupils it counts; pressed
    // again, it shows everyone.
    const showFiltered = (state) => {
        const next = statusFilter === state ? 'all' : state
        setStatusFilter(next)
        if (next !== 'all') {
            requestAnimationFrame(() => {
                document.getElementById('td-roster')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            })
        }
    }

    const closeEdits = () => {
        setEditingId(null)
        setEditEmailId(null)
        setResetPwdId(null)
    }

    return (
        <div className="td-class">
            {/* The class at a glance: three counts, each a block of its own colour.
                The first two also filter the roster to the pupils they count. */}
            <div className="td-stats">
                <button
                    type="button"
                    className={`td-stat td-stat--complete${reviewQueue.length > 0 ? ' td-stat--due' : ''}`}
                    aria-pressed={statusFilter === 'complete'}
                    onClick={() => showFiltered('complete')}
                >
                    <strong>{reviewQueue.length}</strong>
                    <span>odottaa tarkistusta</span>
                </button>
                <button
                    type="button"
                    className="td-stat td-stat--resubmit"
                    aria-pressed={statusFilter === 'resubmit'}
                    onClick={() => showFiltered('resubmit')}
                >
                    <strong>{countState('resubmit')}</strong>
                    <span>palautettu korjattavaksi</span>
                </button>
                <div className="td-stat td-stat--reviewed">
                    <strong>{countState('reviewed')}<small> / {students.length * LEVELS.length}</small></strong>
                    <span>mannerta hyväksytty</span>
                </div>
            </div>

            {reviewQueue.length > 0 && (
                <section className="dashboard-section td-queue" aria-labelledby="td-queue-title">
                    <h2 id="td-queue-title">Odottaa tarkistustasi</h2>
                    <ul className="td-queue-list">
                        {reviewQueue.map(({ student, level, name: continent }) => (
                            <li key={`${student.id}-${level}`} className="td-queue-item">
                                <span className="td-queue-who">{student.name}</span>
                                <span className="td-queue-what">Taso {level} · {continent}</span>
                                <button className="add-button" onClick={() => openStudent(student.id, level)}>
                                    Tarkista
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section id="td-roster" className="dashboard-section td-roster-section" aria-labelledby="td-roster-title">
                <div className="td-section-head">
                    <h2 id="td-roster-title">Oppilaat {students.length > 0 && <span className="student-count">{students.length}</span>}</h2>
                </div>

                {/* Finding a pupil comes first; the tools for adding pupils sit under it. */}
                {students.length > 0 && (
                    <div className="td-roster-bar">
                        <label className="td-search">
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <circle cx="7" cy="7" r="4.5" />
                                <path d="M10.5 10.5L14 14" />
                            </svg>
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Hae nimellä tai sähköpostilla"
                                aria-label="Hae oppilasta nimellä tai sähköpostilla"
                            />
                        </label>
                        <div className="td-switch" role="group" aria-label="Näytä oppilaat">
                            {ROSTER_FILTERS.map(f => (
                                <button
                                    key={f.key}
                                    type="button"
                                    className={`td-switch-option${statusFilter === f.key ? ' td-switch-option--active' : ''}`}
                                    aria-pressed={statusFilter === f.key}
                                    onClick={() => setStatusFilter(f.key)}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="td-tools">
                    <InviteSection />
                    <button
                        type="button"
                        className="expand-btn"
                        onClick={() => setAdding(a => !a)}
                        aria-expanded={adding}
                    >
                        Lisää oppilas käsin
                        {chevron(adding)}
                    </button>
                    {students.length > 0 && <StatusLegend />}
                </div>

                {adding && (
                    <form className="add-form td-add-student" onSubmit={handleAdd}>
                        <div className="form-group">
                            <label htmlFor="td-new-name">
                                Nimi
                                <span className="section-error">*</span>
                            </label>
                            <input
                                id="td-new-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                minLength={3}
                                autoFocus
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="td-new-password">
                                Salasana
                                <span className="section-error">*</span>
                            </label>
                            <input
                                id="td-new-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={3}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="td-new-email">Sähköposti</label>
                            <input
                                id="td-new-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="add-button">Lisää oppilas</button>
                    </form>
                )}
                {error && <p className="section-error">{error}</p>}

                {students.length > 0 && visibleStudents.length === 0 && (
                    <p className="empty-message">Näillä ehdoilla ei löytynyt oppilaita.</p>
                )}

                {students.length === 0 ? (
                    <p className="empty-message">Ei oppilaita vielä. Kutsu oppilaat linkillä tai lisää heidät käsin.</p>
                ) : visibleStudents.length > 0 && (
                    <div className="td-roster">
                        <ul className="td-roster-list">
                            {visibleStudents.map((s) => {
                                const progress = progressMap[s.id] || []
                                const submissions = submissionsMap[s.id]
                                const isExpanded = expandedId === s.id
                                // The squares are colour, so the states they hold are
                                // also said in words under the name. Answers waiting
                                // for review are said by the chip beside it instead.
                                const stateCounts = {}
                                for (const { level } of LEVELS) {
                                    const state = stateOf(s.id, level)
                                    stateCounts[state] = (stateCounts[state] || 0) + 1
                                }
                                const railSummary = ['reviewed', 'resubmit']
                                    .filter(key => stateCounts[key])
                                    .map(key => `${LEVEL_STATUS_LABEL[key]} ${stateCounts[key]}`)
                                    .join(' · ')
                                return (
                                    <li key={s.id} id={`td-student-${s.id}`} className={`td-student${isExpanded ? ' td-student--open' : ''}${stateCounts.complete > 0 ? ' td-student--due' : ''}`}>
                                        <div className="td-student-row">
                                            <button
                                                type="button"
                                                className="td-student-name"
                                                onClick={() => { closeEdits(); handleToggleSubmissions(s.id) }}
                                                aria-expanded={isExpanded}
                                            >
                                                <span className="td-student-line">
                                                    <strong>{s.name}</strong>
                                                    {stateCounts.complete > 0 && (
                                                        <span className="td-review-chip">
                                                            Tarkistettavana{stateCounts.complete > 1 && ` ${stateCounts.complete}`}
                                                        </span>
                                                    )}
                                                </span>
                                                {(railSummary || !stateCounts.complete) && (
                                                    <span className="td-student-summary">{railSummary || 'Ei suorituksia vielä'}</span>
                                                )}
                                            </button>
                                            <select
                                                className="grade-select"
                                                value={s.grade ?? 1}
                                                onChange={(e) => handleGradeChange(s.id, Number(e.target.value))}
                                                title="Luokka-aste ratkaisee, minkä lukudiplomin kirjalistan oppilas näkee"
                                                aria-label={`${s.name}: luokka-aste`}
                                            >
                                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => (
                                                    <option key={g} value={g}>{g}. luokka</option>
                                                ))}
                                            </select>
                                            <div className="td-cells">
                                                {LEVELS.map(({ level, name: levelName }) => {
                                                    const entry = progress.find(p => p.level === level)
                                                    const status = entry?.level_status || 'incomplete'
                                                    const isStarted = status === 'incomplete' && (entry?.current_progress ?? 0) > 0
                                                    const nodes = entry?.nodes || []
                                                    const booksDone = nodes.filter(n => n.current_progress >= 100).length
                                                    const booksHint = nodes.length > 0 ? `, ${booksDone}/${nodes.length} kirjaa luettu` : ''
                                                    const label = `${levelName}: ${LEVEL_STATUS_LABEL[status]}${booksHint}`
                                                    return (
                                                        <button
                                                            key={level}
                                                            type="button"
                                                            className={`td-cell td-cell--${status}${isStarted ? ' td-cell--started' : ''}`}
                                                            title={label}
                                                            aria-label={`${s.name}, ${label}`}
                                                            onClick={() => openStudent(s.id, level)}
                                                        >
                                                            {level}
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                            <button
                                                type="button"
                                                className="expand-btn td-student-toggle"
                                                onClick={() => { closeEdits(); handleToggleSubmissions(s.id) }}
                                                aria-expanded={isExpanded}
                                            >
                                                {isExpanded ? 'Sulje' : 'Avaa'}
                                                {chevron(isExpanded)}
                                            </button>
                                        </div>

                                        {isExpanded && (
                                            <div className="td-detail">
                                                {/* The pupil's account. Editing one value closes the others. */}
                                                <div className="td-account">
                                                    <div className="td-account-field">
                                                        <span className="td-label">Nimi</span>
                                                        {editingId === s.id ? (
                                                            <span className="td-account-edit">
                                                                <input
                                                                    className="inline-edit-input"
                                                                    value={editName}
                                                                    onChange={(e) => setEditName(e.target.value)}
                                                                    aria-label="Uusi nimi"
                                                                    autoFocus
                                                                />
                                                                <button className="add-button" onClick={() => handleEditSave(s.id)}>Tallenna</button>
                                                                <button className="cancel-button" onClick={() => setEditingId(null)}>Peruuta</button>
                                                            </span>
                                                        ) : (
                                                            <span className="td-account-value">
                                                                {s.name}
                                                                <button
                                                                    className="icon-btn--edit"
                                                                    onClick={() => { closeEdits(); setEditingId(s.id); setEditName(s.name) }}
                                                                    title="Muokkaa nimeä"
                                                                    aria-label="Muokkaa nimeä"
                                                                >
                                                                    {pencil}
                                                                </button>
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="td-account-field">
                                                        <span className="td-label">Sähköposti</span>
                                                        {editEmailId === s.id ? (
                                                            <span className="td-account-edit">
                                                                <input
                                                                    className="inline-edit-input"
                                                                    type="email"
                                                                    value={editEmail}
                                                                    onChange={(e) => { setEditEmail(e.target.value); setEditEmailError('') }}
                                                                    aria-label="Uusi sähköposti"
                                                                    autoFocus
                                                                />
                                                                <button className="add-button" onClick={() => handleEmailSave(s.id)}>Tallenna</button>
                                                                <button className="cancel-button" onClick={() => { setEditEmailId(null); setEditEmailError('') }}>Peruuta</button>
                                                                {editEmailError && <span className="section-error">{editEmailError}</span>}
                                                            </span>
                                                        ) : (
                                                            <span className="td-account-value">
                                                                {s.email
                                                                    ? <span className="roster-email">{s.email.slice(0, s.email.indexOf('@') + 1)}<wbr />{s.email.slice(s.email.indexOf('@') + 1)}</span>
                                                                    : <span className="gmail-empty">Ei sähköpostia</span>}
                                                                <button
                                                                    className="icon-btn--edit"
                                                                    onClick={() => { closeEdits(); setEditEmailId(s.id); setEditEmail(s.email || '') }}
                                                                    title="Muokkaa sähköpostia"
                                                                    aria-label="Muokkaa sähköpostia"
                                                                >
                                                                    {pencil}
                                                                </button>
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="td-account-field">
                                                        <span className="td-label">Salasana</span>
                                                        {resetPwdId === s.id ? (
                                                            <span className="td-account-edit">
                                                                <input
                                                                    className="inline-edit-input"
                                                                    type="password"
                                                                    placeholder="Uusi salasana"
                                                                    value={resetPwd}
                                                                    onChange={(e) => { setResetPwd(e.target.value); setResetPwdError('') }}
                                                                    aria-label="Uusi salasana"
                                                                    autoFocus
                                                                />
                                                                <button className="add-button" onClick={() => handlePasswordReset(s.id)}>Tallenna</button>
                                                                <button className="cancel-button" onClick={() => { setResetPwdId(null); setResetPwd(''); setResetPwdError('') }}>Peruuta</button>
                                                                {resetPwdError && <span className="section-error">{resetPwdError}</span>}
                                                            </span>
                                                        ) : (
                                                            <span className="td-account-value">
                                                                <button
                                                                    className="cancel-button"
                                                                    onClick={() => { closeEdits(); setResetPwdId(s.id); setResetPwd(''); setResetPwdError('') }}
                                                                >
                                                                    Vaihda salasana
                                                                </button>
                                                            </span>
                                                        )}
                                                    </div>
                                                    <button className="delete-button td-account-delete" onClick={() => handleDelete(s.id, s.name)}>
                                                        Poista oppilas
                                                    </button>
                                                </div>

                                                {loadingSubs && !submissions ? (
                                                    <p className="empty-message">Ladataan...</p>
                                                ) : progress.length > 0 ? (
                                                    <>
                                                    <div className="td-switch td-levels-switch" role="group" aria-label="Näytä mantereet">
                                                        <button
                                                            type="button"
                                                            className={`td-switch-option${levelFilter === 'all' ? ' td-switch-option--active' : ''}`}
                                                            aria-pressed={levelFilter === 'all'}
                                                            onClick={() => setLevelFilter('all')}
                                                        >
                                                            Kaikki ({LEVELS.length})
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={`td-switch-option${levelFilter === 'started' ? ' td-switch-option--active' : ''}`}
                                                            aria-pressed={levelFilter === 'started'}
                                                            onClick={() => setLevelFilter('started')}
                                                        >
                                                            Aloitetut ({progress.filter(p => isStarted(p)).length})
                                                        </button>
                                                    </div>
                                                    {levelFilter === 'started' && progress.every(p => !isStarted(p)) ? (
                                                        <p className="empty-message">Ei aloitettuja mantereita vielä.</p>
                                                    ) : (
                                                    <div className="td-levels">
                                                        {LEVELS.map(({ level, name: levelName }) => {
                                                            const progressEntry = progress.find(p => p.level === level)
                                                            if (!progressEntry) return null
                                                            if (levelFilter === 'started' && !isStarted(progressEntry)) return null
                                                            const sub = (submissions || []).find(sb => sb.completedLevel === progressEntry.id)
                                                            const status = progressEntry.level_status || 'incomplete'
                                                            // One book per stop on the continent's route. The teacher
                                                            // marks the whole continent, so they need to see which
                                                            // stops have been read and which have not.
                                                            const nodes = progressEntry.nodes || []
                                                            const booksDone = nodes.filter(n => n.current_progress >= 100).length
                                                            return (
                                                                <article key={level} id={`td-level-${s.id}-${level}`} className={`td-level td-level--${status}`}>
                                                                    <header className="td-level-head">
                                                                        <h3>
                                                                            <span className={`td-cell td-cell--${status} td-cell--marker`} aria-hidden="true">{level}</span>
                                                                            {levelName}
                                                                        </h3>
                                                                        <select
                                                                            className={`level-status-select status-${status}`}
                                                                            value={status}
                                                                            onChange={e => handleLevelStatusChange(s.id, level, e.target.value)}
                                                                            aria-label={`${levelName}: tila`}
                                                                        >
                                                                            {LEVEL_STATUS.map(({ status: value, label }) => (
                                                                                <option key={value} value={value}>{label}</option>
                                                                            ))}
                                                                        </select>
                                                                    </header>

                                                                    {nodes.length > 0 && (
                                                                        <div className="node-list">
                                                                            <div className="node-list-header">
                                                                                Kirjat: {booksDone}/{nodes.length} luettu
                                                                            </div>
                                                                            {nodes.map(node => {
                                                                                const pct = node.current_progress || 0
                                                                                const isDone = pct >= 100
                                                                                const isStarted = pct > 0 || !!node.book
                                                                                const book = books.find(b => b?.id === node.book)
                                                                                const title = node.book_title || book?.title
                                                                                const state = isDone ? 'done' : (isStarted ? 'started' : 'empty')
                                                                                return (
                                                                                    <div key={node.node_index} className={`node-row node-row--${state}`}>
                                                                                        <span className="node-row-index">{node.node_index}</span>
                                                                                        <span className="node-row-title">
                                                                                            {title || <em>Ei kirjaa valittuna</em>}
                                                                                        </span>
                                                                                        <span className="node-row-pct">
                                                                                            {/* A slot with no book has nothing read to count. */}
                                                                                            {isDone ? 'Luettu' : (title || pct > 0) && `${pct} %`}
                                                                                        </span>
                                                                                    </div>
                                                                                )
                                                                            })}
                                                                        </div>
                                                                    )}

                                                                    {sub ? (
                                                                        <dl className="submission-qa">
                                                                            {[1, 2, 3].map(n => (
                                                                                <div key={n} className="submission-pair">
                                                                                    <dt>{sub[`question${n}`]}</dt>
                                                                                    <dd>{sub[`answer${n}`]}</dd>
                                                                                </div>
                                                                            ))}
                                                                        </dl>
                                                                    ) : (
                                                                        <p className="submission-none">Ei palautusta tältä tasolta.</p>
                                                                    )}
                                                                </article>
                                                            )
                                                        })}
                                                    </div>
                                                    )}
                                                    </>
                                                ) : (
                                                    <p className="empty-message">Ei edistymistä vielä.</p>
                                                )}
                                            </div>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                )}
            </section>
        </div>
    )
}

export default StudentManager
