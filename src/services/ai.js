// AI categorization service using OpenAI

const CATEGORIES = [
    'Income', 'Housing', 'Groceries', 'Dining Out', 'Transportation',
    'Gas', 'Shopping', 'Entertainment', 'Health', 'Utilities',
    'Subscriptions', 'Travel', 'Personal Care', 'Transfer', 'Ignore', 'Uncategorized'
  ]
  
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