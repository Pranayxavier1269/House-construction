import React, { useCallback, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Login from './Login'
import { getToken, setToken } from './api'
import './styles.css'

function Root() {
  const [token, setTok] = useState(getToken())
  const signOut = useCallback(() => { setToken(null); setTok(null) }, [])
  return token ? <App onSignOut={signOut} /> : <Login onLogin={setTok} />
}

createRoot(document.getElementById('root')).render(<Root />)
