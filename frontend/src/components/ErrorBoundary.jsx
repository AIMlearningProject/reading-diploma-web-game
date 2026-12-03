import { Component } from 'react'
import NotFoundPage from '../pages/NotFoundPage'
import FundingNotice from './FundingNotice'

// Catches a render error anywhere in the app and shows the crash page instead
// of a blank screen. It sits outside the router, so the crash page uses plain
// links. Errors inside the Phaser game loop are not render errors and do not
// reach it.
class ErrorBoundary extends Component {
    static getDerivedStateFromError() {
        return { crashed: true }
    }

    constructor(props) {
        super(props)
        this.state = { crashed: false }
    }

    componentDidCatch(error, info) {
        console.error('Render error caught by ErrorBoundary:', error, info.componentStack)
    }

    render() {
        if (!this.state.crashed) return this.props.children
        return (
            <div className="app-frame">
                <NotFoundPage variant="crash" />
                <FundingNotice strip />
            </div>
        )
    }
}

export default ErrorBoundary
