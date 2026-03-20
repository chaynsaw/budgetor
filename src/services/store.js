// Transaction store
// All categorization state lives here in localStorage

const TX_KEY = 'budget_transactions'
const RULES_KEY = 'budget_rules'
const CATS_KEY = 'budget_categories'

export const DEFAULT_CATEGORIES = [
  'Income',
  'Housing',
  'Groceries',
  'Dining Out',
  'Transportation',
  'Gas',
  'Shopping',
  'Entertainment',
  'Health',
  'Utilities',
  'Subscriptions',
  'Travel',
  'Personal Care',
  'Transfer',
  'Ignore',
  'Uncategorized',
]

// ── Categories ──────────────────────────────────────────────
export function getCategories() {
  const raw = localStorage.getItem(CATS_KEY)
  return raw ? JSON.parse(raw) : [...DEFAULT_CATEGORIES]
}

export function addCategory(name) {
  const cats = getCategories()
  if (!cats.includes(name)) {
    cats.push(name)
    localStorage.setItem(CATS_KEY, JSON.stringify(cats))
  }
  return cats
}

// ── Rules ────────────────────────────────────────────────────
// Rules: { id, pattern, category, created_by: 'user'|'ai' }
export function getRules() {
  const raw = localStorage.getItem(RULES_KEY)
  return raw ? JSON.parse(raw) : []
}

export function addRule(pattern, category, created_by = 'user') {
  const rules = getRules()
  const rule = {
    id: `rule_${Date.now()}`,
    pattern: pattern.toLowerCase(),
    category,
    created_by,
    created_at: new Date().toISOString(),
  }
  rules.push(rule)
  localStorage.setItem(RULES_KEY, JSON.stringify(rules))
  return rule
}

export function deleteRule(id) {
  const rules = getRules().filter(r => r.id !== id)
  localStorage.setItem(RULES_KEY, JSON.stringify(rules))
}

// Try to match a description against stored rules
export function matchRule(description) {
  const rules = getRules()
  const lower = description.toLowerCase()
  return rules.find(r => lower.includes(r.pattern)) || null
}

// ── Transactions ─────────────────────────────────────────────
export function getTransactions() {
  const raw = localStorage.getItem(TX_KEY)
  return raw ? JSON.parse(raw) : []
}

export function saveTransactions(txs) {
  localStorage.setItem(TX_KEY, JSON.stringify(txs))
}

// Merge incoming SimpleFIN transactions with existing stored ones
// Preserves existing categorization — never overwrites user decisions
export function mergeTransactions(incomingAccounts) {
  const existing = getTransactions()
  const existingMap = new Map(existing.map(t => [t.id, t]))

  const merged = []

  for (const account of incomingAccounts) {
    const accountType = inferAccountType(account.name)

    for (const tx of (account.transactions || [])) {
      if (existingMap.has(tx.id)) {
        // Already know this transaction — keep existing categorization
        merged.push(existingMap.get(tx.id))
      } else {
        // New transaction — run rules, otherwise mark pending
        const rule = matchRule(tx.description || '')
        const newTx = {
          id: tx.id,
          account_id: account.id,
          account_name: account.name,
          account_type: accountType,
          description: tx.description || '',
          amount: parseFloat(tx.amount),
          posted: tx.posted,
          pending: tx.pending || false,
          category: rule ? rule.category : null,
          categorized_by: rule ? 'rule' : null,
          user_confirmed: false,
          ai_suggestion: null,
          notes: '',
          imported_at: new Date().toISOString(),
        }
        merged.push(newTx)
      }
    }
  }

  // Sort by date descending
  merged.sort((a, b) => b.posted - a.posted)
  saveTransactions(merged)
  return merged
}

// Update a single transaction's category
export function categorizeTransaction(id, category, by = 'user', confirmed = true) {
  const txs = getTransactions()
  const idx = txs.findIndex(t => t.id === id)
  if (idx === -1) return txs
  txs[idx] = {
    ...txs[idx],
    category,
    categorized_by: by,
    user_confirmed: confirmed,
  }
  saveTransactions(txs)
  return txs
}

// Bulk update AI suggestions
export function applyAiSuggestions(suggestions) {
  // suggestions: [{ id, category, confidence }]
  const txs = getTransactions()
  for (const s of suggestions) {
    const idx = txs.findIndex(t => t.id === s.id)
    if (idx === -1) continue
    txs[idx].ai_suggestion = { category: s.category, confidence: s.confidence }
    // Only auto-apply if not already categorized by user
    if (!txs[idx].user_confirmed) {
      txs[idx].category = s.category
      txs[idx].categorized_by = 'ai'
    }
  }
  saveTransactions(txs)
  return txs
}

// ── Helpers ──────────────────────────────────────────────────
function inferAccountType(name) {
  const lower = (name || '').toLowerCase()
  if (/visa|mastercard|amex|credit|card|discover/.test(lower)) return 'credit'
  if (/saving/.test(lower)) return 'savings'
  return 'checking'
}

export function formatAmount(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Math.abs(amount))
}

export function formatDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}
