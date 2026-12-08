import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { BUDDIES, BuddyIcon } from '../components/BuddyAvatar'
import InkIcon from '../components/ink/InkIcon'
import InkFilter from '../components/ink/InkFilter'
import CampScene from '../components/camp/CampScene'
import BuddyPicker from '../components/camp/BuddyPicker'
import homeBG from '../assets/HomeBG1.jpg'
import siteBoat from '../assets/siteBoat.png'
import playIcon from '../assets/icons/play.png'
import swapIcon from '../assets/icons/swap_pair.png'
import doorIcon from '../assets/icons/door.png'
import VoyageRoute from '../components/voyage/VoyageRoute'
import SceneGameModal from '../components/minigames/SceneGameModal'
import items from '../game/data/items'
import { miniGameById } from '../game/data/miniGames'
import './StudentDashboard.css'
import {
    fetchProgress,
    fetchRewards,
    updateUserAvatar,
} from '../services/api'

function StudentDashboard() {
    const { user, logout, checkAuth } = useAuth()
    const navigate = useNavigate()
    const [progress, setProgress] = useState([])
    const [rewards, setRewards] = useState([])
    const [loading, setLoading] = useState(true)
    const [buddySelecting, setBuddySelecting] = useState(false)
    const [selectedBuddy, setSelectedBuddy] = useState('')
    const [buddySaving, setBuddySaving] = useState(false)
    const [buddyError, setBuddyError] = useState('')
    const [openSceneGame, setOpenSceneGame] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const [prog, rew] = await Promise.all([
                    fetchProgress(),
                    fetchRewards(),
                ])

                setProgress(prog)
                setRewards(Array.isArray(rew) ? rew : [])
            } finally {
                setLoading(false)
            }
        }

        load()
    }, [])

    const handleLogout = async () => {
        await logout()
        navigate('/')
    }

    const handlePlay = () => {
        navigate('/game')
    }

    const handleBuddySave = async () => {
        if (!selectedBuddy) return
        setBuddySaving(true)
        setBuddyError('')
        try {
            await updateUserAvatar(user.id, selectedBuddy)
            await checkAuth()
            setBuddySelecting(false)
        } catch (err) {
            setBuddyError(err?.message || 'Yhteysvirhe')
        } finally {
            setBuddySaving(false)
        }
    }

    // The backpack and the scene mini-games share the rewards table;
    // reward_type is what tells them apart.
    const ownedItemIds = new Set(
        rewards.filter(r => r.reward_type === 'item').map(r => String(r.name))
    )
    const sceneGames = rewards
        .filter(r => r.reward_type === 'scene-game')
        .map(r => ({ id: r.id, game: miniGameById(String(r.name)) }))
        .filter(entry => entry.game)

    const completedCount = progress.filter(p => p.level_status === 'complete' || p.level_status === 'reviewed').length
    const hasBuddy = !!user?.avatar
    const showPicker = !hasBuddy || buddySelecting

    return (
        <div
            className="student-dashboard"
            style={{ '--page-art': `url(${homeBG})` }}
        >
            <InkFilter />
            <header className="student-header">
                <h1>
                    <img className="student-header-boat" src={siteBoat} alt="" width="75" height="73" />
                    <span>Matkapäiväkirja</span>
                </h1>
                <div className="header-right">
                    {hasBuddy && <BuddyIcon buddyId={user.avatar} size={38} />}
                    <span className="sd-header-name">{user?.name}</span>
                    <button className="logout-button ink-shape ink-shape--thin ink-drop" onClick={handleLogout}>
                        <InkIcon src={doorIcon} size={26} />
                        Kirjaudu ulos
                    </button>
                </div>
            </header>

            {loading ? (
                <p className="loading-text">Ladataan...</p>
            ) : (
                <main className="student-content">
                    {/* The camp's sign is the camp's title, before a buddy is picked
                        (BuddyPicker) and after (CampScene), in the same place. */}
                    <section className={`sd-camp${hasBuddy ? '' : ' sd-camp--picking'}`} aria-label="Seikkailuleiri">
                        {showPicker ? (
                            <BuddyPicker selected={selectedBuddy} onSelect={setSelectedBuddy}>
                                {buddyError && <p className="avatar-error">{buddyError}</p>}
                                <button
                                    className="play-button ink-shape ink-shape--thin ink-drop"
                                    onClick={handleBuddySave}
                                    disabled={!selectedBuddy || buddySaving}
                                >
                                    {buddySaving ? 'Tallennetaan...' : 'Tallenna'}
                                </button>
                                {buddySelecting && (
                                    <button className="change-avatar-button ink-shape ink-shape--thin ink-drop" onClick={() => setBuddySelecting(false)}>
                                        Peruuta
                                    </button>
                                )}
                            </BuddyPicker>
                        ) : (
                            <CampScene
                                buddy={user.avatar}
                                buddyName={BUDDIES.find(b => b.id === user.avatar)?.name ?? user.avatar}
                                playerName={user.name}
                            >
                                <button
                                    className="change-avatar-button ink-shape ink-shape--thin ink-drop"
                                    onClick={() => {
                                        setSelectedBuddy(user.avatar)
                                        setBuddySelecting(true)
                                    }}
                                >
                                    <InkIcon src={swapIcon} size={20} />
                                    Kutsu toinen kaveri
                                </button>
                            </CampScene>
                        )}
                    </section>

                    <section className="dashboard-section ink-shape ink-drop sd-voyage" aria-labelledby="sd-voyage-title">
                        <div className="sd-voyage-head">
                            <h2 id="sd-voyage-title">Matkakirja</h2>
                            <p className="sd-voyage-count">
                                <strong>{completedCount}</strong>
                                <span>/ 8 matkaa tehty</span>
                            </p>
                        </div>
                        {/* The ink play icon, not the ▶ character: phones draw that
                            as a coloured emoji. */}
                        <button
                            className="play-button sd-play-button ink-shape ink-shape--thin ink-drop"
                            onClick={hasBuddy ? handlePlay : undefined}
                            disabled={!hasBuddy}
                        >
                            <InkIcon src={playIcon} size={20} />
                            {completedCount > 0 || progress.some(p => p.current_progress > 0) ? 'Jatka matkaa' : 'Aloita matka'}
                        </button>
                        {!hasBuddy && <p className="sd-play-note">Valitse ensin seikkailukaveri leiriin.</p>}
                        <VoyageRoute progress={progress} />
                    </section>

                    {sceneGames.length > 0 && (
                        <section className="dashboard-section ink-shape ink-drop sd-scene-games-section">
                            <h2>Kohtausten pelit</h2>
                            <div className="sd-scene-games">
                                {sceneGames.map(({ id, game }) => (
                                    <button
                                        key={id}
                                        type="button"
                                        className="sd-scene-game ink-shape ink-shape--thin ink-drop"
                                        disabled={!game.module}
                                        onClick={() => setOpenSceneGame(game)}
                                    >
                                        <span className="sd-scene-game-disc ink-shape ink-shape--round ink-shape--thin">
                                            <InkIcon src={game.icon} size={34} />
                                        </span>
                                        <span className="sd-scene-game-name">{game.name}</span>
                                        <span className="sd-scene-game-pitch">
                                            {game.module ? <><InkIcon src={playIcon} size={20} />Pelaa</> : 'Tulossa pian'}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    <section className="dashboard-section ink-shape ink-drop sd-backpack-section">
                        <div className="sd-backpack-head">
                            <h2>Reppu</h2>
                            <p className="sd-backpack-lead">
                                Esineitä löytyy matkan varrelta. Jollakin toisella mantereella niistä on apua.
                            </p>
                        </div>
                        <ul className="sd-backpack-grid">
                            {items.map((item) => {
                                const isOwned = ownedItemIds.has(item.id)
                                return (
                                    <li
                                        key={item.id}
                                        className={`sd-item${isOwned ? '' : ' sd-item--missing'}`}
                                    >
                                        <span className="sd-item-slot ink-shape ink-shape--round ink-shape--thin">
                                            {isOwned ? (
                                                <InkIcon src={item.icon[96]} size={96} />
                                            ) : (
                                                <span className="sd-item-mark" aria-hidden="true">?</span>
                                            )}
                                        </span>
                                        <span className="sd-item-name">
                                            {isOwned ? item.name : 'Vielä löytämättä'}
                                        </span>
                                        {isOwned && <span className="sd-item-desc">{item.desc}</span>}
                                    </li>
                                )
                            })}
                        </ul>
                    </section>
                </main>
            )}
            {openSceneGame && (
                <SceneGameModal game={openSceneGame} buddy={user?.avatar} onClose={() => setOpenSceneGame(null)} />
            )}
        </div>
    )
}

export default StudentDashboard
