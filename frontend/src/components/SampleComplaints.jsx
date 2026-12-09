import {
  CreditCard,
  Settings,
  KeyRound,
  Package,
  ShieldAlert,
  MessageCircle,
} from 'lucide-react'

import sampleComplaints
  from '../data/sampleComplaints'


const SAMPLE_ICONS = {
  billing: CreditCard,
  technical: Settings,
  account: KeyRound,
  delivery: Package,
  security: ShieldAlert,
  general: MessageCircle,
}


export default function SampleComplaints({
  onSelect,
  disabled = false,
}) {

  return (

    <div className="sample-complaints">

      <div className="sample-heading">

        <span className="sample-heading-line" />

        <p>
          NOT SURE WHAT TO TYPE?
        </p>

        <span className="sample-heading-line" />

      </div>


      <p className="sample-description">

        Try one of these sample complaints.

      </p>


      <div className="sample-grid">

        {sampleComplaints.map((sample) => {

          const Icon =
            SAMPLE_ICONS[sample.id] ||
            MessageCircle

          return (

            <button

              key={sample.id}

              type="button"

              className="sample-button"

              disabled={disabled}

              onClick={() =>
                onSelect(sample.text)
              }

            >

              <Icon
                size={14}
                strokeWidth={1.6}
              />

              <span>
                {sample.label}
              </span>

            </button>
          )
        })}

      </div>

    </div>
  )
}