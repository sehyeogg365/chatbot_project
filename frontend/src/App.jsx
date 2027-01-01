import { useState } from 'react'
import Sidebar from './components/Sidebar'
import Chat from './components/Chat'
import Manual from './pages/Manual'
import QuestionGuide from './pages/QuestionGuide'
import Architecture from './pages/Architecture'
import DataInsights from './pages/DataInsights'
import Report from './pages/Report'
import { Login, Weekly } from './pages/Preview'
import styles from './App.module.css'

const PAGES = {
  weekly: Weekly,
  manual:       Manual,
  guide:        QuestionGuide,
  architecture: Architecture,
  insights:     DataInsights,
  report:       Report,
  chat:         Chat,
}

export default function App() {
  const [page, setPage] = useState('chat')
  const Page = PAGES[page]

  return (
    <div className={styles.appLayout}>
      <header className={styles.account}>
        <button onClick={() => setPage('login')}>로그인</button>
        <button className={styles.signup} onClick={() => setPage('signup')}>회원가입</button>
      </header>
      <Sidebar current={page} onNavigate={setPage} />
      <main className={styles.main}>
        {page === 'login' || page === 'signup'
          ? <Login key={page} join={page === 'signup'} onNavigate={setPage} />
          : <Page />}
      </main>
    </div>
  )
}
