import { useState } from 'react'

import {
  Archive,
  Search,
  RotateCcw,
  FileSearch,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'

import ArchiveCard from './ArchiveCard'

import {
  TICKET_STATUSES,
  getTicketStatistics,
} from '../services/ticketService'


const CATEGORIES = [
  'Billing',
  'Technical',
  'Account',
  'Delivery',
  'Security',
  'General Inquiry',
]


const PRIORITIES = [
  'Critical',
  'High',
  'Medium',
  'Low',
]


const PRIORITY_ORDER = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
}


// 01. Archive statistics display

function ArchiveStatistics({
  tickets,
  currentTime,
}) {

  const stats = getTicketStatistics(
    tickets,
    currentTime
  )


  const items = [

    {
      label: 'ARCHIVED',
      value: stats.total,
      color: 'amber',
    },

    {
      label: 'ACTIVE',
      value: stats.active,
      color: 'paper',
    },

    {
      label: 'ESCALATED',
      value: stats.escalated,
      color: 'red',
    },

    {
      label: 'RESOLVED / CLOSED',
      value: stats.resolved,
      color: 'green',
    },

    {
      label: 'OVERDUE',
      value: stats.overdue,
      color: 'red',
    },

  ]


  return (

    <div className="archive-statistics">

      {items.map((item) => (

        <div

          key={item.label}

          className="archive-stat"

        >

          <strong
            className={`archive-stat-${item.color}`}
          >

            {String(item.value).padStart(2, '0')}

          </strong>

          <span>{item.label}</span>

        </div>
      ))}

    </div>
  )
}


// 02. Reusable filter

function ArchiveFilter({
  label,
  value,
  options,
  onChange,
}) {

  return (

    <label className="archive-filter">

      <span>{label}</span>

      <select

        value={value}

        onChange={(event) =>
          onChange(event.target.value)
        }

      >

        {options.map((option) => (

          <option

            key={option.value}

            value={option.value}

          >

            {option.label}

          </option>

        ))}

      </select>

    </label>
  )
}


// 03. Main archive component

