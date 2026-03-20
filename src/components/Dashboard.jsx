import React, { useState, useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { formatAmount, formatDate } from '../services/store.js'
import styles from './Dashboard.module.css'

const COLORS = [
  '#4ade80', '#60a5fa', '#fbbf24', '#f87171', '#a78bfa',
  '#34d399', '#fb923c', '#e879f9', '#2dd4bf', '#f472b6',
  '#818cf8', '#a3e635',
]

const IGNORED = ['Transfer', 'Ignore']

function getDateRange(txs, range) {
  const now = new Date()
  if (range === 'mtd') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return txs.filter(t => new Date(t.posted * 1000) >= start)
  }
  if (range === 'ytd') {
    const start = new Date(now.getFullYear(), 0, 1)
    return txs.filter(t => new Date(t.posted * 1000) >= start)
  }
  return txs
}

export default function Dashboard({ transactions, onNavigate, onRefresh }) {
  const [range, setRange] = useState('mtd')
  const [selectedCategory, setSelectedCategory] = useState(null)

  const filtered = useMemo(() => getDateRange(transactions, range), [transactions, range])

  // Bank account transactions only for income/expense analysis
  const bankTxs = useMemo(() =>
    filtered.filter(t => t.account_type !== 'credit'),
    [filtered]
  )

  const creditTxs = useMemo(() =>
    filtered.filter(t => t.account_type === 'credit'),
    [filtered]
  )

  // Summary numbers
  const totalIn = bankTxs
    .filter(t => t.amount > 0 && !IGNORED.includes(t.category))
    .reduce((s, t) => s + t.amount, 0)

  const totalOut = bankTxs
    .filter(t => t.amount < 0 && !IGNORED.includes(t.category))
    .reduce((s, t) => s + Math.abs(t.amount), 0)

  const creditSpend = creditTxs
    .filter(t => t.amount < 0 && !IGNORED.includes(t.category))
    .reduce((s, t) => s + Math.abs(t.amount), 0)

  // Unique accounts with balances
  const accounts = useMemo(() => {
    const seen = new Map()
    for (const t of transactions) {
      if (!seen.has(t.account_id)) {
        seen.set(t.account_id, { name: t.account_name, type: t.account_type })
      }
    }
    return [...seen.values()]
  }, [transactions])

  // Spending by category (expenses only, no ignored)
  const categoryData = useMemo(() => {
    const map = {}
    for (const t of filtered) {
      if (t.amount >= 0) continue
      if (IGNORED.includes(t.category)) continue
      const cat = t.category || 'Uncategorized'
      if (cat === 'Income') continue
      map[cat] = (map[cat] || 0) + Math.abs(t.amount)
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value }))
  }, [filtered])

  const uncategorizedCount = filtered.filter(t => !t.category || t.category === 'Uncategorized').length

  // Transactions for selected category
  const categoryTxs = useMemo(() => {
    if (!selectedCategory) return []
    return filtered.filter(t => (t.category || 'Uncategorized') === selectedCategory)
  }, [filtered, selectedCategory])

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const { name, value } = payload[0].payload
    return (
      <div className={styles.tooltip}>
        <div className={styles.tooltipName}>{name}</div>
        <div className={styles.tooltipValue}>{formatAmount(value)}</div>
      </div>
    )
  }

  return (
    <div className={styles.dashboard}>
      {/* Header */}
      <div className={styles.topBar}>
        <h2 className={styles.pageTitle}>Overview</h2>
        <div className={styles.rangeToggle}>
          {['mtd', 'ytd', 'all'].map(r => (
            <button
              key={r}
              className={`${styles.rangeBtn} ${range === r ? styles.rangeActive : ''}`}
              onClick={() => setRange(r)}
            >
              {r === 'mtd' ? 'This Month' : r === 'ytd' ? 'This Year' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      {uncategorizedCount > 0 && (
        <div className={styles.reviewBanner} onClick={() => onNavigate('review')}>
          <span>⚠ {uncategorizedCount} transaction{uncategorizedCount !== 1 ? 's' : ''} need categorization</span>
          <span className={styles.reviewLink}>Review →</span>
        </div>
      )}

      {/* Summary cards */}
      <div className={styles.cards}>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Money In</div>
          <div className={`${styles.cardValue} ${styles.green}`}>{formatAmount(totalIn)}</div>
          <div className={styles.cardSub}>Bank accounts</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Money Out</div>
          <div className={`${styles.cardValue} ${styles.red}`}>{formatAmount(totalOut)}</div>
          <div className={styles.cardSub}>Bank accounts</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Credit Spend</div>
          <div className={`${styles.cardValue} ${styles.yellow}`}>{formatAmount(creditSpend)}</div>
          <div className={styles.cardSub}>Credit cards</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Net</div>
          <div className={`${styles.cardValue} ${totalIn - totalOut >= 0 ? styles.green : styles.red}`}>
            {formatAmount(totalIn - totalOut)}
          </div>
          <div className={styles.cardSub}>In − out</div>
        </div>
      </div>

      <div className={styles.lower}>
        {/* Pie chart */}
        <div className={styles.chartSection}>
          <div className={styles.sectionTitle}>Spending by Category</div>
          {categoryData.length === 0 ? (
            <div className={styles.empty}>No spending data yet. Categorize some transactions first.</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={2}
                  dataKey="value"
                  onClick={(entry) => setSelectedCategory(
                    selectedCategory === entry.name ? null : entry.name
                  )}
                  cursor="pointer"
                >
                  {categoryData.map((entry, i) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[i % COLORS.length]}
                      opacity={selectedCategory && selectedCategory !== entry.name ? 0.3 : 1}
                      stroke={selectedCategory === entry.name ? '#fff' : 'none'}
                      strokeWidth={selectedCategory === entry.name ? 2 : 0}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}

          {/* Legend */}
          <div className={styles.legend}>
            {categoryData.map((entry, i) => (
              <div
                key={entry.name}
                className={`${styles.legendItem} ${selectedCategory === entry.name ? styles.legendActive : ''}`}
                onClick={() => setSelectedCategory(selectedCategory === entry.name ? null : entry.name)}
              >
                <span className={styles.legendDot} style={{ background: COLORS[i % COLORS.length] }} />
                <span className={styles.legendName}>{entry.name}</span>
                <span className={styles.legendAmt}>{formatAmount(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Drill-down or accounts */}
        <div className={styles.rightSection}>
          {selectedCategory ? (
            <div className={styles.drillDown}>
              <div className={styles.drillHeader}>
                <div className={styles.sectionTitle}>{selectedCategory}</div>
                <button className={styles.closeBtn} onClick={() => setSelectedCategory(null)}>✕</button>
              </div>
              <div className={styles.txList}>
                {categoryTxs.map(tx => (
                  <div key={tx.id} className={styles.txRow}>
                    <div className={styles.txDesc}>{tx.description}</div>
                    <div className={styles.txMeta}>
                      <span className={styles.txDate}>{formatDate(tx.posted)}</span>
                      <span className={`${styles.txAmt} ${tx.amount >= 0 ? styles.green : styles.red}`}>
                        {tx.amount >= 0 ? '+' : ''}{formatAmount(tx.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.accounts}>
              <div className={styles.sectionTitle}>Accounts</div>
              <div className={styles.accountList}>
                {accounts.length === 0 ? (
                  <div className={styles.empty}>No accounts synced yet.</div>
                ) : (
                  accounts.map((acc, i) => (
                    <div key={i} className={styles.accountRow}>
                      <div>
                        <div className={styles.accountName}>{acc.name}</div>
                        <div className={styles.accountType}>{acc.type}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
