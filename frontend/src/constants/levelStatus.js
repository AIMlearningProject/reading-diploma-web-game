/**
 * The four states of a pupil's continent (progress.level_status), in the
 * teacher's words. One list, read by the roster, its review queue, the status
 * select and the legend, so a state is called the same everywhere on the
 * teacher's side. The pupil's own dashboard words them for the pupil, see
 * components/voyage/VoyageRoute.jsx.
 */
const LEVEL_STATUS = [
    { status: 'incomplete', label: 'Suorittamatta' },
    { status: 'complete', label: 'Suoritettu' },
    { status: 'resubmit', label: 'Hylätty' },
    { status: 'reviewed', label: 'Hyväksytty' },
]

const LEVEL_STATUS_LABEL = Object.fromEntries(LEVEL_STATUS.map(({ status, label }) => [status, label]))

export { LEVEL_STATUS, LEVEL_STATUS_LABEL }
