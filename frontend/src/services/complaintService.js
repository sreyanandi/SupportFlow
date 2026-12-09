// ========================================
// SUPPORTFLOW
// TEMPORARY COMPLAINT PROCESSING SERVICE
// ========================================


// 01. Complaint limits

export const MIN_COMPLAINT_LENGTH = 15

export const MAX_COMPLAINT_LENGTH = 1000


// 02. Processing stages

export const PROCESSING_STAGES = [
  {
    id: 'validation',
    label: 'Validating complaint',
    message: 'checking your complaint...',
  },

  {
    id: 'classification',
    label: 'Identifying category',
    message: 'hmm... let me figure this out.',
  },

  {
    id: 'priority',
    label: 'Evaluating priority',
    message: 'checking how urgent this is...',
  },

  {
    id: 'preparation',
    label: 'Preparing ticket data',
    message: 'preparing everything for your ticket...',
  },
]


// 03. Complaint category rules

const CATEGORY_RULES = [
  {
    category: 'Security',
    department: 'Security Team',

    keywords: [
      'hacked',
      'hacking',
      'fraud',
      'fraudulent',
      'unauthorized',
      'unauthorised',
      'security breach',
      'data breach',
      'stolen account',
      'suspicious activity',
    ],
  },

  {
    category: 'Billing',
    department: 'Billing Team',

    keywords: [
      'payment',
      'refund',
      'charged',
      'billing',
      'invoice',
      'subscription',
      'transaction',
      'overcharged',
      'duplicate charge',
      'deducted',
    ],
  },

  {
    category: 'Account',
    department: 'Account Support',

    keywords: [
      'login',
      'log in',
      'sign in',
      'password',
      'account',
      'registration',
      'verification',
      'locked out',
      'profile',
      'otp',
    ],
  },

  {
    category: 'Delivery',
    department: 'Logistics Team',

    keywords: [
      'delivery',
      'delivered',
      'order',
      'shipment',
      'tracking',
      'courier',
      'package',
      'parcel',
      'not arrived',
    ],
  },

  {
    category: 'Technical',
    department: 'Technical Support',

    keywords: [
      'error',
      'crash',
      'crashing',
      'bug',
      'website',
      'application',
      'app',
      'server',
      'technical',
      'not working',
      'loading',
      'slow',
      'broken',
    ],
  },
]


// 04. Priority keywords

const CRITICAL_KEYWORDS = [
  'hacked',
  'fraud',
  'fraudulent',
  'security breach',
  'data breach',
  'unauthorized transaction',
  'unauthorised transaction',
  'system outage',
  'server down',
  'stolen account',
]

const HIGH_KEYWORDS = [
  'urgent',
  'urgently',
  'immediately',
  'as soon as possible',
  'cannot',
  'unable',
  'charged twice',
  'not working',
  'crash',
  'crashing',
  'blocked',
  'locked out',
  'failed',
]


// 05. Temporary resolution targets

const RESOLUTION_TIMES = {
  Critical: {
    label: '2 hours',
    hours: 2,
  },

  High: {
    label: '8 hours',
    hours: 8,
  },

  Medium: {
    label: '24 hours',
    hours: 24,
  },

  Low: {
    label: '48 hours',
    hours: 48,
  },
}


// 06. Normalize complaint text

function normalizeText(text) {

  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}


// 07. Check complete words or phrases

function containsKeyword(text, keyword) {

  return ` ${text} `.includes(
    ` ${keyword} `
  )
}


// 08. Check multiple keywords

function containsAny(text, keywords) {

  return keywords.some((keyword) =>
    containsKeyword(text, keyword)
  )
}


// 09. Complaint validation

