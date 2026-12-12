import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import './TeacherProfileCard.css'
import { updateTeacherName } from '../services/api'

/* ── TeacherProfileCard ────────────────────────────────────── */
function TeacherProfileCard({ setShowTransferPopup, setShowAccountDeletionPopup }) {
    const { user } = useAuth()
    const [editing, setEditing] = useState(false)
    const [name, setName] = useState(user?.name || '')
    const [saving, setSaving] = useState(false)
    const [toast, setToast] = useState(null)

    const showToast = (message, type = 'success') => {
        setToast({ message, type })
        setTimeout(() => {
            setToast(null)
            if (type === 'success') window.location.reload()
        }, 1700)
    }

    const handleSave = async () => {
        const body = {}
        if (name.trim() !== (user?.name || '')) body.name = name.trim()

        if (Object.keys(body).length === 0) {
            setEditing(false)
            return
        }

        setSaving(true)
        try {
            await updateTeacherName(user.id, name.trim())
            showToast('Profiili päivitetty!')
        } catch (err) {
            showToast(err?.message || 'Yhteysvirhe')
        } finally {
            setSaving(false)
        }
    }

    const initial = (user?.name || user?.email || 'O').trim().charAt(0).toUpperCase()

    const handleCancel = () => {
        setName(user?.name || '')
        setEditing(false)
    }

    return (
        <div className="td-profile">
            {toast && (
                <div className={`profile-toast profile-toast--${toast.type}`} role="status">
                    {toast.message}
                </div>
            )}

            <section className="dashboard-section td-profile-card" aria-label="Tiedot">
                {editing ? (
                    <div className="profile-edit">
                        <div className="form-group">
                            <label htmlFor="td-profile-name">Nimi</label>
                            <input
                                id="td-profile-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="profile-input"
                                autoFocus
                            />
                        </div>
                        <p className="td-note">Oppilaat kirjoittavat tämän nimen kirjautuessaan.</p>
                        <div className="profile-edit-actions">
                            <button className="add-button" onClick={handleSave} disabled={saving}>
                                {saving ? 'Tallennetaan...' : 'Tallenna'}
                            </button>
                            <button className="cancel-button" onClick={handleCancel} disabled={saving}>
                                Peruuta
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="profile-view">
                        <span className="td-profile-initial" aria-hidden="true">{initial}</span>
                        <div className="profile-info">
                            <p className="profile-name">{user?.name}</p>
                            <p className="profile-email">{user?.email}</p>
                        </div>
                        <button type="button" className="edit-profile-button" onClick={() => setEditing(true)}>
                            Muokkaa nimeä
                        </button>
                    </div>
                )}
            </section>

            {/* The two errands side by side under who the teacher is. */}
            <div className="td-profile-errands">
                <section className="dashboard-section td-profile-card" aria-labelledby="td-transfer-title">
                    <h2 id="td-transfer-title">Oppilaiden siirrot</h2>
                    <p className="td-profile-text">Lähetä oppilaasi toiselle opettajalle ja vastaa sinulle lähetettyihin pyyntöihin.</p>
                    <button type="button" className="open-transfer-requests-button" onClick={() => setShowTransferPopup(true)}>
                        Avaa siirtopyynnöt
                    </button>
                </section>

                <section className="dashboard-section td-profile-card td-profile-card--danger" aria-labelledby="td-delete-title">
                    <h2 id="td-delete-title">Käyttäjätilin poisto</h2>
                    <p className="td-profile-text">Siirtämättömien oppilaiden tiedot poistetaan tilisi mukana. Siirrä oppilaasi ensin.</p>
                    <button type="button" className="delete-profile-button" onClick={() => setShowAccountDeletionPopup(true)}>
                        Poista käyttäjä
                    </button>
                </section>
            </div>
        </div>
    )
}

export default TeacherProfileCard
