// ========================================
// SUPPORTFLOW
// PHASE 7 - INTEGRATION SIMULATION SERVICE
// ========================================


// 01. Integration pipeline stages

export const INTEGRATION_STAGES = [

  {
    id: 'frontend',
    title: 'Customer Complaint',
    technology: 'React Frontend',
    description: 'Customer request received',
    duration: 900,
    completionMessage: 'Complaint payload received.',
  },

  {
    id: 'mulesoft',
    title: 'MuleSoft API',
    technology: 'RAML / Anypoint Platform',
    description: 'API validation and orchestration',
    duration: 1300,
    completionMessage: 'API request validated and routed.',
  },

  {
    id: 'classification',
    title: 'AI Classification',
    technology: 'Python / NLP / ML',
    description: 'Category and priority prediction',
    duration: 1500,
    completionMessage: 'Classification stage completed.',
  },

  {
    id: 'salesforce',
    title: 'Salesforce Case',
    technology: 'Salesforce CRM',
    description: 'Case creation and assignment',
    duration: 1500,
    completionMessage: 'CRM case creation simulated.',
  },

  {
    id: 'jms',
    title: 'JMS Message Queue',
    technology: 'Apache ActiveMQ',
    description: 'Asynchronous message processing',
    duration: 1800,
    completionMessage: 'Queue message consumed.',
  },

  {
    id: 'notification',
    title: 'Customer Notification',
    technology: 'SMTP Email',
    description: 'Customer update delivery',
    duration: 1100,
    completionMessage: 'Notification delivery simulated.',
  },

]


// 02. Initial simulation state

export function createIntegrationRun() {

  return {
    status: 'idle',
    completed: 0,
    scenario: 'success',
    failedOnce: false,
    retryCount: 0,
    events: [],
  }
}


// 03. Add a timestamped simulation event

function addEvent(
  state,
  level,
  message,
  timestamp
) {

  return {

    ...state,

    events: [

      ...state.events,

      {
        id: state.events.length + 1,
        level,
        message,
        timestamp,
        mode: 'simulation',
      },

    ],

  }
}


// 04. Integration state machine

export function integrationReducer(state, action) {

  const timestamp = action.timestamp


  switch (action.type) {


    // Start a new simulation

    case 'START': {

      if (
        state.status !== 'idle' &&
        state.status !== 'complete'
      ) {
        return state
      }

      const run = {

        ...createIntegrationRun(),

        status: 'running',

        scenario: action.scenario,

      }

      return addEvent(
        run,
        'info',
        `Simulation started for ${action.ticketId}.`,
        timestamp
      )
    }


    // Complete the current processing stage

    case 'ADVANCE': {

      if (state.status !== 'running') {
        return state
      }

      const stage =
        INTEGRATION_STAGES[state.completed]

      if (!stage) {
        return state
      }


      // Deliberately simulate one JMS failure

      if (
        stage.id === 'jms' &&
        state.scenario === 'failure' &&
        !state.failedOnce
      ) {

        return addEvent(

          {
            ...state,
            status: 'failed',
            failedOnce: true,
          },

          'error',

          'Simulated JMS consumer failure. Message retained for retry.',

          timestamp

        )
      }


      // Record successful simulated stage

      let next = addEvent(

        state,

        'success',

        `[${stage.title}] ${stage.completionMessage}`,

        timestamp

      )

      next = {

        ...next,

        completed: state.completed + 1,

      }


      // Entire pipeline completed

      if (
        next.completed ===
        INTEGRATION_STAGES.length
      ) {

        return addEvent(

          {
            ...next,
            status: 'complete',
          },

          'success',

          'Simulation complete. No external services were contacted.',

          timestamp

        )
      }


      // Begin the next stage

      return addEvent(

        next,

        'info',

        `Processing ${INTEGRATION_STAGES[next.completed].title}...`,

        timestamp

      )
    }


    // Pause processing

    case 'PAUSE': {

      if (state.status !== 'running') {
        return state
      }

      return addEvent(

        {
          ...state,
          status: 'paused',
        },

        'warning',

        'Simulation paused.',

        timestamp

      )
    }


    // Resume processing

    case 'RESUME': {

      if (state.status !== 'paused') {
        return state
      }

      return addEvent(

        {
          ...state,
          status: 'running',
        },

        'info',

        'Simulation resumed.',

        timestamp

      )
    }


    // Retry failed stage

    case 'RETRY': {

      if (state.status !== 'failed') {
        return state
      }

      return addEvent(

        {
          ...state,

          status: 'running',

          retryCount: state.retryCount + 1,
        },

        'warning',

        'Retrying the retained simulated queue message.',

        timestamp

      )
    }


    // Reset the simulation

    case 'RESET':

      return createIntegrationRun()


    default:

      return state

  }
}


// 05. Determine individual node status

export function getStageStatus(run, index) {

  if (index < run.completed) {
    return 'complete'
  }

  if (index === run.completed) {

    if (run.status === 'running') {
      return 'running'
    }

    if (run.status === 'paused') {
      return 'paused'
    }

    if (run.status === 'failed') {
      return 'failed'
    }
  }

  return 'waiting'
}


// 06. Simulated queue statistics

export function getQueueStatistics(run) {

  const queueIndex = INTEGRATION_STAGES.findIndex(
    (stage) => stage.id === 'jms'
  )

  const messagePending =
    run.completed === queueIndex &&
    run.status !== 'idle'

  const messageConsumed =
    run.completed > queueIndex

  return {

    pending: messagePending ? 1 : 0,

    consumed: messageConsumed ? 1 : 0,

    failed: run.status === 'failed' ? 1 : 0,

    retries: run.retryCount,

  }
}