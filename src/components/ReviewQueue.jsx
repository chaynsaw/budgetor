import React, { useState, useMemo } from 'react'
import {
  getTransactions, categorizeTransaction, getCategories,
  addCategory, addRule, applyAiSuggestions, formatAmount, formatDate
} from '../services/store.js'
import { categorizeWithAI, categorizeWithTestData } from '../services/ai.js'
import styles from './ReviewQueue.module.css'

export default function ReviewQueue({ transactions, onRefresh }) {
  const [categories, setCategories] = useState(getCategories())
  const [newCat, setNewCat] = useState('')
  const [selections, setSelections] = useState({})
  const [saveRule, setSaveRule] = useState({})
  const [saved, setSaved] = useState(new Set())
  const [aiStatus, setAiStatus] = useState(null) // null | 'loading' | 'done' | 'error'
  const [aiError, setAiError] = useState('')
  const [aiCount, setAiCount] = useState(0)

  const queue = useMemo(() => {
    const uncat = transactions.filter(t => !t.category || t.category === 'Uncategorized')
    const aiUnconfirmed = transactions.filter(t =>
      t.category && t.category !== 'Uncategorized' &&
      t.categorized_by === 'ai' && !t.user_confirmed
    )
    return [...uncat, ...aiUnconfirmed]
  }, [transactions])

  const ignored = useMemo(() =>
    transactions.filter(t => t.category === 'Ignore' || t.category === 'Transfer'),
    [transactions]
  )

  const aiPending = useMemo(() =>
    transactions.filter(t => t.categorized_by === 'ai' && !t.user_confirmed),
    [transactions]
  )

  const handleAICategorize = async () => {
    setAiStatus('loading')
    setAiError('')
    try {
      const suggestions = await categorizeWithAI(transactions)
      applyAiSuggestions(suggestions)
      setAiCount(suggestions.length)
      setAiStatus('done')
      onRefresh()
    } catch (err) {
      setAiError(err.message)
      setAiStatus('error')
    }
  }

  const handleTestCategorize = () => {
    const suggestions = categorizeWithTestData(transactions)
    applyAiSuggestions(suggestions)
    setAiCount(suggestions.length)
    setAiStatus('done')
    onRefresh()
  }

  const handleAcceptAll = () => {
    for (const tx of aiPending) {
      categorizeTransaction(tx.id, tx.category, 'user', true)
    }
    onRefresh()
  }

  const handleSelect = (txId, category) => {
    setSelections(s => ({ ...s, [txId]: category }))
  }

  const handleConfirm = (tx) => {
    const category = selections[tx.id] || tx.category
    if (!category) return
    categorizeTransaction(tx.id, category, 'user', true)
    if (saveRule[tx.id] && tx.description) {
      const pattern = tx.description.split(' ').slice(0, 3).join(' ')
      addRule(pattern, category, 'user')
    }
    setSaved(s => new Set([...s, tx.id]))
    onRefresh()
  }

  const handleAddCategory = () => {
    if (!newCat.trim()) return
    const cats = addCategory(newCat.trim())
    setCategories(cats)
    setNewCat('')
  }

  const pending = queue.filter(t => !saved.has(t.id))

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2 className={styles.title}>Review Queue</h2>
        <div className={styles.counts}>
          <span className={styles.pendingCount}>{pending.length} pending</span>
          {ignored.length > 0 && (
            <span className={styles.ignoredCount}>{ignored.length} ignored</span>
          )}
        </div>
      </div>

      {/* AI controls */}
      <div className={styles.aiBar}>
        <button
          className={styles.aiBtn}
          onClick={handleAICategorize}
          disabled={aiStatus === 'loading'}
        >
          {aiStatus === 'loading' ? 'Categorizing...' : '✦ Auto-categorize with AI'}
        </button>

        <button
          className={styles.testAiBtn}
          onClick={handleTestCategorize}
        >
          ⚡ Test categorize
        </button>

        {aiPending.length > 0 && (
          <button className={styles.acceptAllBtn} onClick={handleAcceptAll}>
            Accept all ({aiPending.length})
          </button>
        )}

        {aiStatus === 'done' && (
          <span className={styles.aiSuccess}>
            ✓ {aiCount} transactions categorized
          </span>
        )}

        {aiStatus === 'error' && (
          <span className={styles.aiError}>{aiError}</span>
        )}
      </div>

      {/* Add custom category */}
      <div className={styles.addCat}>
        <input
          className={styles.input}
          placeholder="Add custom category..."
          value={newCat}
          onChange={e => setNewCat(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
        />
        <button className={styles.addBtn} onClick={handleAddCategory}>Add</button>
      </div>

      {pending.length === 0 ? (
        <div className={styles.allDone}>
          <div className={styles.allDoneIcon}>✓</div>
          <div className={styles.allDoneText}>All caught up</div>
          <div className={styles.allDoneSub}>No transactions need review.</div>
        </div>
      ) : (
        <div className={styles.queue}>
          {pending.map(tx => {
            const suggestion = selections[tx.id] || tx.category || null
            return (
              <div key={tx.id} className={styles.txCard}>
                <div className={styles.txTop}>
                  <div className={styles.txInfo}>
                    <div className={styles.txDesc}>{tx.description || '(no description)'}</div>
                    <div className={styles.txMeta}>
                      <span className={styles.txDate}>{formatDate(tx.posted)}</span>
                      <span className={styles.txAccount}>{tx.account_name}</span>
                      {tx.pending && <span className={styles.pendingTag}>pending</span>}
                      {tx.categorized_by === 'ai' && (
                        <span className={styles.aiTag}>AI suggestion</span>
                      )}
                    </div>
                  </div>
                  <div className={`${styles.txAmt} ${tx.amount >= 0 ? styles.green : styles.red}`}>
                    {tx.amount >= 0 ? '+' : ''}{formatAmount(tx.amount)}
                  </div>
                </div>

                <div className={styles.catGrid}>
                  {categories.map(cat => (
                    <button
                      key={cat}
                      className={`${styles.catBtn} ${suggestion === cat ? styles.catSelected : ''}`}
                      onClick={() => handleSelect(tx.id, cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className={styles.txActions}>
                  <label className={styles.ruleCheck}>
                    <input
                      type="checkbox"
                      checked={!!saveRule[tx.id]}
                      onChange={e => setSaveRule(s => ({ ...s, [tx.id]: e.target.checked }))}
                    />
                    <span>Remember this for similar transactions</span>
                  </label>
                  <button
                    className={styles.confirmBtn}
                    disabled={!suggestion}
                    onClick={() => handleConfirm(tx)}
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Ignored transactions */}
      {ignored.length > 0 && (
        <div className={styles.ignoredSection}>
          <div className={styles.ignoredTitle}>Ignored / Transfers ({ignored.length})</div>
          <div className={styles.ignoredList}>
            {ignored.map(tx => (
              <div key={tx.id} className={styles.ignoredRow}>
                <div className={styles.ignoredDesc}>{tx.description}</div>
                <div className={styles.ignoredRight}>
                  <span className={styles.ignoredCat}>{tx.category}</span>
                  <span className={`${styles.ignoredAmt} ${tx.amount >= 0 ? styles.green : styles.red}`}>
                    {formatAmount(tx.amount)}
                  </span>
                  <button
                    className={styles.recedBtn}
                    onClick={() => {
                      categorizeTransaction(tx.id, 'Uncategorized', 'user', false)
                      onRefresh()
                    }}
                  >
                    Re-categorize
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
