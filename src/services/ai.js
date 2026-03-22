// AI categorization service using OpenAI

const CATEGORIES = [
  'Income', 'Housing', 'Groceries', 'Dining Out', 'Transportation',
  'Gas', 'Shopping', 'Entertainment', 'Health', 'Utilities',
  'Subscriptions', 'Travel', 'Personal Care', 'Transfer', 'Ignore', 'Uncategorized'
]

// Keyword-based rules for test mode — no API key needed
const TEST_RULES = [
  { pattern: /payroll|direct deposit|salary/i, category: 'Income' },
  { pattern: /credit card payment|transfer to|transfer from/i, category: 'Transfer' },
  { pattern: /zelle to|venmo payment/i, category: 'Transfer' },
  { pattern: /zelle from|venmo cashout/i, category: 'Income' },
  { pattern: /atm withdrawal/i, category: 'Transfer' },
  { pattern: /wholefds|trader joe|safeway|kroger|grocery/i, category: 'Groceries' },
  { pattern: /netflix|spotify|hulu|disney|apple\.com|youtube|github|openai|doordash dashpass|amazon prime/i, category: 'Subscriptions' },
  { pattern: /pg&e|utility|comcast|xfinity|electric|water bill/i, category: 'Utilities' },
  { pattern: /shell|chevron|exxon|bp|mobil|gas/i, category: 'Gas' },
  { pattern: /starbucks|chipotle|doordash|uber eats|mcdonald|restaurant|cheesecake|nobu|bar/i, category: 'Dining Out' },
  { pattern: /amazon\.com|target|walgreens|cvs/i, category: 'Shopping' },
  { pattern: /lyft|uber\* trip/i, category: 'Transportation' },
  { pattern: /united airlines|airbnb|hotel|flight/i, category: 'Travel' },
  { pattern: /planet fitness|gym|health/i, category: 'Health' },
  { pattern: /rent|landlord|mortgage/i, category: 'Housing' },
]

export function categorizeWithTestData(transactions) {
  const toProcess = transactions.filter(t => !t.user_confirmed)
  return toProcess.map(t => {
    const desc = t.description || ''
    const match = TEST_RULES.find(r => r.pattern.test(desc))
    return {
      id: t.id,
      category: match ? match.category : 'Uncategorized',
      confidence: match ? 0.9 : 0.2,
    }
  })
}

export async function categorizeWithAI(transactions) {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY
  if (!apiKey) throw new Error('No OpenAI API key found. Add VITE_OPENAI_API_KEY to your .env file.')

  // Only send uncategorized or unconfirmed transactions
  const toProcess = transactions.filter(t => !t.user_confirmed)
  if (toProcess.length === 0) return []

  const txList = toProcess.map(t => ({
    id: t.id,
    description: t.description,
    amount: t.amount,
    account_type: t.account_type,
  }))

  const prompt = `You are a personal finance categorizer. Categorize each transaction into exactly one of these categories:
${CATEGORIES.join(', ')}

Rules:
- If amount is positive and it's a bank account, it's likely "Income" or "Transfer"
- Credit card payments from a bank account = "Transfer" (ignore, it'll show on the card)
- Venmo/Zelle/Cash App with no memo = "Transfer" unless obviously a purchase
- Salary, payroll, direct deposit = "Income"
- Anything that looks like moving money between accounts = "Transfer"
- Subscriptions (Netflix, Spotify, etc) = "Subscriptions"
- When in doubt, use "Uncategorized"

Respond with ONLY a JSON array, no explanation, no markdown, no code blocks. Example:
[{"id":"123","category":"Groceries"},{"id":"456","category":"Income"}]

Transactions:
${JSON.stringify(txList, null, 2)}`

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(`OpenAI error: ${err.error?.message || response.status}`)
  }

  const data = await response.json()
  const text = data.choices[0].message.content.trim()

  try {
    const results = JSON.parse(text)
    return results // [{ id, category }]
  } catch {
    console.error('Failed to parse AI response:', text)
    throw new Error('AI returned unexpected format')
  }
}
