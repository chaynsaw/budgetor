// SimpleFIN service
// Handles setup token exchange and transaction fetching

const STORAGE_KEY = 'simplefin_access_url'
const TRANSACTIONS_KEY = 'simplefin_transactions'
const ACCOUNTS_KEY = 'simplefin_accounts'
const LAST_FETCH_KEY = 'simplefin_last_fetch'

export function getStoredAccessUrl() {
  return localStorage.getItem(STORAGE_KEY)
}

export function clearStoredData() {
  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem(TRANSACTIONS_KEY)
  localStorage.removeItem(ACCOUNTS_KEY)
  localStorage.removeItem(LAST_FETCH_KEY)
}

// Exchange a one-time setup token for a permanent access URL
// Setup token is base64-encoded claim URL
export async function exchangeSetupToken(setupToken) {
  const claimUrl = atob(setupToken.trim())
  console.log('Claiming access URL from:', claimUrl)

  const response = await fetch(claimUrl, {
    method: 'POST',
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Failed to claim token: ${response.status} ${text}`)
  }

  const accessUrl = await response.text()
  const trimmed = accessUrl.trim()
  localStorage.setItem(STORAGE_KEY, trimmed)
  return trimmed
}

// Fetch accounts + transactions from SimpleFIN
// startDate: JS Date object, defaults to 30 days ago
export async function fetchAccounts(accessUrl, startDate) {
  const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const startTimestamp = Math.floor(start.getTime() / 1000)

  // Parse the access URL to inject credentials
  const url = new URL(accessUrl)
  const credentials = btoa(`${url.username}:${url.password}`)
  const baseUrl = `${url.protocol}//${url.host}${url.pathname}`

  const fetchUrl = `${baseUrl}/accounts?start-date=${startTimestamp}`

  console.log('Fetching from SimpleFIN:', fetchUrl)

  const response = await fetch(fetchUrl, {
    headers: {
      'Authorization': `Basic ${credentials}`,
    },
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`SimpleFIN fetch failed: ${response.status} ${text}`)
  }

  const data = await response.json()

  // Store raw response
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(data.accounts))
  localStorage.setItem(LAST_FETCH_KEY, new Date().toISOString())

  return data
}

export function getStoredAccounts() {
  const raw = localStorage.getItem(ACCOUNTS_KEY)
  return raw ? JSON.parse(raw) : null
}

export function getLastFetchTime() {
  return localStorage.getItem(LAST_FETCH_KEY)
}
