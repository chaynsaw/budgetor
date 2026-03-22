import { mergeTransactions } from './store.js'

const CHECKING_TRANSACTIONS = [
  { desc: 'DIRECT DEPOSIT ACME CORP PAYROLL', amount: 3850.00 },
  { desc: 'DIRECT DEPOSIT ACME CORP PAYROLL', amount: 3850.00 },
  { desc: 'CHASE CREDIT CARD PAYMENT', amount: -1200.00 },
  { desc: 'TRANSFER TO SAVINGS', amount: -500.00 },
  { desc: 'TRANSFER FROM SAVINGS', amount: 200.00 },
  { desc: 'ZELLE FROM MIKE JOHNSON', amount: 85.00 },
  { desc: 'VENMO CASHOUT', amount: 45.00 },
  { desc: 'ATM WITHDRAWAL CHASE BANK', amount: -200.00 },
  { desc: 'WHOLEFDS #1234 SAN FRANCISCO CA', amount: -127.43 },
  { desc: 'WHOLEFDS #1234 SAN FRANCISCO CA', amount: -94.21 },
  { desc: 'TRADER JOES #456 SAN FRANCISCO CA', amount: -67.89 },
  { desc: 'NETFLIX.COM', amount: -15.99 },
  { desc: 'SPOTIFY USA', amount: -9.99 },
  { desc: 'PG&E UTILITY PAYMENT', amount: -143.00 },
  { desc: 'COMCAST XFINITY', amount: -89.99 },
  { desc: 'SHELL OIL 12345 SAN FRANCISCO', amount: -52.40 },
  { desc: 'CHEVRON 98765 DALY CITY CA', amount: -61.20 },
  { desc: 'VENMO PAYMENT TO SARAH', amount: -35.00 },
  { desc: 'ZELLE TO LANDLORD', amount: -2200.00 },
  { desc: 'ACH DEBIT PLANET FITNESS', amount: -24.99 },
]

const CREDIT_TRANSACTIONS = [
  { desc: 'STARBUCKS #12345 SAN FRANCISCO', amount: -6.75 },
  { desc: 'STARBUCKS #12345 SAN FRANCISCO', amount: -7.25 },
  { desc: 'STARBUCKS #67890 MISSION ST', amount: -5.95 },
  { desc: 'CHIPOTLE MEXICAN GRILL', amount: -14.50 },
  { desc: 'DOORDASH DASHPASS', amount: -9.99 },
  { desc: 'DOORDASH*THAI ORCHID', amount: -38.75 },
  { desc: 'UBER EATS*MCDONALDS', amount: -22.40 },
  { desc: 'AMAZON.COM*1A2B3C4D5', amount: -67.99 },
  { desc: 'AMAZON.COM*9X8Y7Z6W', amount: -124.50 },
  { desc: 'AMAZON PRIME MEMBERSHIP', amount: -14.99 },
  { desc: 'TARGET 00012345 SAN FRANCISCO CA', amount: -89.43 },
  { desc: 'WALGREENS #1234 MARKET ST', amount: -23.17 },
  { desc: 'CVS PHARMACY #5678', amount: -18.50 },
  { desc: 'APPLE.COM/BILL', amount: -9.99 },
  { desc: 'GOOGLE *YOUTUBE PREMIUM', amount: -13.99 },
  { desc: 'LYFT *RIDE SUN 9PM', amount: -18.50 },
  { desc: 'LYFT *RIDE SAT 2AM', amount: -24.75 },
  { desc: 'UBER* TRIP', amount: -14.20 },
  { desc: 'UNITED AIRLINES 0123456789', amount: -387.00 },
  { desc: 'AIRBNB * HMXXXXXXXX', amount: -245.00 },
  { desc: 'CHEESECAKE FACTORY 0123', amount: -87.60 },
  { desc: 'NOBU RESTAURANT SF', amount: -210.00 },
  { desc: 'THE STANDARD BAR', amount: -45.00 },
  { desc: 'SQ *CASTRO COFFEE CO', amount: -4.50 },
  { desc: 'OPENAI *CHATGPT PLUS', amount: -20.00 },
  { desc: 'GITHUB PRO MONTHLY', amount: -4.00 },
  { desc: 'PAYMENT THANK YOU', amount: 1200.00 },
]

function randomDaysAgo(min, max) {
  const days = Math.floor(Math.random() * (max - min + 1)) + min
  return Math.floor((Date.now() - days * 24 * 60 * 60 * 1000) / 1000)
}

function generateId() {
  return 'test_' + Math.random().toString(36).substr(2, 12)
}

export function loadTestData() {
  const checkingTxs = CHECKING_TRANSACTIONS.map(t => ({
    id: generateId(),
    description: t.desc,
    amount: t.amount.toFixed(2),
    posted: randomDaysAgo(1, 30),
    pending: false,
  }))

  const creditTxs = CREDIT_TRANSACTIONS.map(t => ({
    id: generateId(),
    description: t.desc,
    amount: t.amount.toFixed(2),
    posted: randomDaysAgo(1, 30),
    pending: false,
  }))

  const accounts = [
    {
      id: 'test_checking_001',
      name: 'Chase Total Checking',
      currency: 'USD',
      balance: '4823.17',
      'available-balance': '4623.17',
      'balance-date': Math.floor(Date.now() / 1000),
      transactions: checkingTxs,
    },
    {
      id: 'test_credit_001',
      name: 'Chase Sapphire Visa Credit Card',
      currency: 'USD',
      balance: '-1847.23',
      'available-balance': '8152.77',
      'balance-date': Math.floor(Date.now() / 1000),
      transactions: creditTxs,
    },
  ]

  mergeTransactions(accounts)
}
