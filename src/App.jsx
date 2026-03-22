import React, { useState, useEffect } from 'react'
import Setup from './components/Setup.jsx'
import Dashboard from './components/Dashboard.jsx'
import ReviewQueue from './components/ReviewQueue.jsx'
import Transactions from './components/Transactions.jsx'
import { getStoredAccessUrl } from './services/simplefin.js'
import { getTransactions } from './services/store.js'
import styles from './App.module.css'

export default function App() {
  const [view, setView] = useState('dashboard')
  const [hasAccess, setHasAccess] = useState(false)
  const [transactions, setTransactions] = useState([])
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const txs = getTransactions()
    setHasAccess(!!getStoredAccessUrl() || txs.length > 0)
    setTransactions(txs)
  }, [refreshKey])

  const refresh = () => setRefreshKey(k => k + 1)

  const pendingCount = transactions.filter(t =>
    !t.category || t.category === 'Uncategorized'
  ).length

  if (!hasAccess) {
    return <Setup onConnected={refresh} />
  }

  return (
    <div className={styles.app}>
      <nav className={styles.nav}>
        <div className={styles.logo}>BUDGET</div>
        <div className={styles.navLinks}>
          <button
            className={`${styles.navBtn} ${view === 'dashboard' ? styles.active : ''}`}
            onClick={() => setView('dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`${styles.navBtn} ${view === 'review' ? styles.active : ''}`}
            onClick={() => setView('review')}
          >
            Review
            {pendingCount > 0 && (
              <span className={styles.badge}>{pendingCount}</span>
            )}
          </button>
          <button
            className={`${styles.navBtn} ${view === 'transactions' ? styles.active : ''}`}
            onClick={() => setView('transactions')}
          >
            All Transactions
          </button>
        </div>
        <button className={styles.syncBtn} onClick={() => setView('sync')}>
          ⟳ Sync
        </button>
      </nav>

      <main className={styles.main}>
        {view === 'dashboard' && (
          <Dashboard
            transactions={transactions}
            onNavigate={setView}
            onRefresh={refresh}
          />
        )}
        {view === 'review' && (
          <ReviewQueue
            transactions={transactions}
            onRefresh={refresh}
          />
        )}
        {view === 'transactions' && (
          <Transactions
            transactions={transactions}
            onRefresh={refresh}
          />
        )}
        {view === 'sync' && (
          <Setup
            isReconnect
            onConnected={() => { refresh(); setView('dashboard') }}
          />
        )}
      </main>
    </div>
  )
}