export function validateComplaint(complaint) {

  if (typeof complaint !== 'string') {
    return 'Invalid complaint input.'
  }

  const text = complaint.trim()

  if (!text) {
    return 'Please enter your complaint.'
  }

  if (text.length < MIN_COMPLAINT_LENGTH) {
    return 'Please describe your issue in at least 15 characters.'
  }

  if (complaint.length > MAX_COMPLAINT_LENGTH) {
    return 'Your complaint cannot exceed 1000 characters.'
  }

  const words = text.match(/\p{L}+/gu) || []

  if (words.length < 3) {
    return 'Please provide a clearer description of your issue.'
  }

  if (new Set(words.map(
    (word) => word.toLowerCase()
  )).size < 2) {
    return 'Please provide more details about your problem.'
  }

  return null
}


// 10. Complaint classification

export function classifyComplaint(complaint) {

  const text = normalizeText(complaint)

  // Security issues receive precedence

  const securityRule = CATEGORY_RULES[0]

  if (
    containsAny(
      text,
      securityRule.keywords
    )
  ) {
    return {
      category: securityRule.category,
      department: securityRule.department,
    }
  }


  // Calculate keyword matching scores

  let bestMatch = null
  let highestScore = 0

  for (const rule of CATEGORY_RULES.slice(1)) {

    const score = rule.keywords.reduce(
      (total, keyword) => {

        if (containsKeyword(text, keyword)) {
          return total + keyword.split(' ').length
        }

        return total
      },

      0
    )

    if (score > highestScore) {

      highestScore = score
      bestMatch = rule

    }
  }


  // Default category

  if (!bestMatch) {

    return {
      category: 'General Inquiry',
      department: 'Customer Support',
    }
  }


  return {
    category: bestMatch.category,
    department: bestMatch.department,
  }
}


// 11. Determine complaint priority

export function determinePriority(
  complaint,
  category
) {

  const text = normalizeText(complaint)


  if (
    category === 'Security' ||
    containsAny(text, CRITICAL_KEYWORDS)
  ) {
    return 'Critical'
  }


  if (
    containsAny(text, HIGH_KEYWORDS)
  ) {
    return 'High'
  }


  if (category === 'General Inquiry') {
    return 'Low'
  }


  return 'Medium'
}


// 12. Get resolution target

export function getResolutionTime(priority) {

  return (
    RESOLUTION_TIMES[priority] ||
    RESOLUTION_TIMES.Medium
  )
}


// 13. Abortable simulated delay

function delay(milliseconds, signal) {

  return new Promise((resolve, reject) => {

    if (signal?.aborted) {

      reject(
        new DOMException(
          'Processing cancelled',
          'AbortError'
        )
      )

      return
    }


    function handleAbort() {

      clearTimeout(timer)

      reject(
        new DOMException(
          'Processing cancelled',
          'AbortError'
        )
      )
    }


    const timer = setTimeout(() => {

      signal?.removeEventListener(
        'abort',
        handleAbort
      )

      resolve()

    }, milliseconds)


    signal?.addEventListener(
      'abort',
      handleAbort,
      { once: true }
    )

  })
}


// 14. Main complaint processor

export async function processComplaint(
  complaint,
  {
    onStage = () => {},
    signal,
  } = {}
) {

  const validationError =
    validateComplaint(complaint)


  if (validationError) {
    throw new Error(validationError)
  }


  // Stage 1: Validation

  onStage(0)

  await delay(650, signal)

  const text = complaint.trim()


  // Stage 2: Classification

  onStage(1)

  await delay(850, signal)

  const classification =
    classifyComplaint(text)


  // Stage 3: Priority and routing

  onStage(2)

  await delay(750, signal)

  const priority = determinePriority(
    text,
    classification.category
  )

  const resolution =
    getResolutionTime(priority)


  // Stage 4: Prepare structured data

  onStage(3)

  await delay(650, signal)


  return {

    complaint: text,

    category: classification.category,

    priority,

    department: classification.department,

    estimatedResolution: resolution.label,

    resolutionHours: resolution.hours,

    escalationRequired:
      priority === 'Critical' ||
      priority === 'High',

    status: 'Ready for Ticket',

    processedAt: new Date().toISOString(),

    source: 'Web',

    processingMode: 'simulation',
  }
}