export default function TicketArchive({

  tickets = [],

  selectedId,

  onSelect,

  onRefresh,

  error = '', currentTime, loading = false, }) {


  const [search, setSearch] =
    useState('')

  const [category, setCategory] =
    useState('All')

  const [priority, setPriority] =
    useState('All')

  const [status, setStatus] =
    useState('All')

  const [sort, setSort] =
    useState('newest')


  // Filter tickets

  const query = search
    .trim()
    .toLowerCase()


  const filteredTickets = tickets

    .filter((ticket) => {

      const searchableText = [
        ticket.id,
        ticket.complaint,
        ticket.category,
        ticket.department,
        ticket.priority,
        ticket.status,
      ]

        .join(' ')

        .toLowerCase()


      return (

        searchableText.includes(query) &&

        (
          category === 'All' ||
          ticket.category === category
        ) &&

        (
          priority === 'All' ||
          ticket.priority === priority
        ) &&

        (
          status === 'All' ||
          ticket.status === status
        )

      )
    })

    .sort((a, b) => {

      const newestFirst =
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()


      if (sort === 'oldest') {

        return -newestFirst
      }


      if (sort === 'priority') {

        return (

          (PRIORITY_ORDER[b.priority] || 0) -
          (PRIORITY_ORDER[a.priority] || 0)

        ) || newestFirst
      }


      return newestFirst
    })


  const categoryOptions = [
    { value: 'All', label: 'All categories' },

    ...CATEGORIES.map((item) => ({
      value: item,
      label: item,
    })),
  ]


  const priorityOptions = [
    { value: 'All', label: 'All priorities' },

    ...PRIORITIES.map((item) => ({
      value: item,
      label: item,
    })),
  ]


  const statusOptions = [
    { value: 'All', label: 'All statuses' },

    ...TICKET_STATUSES.map((item) => ({
      value: item,
      label: item,
    })),
  ]


  function resetFilters() {

    setSearch('')

    setCategory('All')

    setPriority('All')

    setStatus('All')

    setSort('newest')
  }


  return (

    <div className="archive-main">


      {/* Station statistics */}

      {!error && !loading && ( <ArchiveStatistics

          tickets={tickets}

          currentTime={currentTime}

        />

      )}


      {/* Retro archive control panel */}

      <div className="archive-controls">


        <div className="archive-control-header">

          <div>

            <span className="archive-control-light" />

            ARCHIVE CONTROL TERMINAL

          </div>

          <span>03-A</span>

        </div>


        {/* Search input */}

        <label className="archive-search">

          <Search size={18} />

          <input

            type="search"

            value={search}

            onChange={(event) =>
              setSearch(event.target.value)
            }

            placeholder="Find your ticket..."

            aria-label="Search ticket archive"

          />

        </label>


        {/* Filters */}

        <div className="archive-filters">

          <ArchiveFilter

            label="CATEGORY"

            value={category}

            options={categoryOptions}

            onChange={setCategory}

          />


          <ArchiveFilter

            label="PRIORITY"

            value={priority}

            options={priorityOptions}

            onChange={setPriority}

          />


          <ArchiveFilter

            label="STATUS"

            value={status}

            options={statusOptions}

            onChange={setStatus}

          />


          <ArchiveFilter

            label="SORT BY"

            value={sort}

            options={[
              {
                value: 'newest',
                label: 'Newest first',
              },
              {
                value: 'oldest',
                label: 'Oldest first',
              },
              {
                value: 'priority',
                label: 'Highest priority',
              },
            ]}

            onChange={setSort}

          />

        </div>


        {/* Archive controls */}

        <div className="archive-control-footer">

          <button

            type="button"

            className="archive-small-button"

            onClick={resetFilters}

          >

            <RotateCcw size={13} />

            Reset filters

          </button>


          <button

            type="button"

            className="archive-small-button"

            onClick={onRefresh}

          >

            <RefreshCw size={13} />

            Refresh archive

          </button>

        </div>

      </div>


      {/* Physical ticket noticeboard */}

      <section className="archive-board">


        <div className="archive-board-header">

          <div>

            <Archive size={17} />

            <span>THE ARCHIVE BOARD</span>

          </div>

          <span aria-live="polite">

            {loading ? 'RETRIEVING' : error ? 'UNAVAILABLE' : `${filteredTickets.length} / ${tickets.length} RECORDS`}

          </span>

        </div>


        {/* Storage error */}

        {loading ? (<div className="archive-empty" role="status"><p>Retrieving confirmed live records…</p></div>) : error ? ( <div className="archive-empty archive-storage-error"
            role="alert"
          >

            <AlertTriangle size={36} />

            <h3>archive unavailable.</h3>

            <p>{error}</p>

            <button

              type="button"

              className="archive-small-button"

              onClick={onRefresh}

            >

              <RefreshCw size={14} />

              Try again

            </button>

          </div>

        ) : filteredTickets.length === 0 ? (

          <div className="archive-empty">

            <FileSearch size={38} />

            <h3>

              {tickets.length === 0

                ? 'nothing pinned here yet.'

                : 'no matching tickets.'

              }

            </h3>

            <p>

              {tickets.length === 0

                ? 'Generate a support ticket at the Support Station. It will appear here automatically.'

                : 'Try a different search or reset your filters.'

              }

            </p>

          </div>

        ) : (

          <div className="archive-paper-grid">

            {filteredTickets.map(
              (ticket, index) => (

                <ArchiveCard

                  key={ticket.id}

                  ticket={ticket}

                  selected={
                    selectedId === ticket.id
                  }

                  onSelect={onSelect}

                  index={index}

                  currentTime={currentTime}

                />
              )
            )}

          </div>

        )}

      </section>

    </div>
  )
}