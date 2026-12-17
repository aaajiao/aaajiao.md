import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The two typefaces, served from this site instead of Google Fonts. Same
// families, weights and subsets as before; `unicode-range` keeps the browser
// to the files a page needs (Latin, for this archive).
import '@fontsource/dm-mono/400.css'
import '@fontsource/dm-mono/500.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/400-italic.css'
import '@fontsource/ibm-plex-sans/500.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
