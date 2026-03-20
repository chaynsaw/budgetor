import React, { useState, useMemo } from 'react'
import { categorizeTransaction, getCategories, formatAmount, formatDate } from '../services/store.js'
import styles from './Transactions.module.css'

export default function Transactions({ transactions, onRefresh }) {
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('all')
  const [filterAccount, setFilterAccount] = useState('all')
  const [sortBy, setSortBy] = useState('date')
  const [editingId, setEditingId] = useState(null)
  const [editCat, setEditCat] = useState('')

  const categories = getCategories()

  const accounts = useMemo(() => {
    const seen = new Set()
    transactions.forEach(t => seen.add(t.account_name))
    return [...seen]
  }, [transactions])

  const filtered = useMemo(() => {
    let txs = [...transactions]

    if (search) {
      const lower = search.toLowerCase()
      txs = txs.filter(t => t.description?.toLowerCase().includes(lower))
    }

    if (filterCat !== 'all') {
      txs = txs.filter(t => (t.category || 'Uncategorized') === filterCat)
    }

    if (filterAccount !== 'all') {
      txs = txs.filter(t => t.account_name === filterAccount)
    }

    if (sortBy === 'date') txs.sort((a, b) => b.posted - a.posted)
    if (sortBy === 'amount') txs.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
    if (sortBy === 'description') txs.sort((a, b) => a.description?.localeCompare(b.description))

    return txs
  }, [transactions, search, filterCat, filterAccount, sortBy])

  const handleEdit = (tx) => {
    setEditingId(tx.id)
    setEditCat(tx.category || 'Uncategorized')
  }

  const handleSave = (tx) => {
    categorizeTransaction(tx.id, editCat, 'user', true)
    setEditingId(null)
    onRefresh()
  }

  const sourceIcon = (by) => {
    if (by === 'ai') return <span className={styles.sourceAi} title="AI categorized">AI</span>
    if (by === 'rule') return <span className={styles.sourceRule} title="Auto-rule">R</span>
    if (by === 'user') return <span className={styles.sourceUser} title="User confirmed">✓</span>
    return null
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2 className={styles.title}>All Transactions</h2>
        <span className={styles.count}>{filtered.length} of {transactions.length}</span>
      </div>

      <div className={styles.filters}>
        <input
          className={styles.search}
          placeholder="Search descriptions..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className={styles.select} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className={styles.select} value={filterAccount} onChange={e => setFilterAccount(e.target.value)}>
          <option value="all">All accounts</option>
          {accounts.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className={styles.select} value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="date">Sort: Date</option>
          <option value="amount">Sort: Amount</option>
          <option value="description">Sort: Name</option>
        </select>
      </div>

      <div className={styles.table}>
        <div className={styles.thead}>
          <div className={styles.colDate}>Date</div>
          <div className={styles.colDesc}>Description</div>
          <div className={styles.colAccount}>Account</div>
          <div className={styles.colCat}>Category</div>
          <div className={styles.colAmt}>Amount</div>
          <div className={styles.colSrc}></div>
        </div>

        <div className={styles.tbody}>
          {filtered.map(tx => (
            <div key={tx.id} className={`${styles.row} ${tx.pending ? styles.pendingRow : ''}`}>
              <div className={styles.colDate}>{formatDate(tx.posted)}</div>
              <div className={styles.colDesc}>
                <span className={styles.desc}>{tx.description}</span>
                {tx.pending && <span className={styles.pendingTag}>pending</span>}
              </div>
              <div className={styles.colAccount}>{tx.account_name}</div>
              <div className={styles.colCat}>
                {editingId === tx.id ? (
                  <div className={styles.editCat}>
                    <select
                      className={styles.editSelect}
                      value={editCat}
                      onChange={e => setEditCat(e.target.value)}
                      autoFocus
                    >
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button className={styles.saveBtn} onClick={() => handleSave(tx)}>✓</button>
                    <button className={styles.cancelBtn} onClick={() => setEditingId(null)}>✕</button>
                  </div>
                ) : (
                  <span
                    className={`${styles.catTag} ${!tx.category || tx.category === 'Uncategorized' ? styles.catUncat : ''}`}
                    onClick={() => handleEdit(tx)}
                    title="Click to edit"
                  >
                    {tx.category || 'Uncategorized'}
                  </span>
                )}
              </div>
              <div className={`${styles.colAmt} ${tx.amount >= 0 ? styles.green : styles.red}`}>
                {tx.amount >= 0 ? '+' : ''}{formatAmount(tx.amount)}
              </div>
              <div className={styles.colSrc}>{sourceIcon(tx.categorized_by)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
