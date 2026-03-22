import React, { useState } from 'react'
import { exchangeSetupToken, fetchAccounts, getStoredAccessUrl, clearStoredData } from '../services/simplefin.js'
import { mergeTransactions } from '../services/store.js'
import { loadTestData } from '../services/testData.js'
import styles from './Setup.module.css'

export default function Setup({ onConnected, isReconnect }) {
  const [token, setToken] = useState('')
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [log, setLog] = useState([])
  const [dateRange, setDateRange] = useState('30')

  const addLog = (msg) => setLog(l => [...l, msg])

  const handleTestData = () => {
    loadTestData()
    onConnected()
  }

  const handleConnect = async () => {
    if (!token.trim()) return
    setStatus('loading')
    setError('')
    setLog([])

    try {
      addLog('Exchanging setup token...')
      const accessUrl = await exchangeSetupToken(token)
      addLog('✓ Got access URL')

      const daysAgo = parseInt(dateRange)
      const startDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
      addLog(`Fetching transactions from last ${daysAgo} days...`)

      const data = await fetchAccounts(accessUrl, startDate)
      addLog(`✓ Found ${data.accounts?.length || 0} account(s)`)

      let txCount = 0
      for (const acc of data.accounts || []) {
        txCount += acc.transactions?.length || 0
        addLog(`  · ${acc.name}: ${acc.transactions?.length || 0} transactions, balance ${acc.balance}`)
      }

      addLog(`Merging ${txCount} transactions...`)
      mergeTransactions(data.accounts || [])
      addLog('✓ Done')

      setStatus('success')
      setTimeout(() => onConnected(), 800)
    } catch (err) {
      console.error(err)
      setError(err.message)
      setStatus('error')
    }
  }

  const handleSync = async () => {
    const accessUrl = getStoredAccessUrl()
    if (!accessUrl) return
    setStatus('loading')
    setError('')
    setLog([])

    try {
      const daysAgo = parseInt(dateRange)
      const startDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
      addLog(`Fetching last ${daysAgo} days...`)

      const data = await fetchAccounts(accessUrl, startDate)
      addLog(`✓ Found ${data.accounts?.length || 0} account(s)`)

      for (const acc of data.accounts || []) {
        addLog(`  · ${acc.name}: ${acc.transactions?.length || 0} transactions`)
      }

      mergeTransactions(data.accounts || [])
      addLog('✓ Merged — existing categories preserved')

      setStatus('success')
      setTimeout(() => onConnected(), 600)
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  const handleReset = () => {
    clearStoredData()
    window.location.reload()
  }

  return (
    <div className={styles.setup}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>
            {isReconnect ? 'Sync Data' : 'Connect SimpleFIN'}
          </h1>
          <p className={styles.subtitle}>
            {isReconnect
              ? 'Pull fresh transactions or connect a new token.'
              : 'Paste your SimpleFIN setup token to get started. Your data never leaves this device.'}
          </p>
        </div>

        {!isReconnect && (
          <>
            <button className={styles.testBtn} onClick={handleTestData}>
              Try with sample data →
            </button>

            <div className={styles.divider}>or connect your bank</div>

            <div className={styles.howTo}>
              <p className={styles.howToTitle}>How to get your token:</p>
              <ol className={styles.steps}>
                <li>Go to <a href="https://beta-bridge.simplefin.org" target="_blank" rel="noreferrer">beta-bridge.simplefin.org</a></li>
                <li>Sign up / log in ($15/year)</li>
                <li>Connect your bank accounts</li>
                <li>Click "Get API Token" and copy it</li>
              </ol>
            </div>
          </>
        )}

        <div className={styles.field}>
          <label className={styles.label}>Date Range</label>
          <select
            className={styles.select}
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
          >
            <option value="30">Last 30 days</option>
            <option value="60">Last 60 days</option>
            <option value="90">Last 90 days (max)</option>
          </select>
        </div>

        {!isReconnect && (
          <div className={styles.field}>
            <label className={styles.label}>Setup Token</label>
            <textarea
              className={styles.tokenInput}
              placeholder="Paste your SimpleFIN setup token here..."
              value={token}
              onChange={e => setToken(e.target.value)}
              rows={3}
            />
          </div>
        )}

        {log.length > 0 && (
          <div className={styles.log}>
            {log.map((line, i) => (
              <div key={i} className={styles.logLine}>{line}</div>
            ))}
          </div>
        )}

        {error && (
          <div className={styles.error}>
            <strong>Error:</strong> {error}
            <div className={styles.errorHint}>
              Check that your token is valid and hasn't already been used. Setup tokens are one-time use.
            </div>
          </div>
        )}

        <div className={styles.actions}>
          {isReconnect ? (
            <button
              className={styles.primaryBtn}
              onClick={handleSync}
              disabled={status === 'loading'}
            >
              {status === 'loading' ? 'Syncing...' : 'Sync Now'}
            </button>
          ) : (
            <button
              className={styles.primaryBtn}
              onClick={handleConnect}
              disabled={status === 'loading' || !token.trim()}
            >
              {status === 'loading' ? 'Connecting...' : 'Connect'}
            </button>
          )}

          {isReconnect && (
            <>
              <div className={styles.divider}>or</div>
              <div className={styles.field}>
                <label className={styles.label}>New Setup Token</label>
                <textarea
                  className={styles.tokenInput}
                  placeholder="Paste a new setup token to re-authenticate..."
                  value={token}
                  onChange={e => setToken(e.target.value)}
                  rows={2}
                />
              </div>
              {token.trim() && (
                <button
                  className={styles.primaryBtn}
                  onClick={handleConnect}
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? 'Connecting...' : 'Connect New Token'}
                </button>
              )}
            </>
          )}
        </div>

        {isReconnect && (
          <button className={styles.resetBtn} onClick={handleReset}>
            Reset all data
          </button>
        )}
      </div>
    </div>
  )
}
