import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { GameContainer } from './components/GameContainer'
import './styles/game.css'

createRoot(document.getElementById('root')!).render(<StrictMode><GameContainer /></StrictMode>)
