import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Style layers in cascade order (Blueprint Glass, shared with cyberpsyon.com
// and CertRx). Fonts are self-hosted in public/fonts.
import './styles/tokens.css'
import './styles/base.css'
import './styles/ui.css'
import './styles/shell.css'
import './styles/checker.css'
import './styles/results.css'
import './styles/generator.css'
import './styles/explainer.css'
import App from './components/App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
