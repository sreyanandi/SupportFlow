import {
  useEffect,
  useId,
  useState,
} from 'react'

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react'

import '../styles/pixel.css'


// 01. Pixel's emotional states

const PIXEL_STATES = {
  idle: {
    message: 'psst... got a problem?',
    color: '#efb45e',
    label: 'ready to help',
  },

  processing: {
    message: 'hmm... let me figure this out.',
    color: '#efb45e',
    label: 'processing complaint',
  },

  success: {
    message: "ticket delivered! you're in good hands.",
    color: '#83d6ac',
    label: 'ticket delivered',
  },

  escalated: {
    message: 'this needs some extra attention!',
    color: '#efb45e',
    label: 'priority attention required',
  },

  error: {
    message: "oops! something went wrong. let's retry.",
    color: '#c75c69',
    label: 'something went wrong',
  },
}


// 02. Interactive greetings

const GREETINGS = [
  'hey there, human!',
  "i'm pixel, your little support companion.",
  'every problem deserves a solution.',
  "don't worry, we'll figure it out together.",
  'you can count on me!',
]


// 03. Eye expressions

function PixelEyes({ state, color }) {

  if (state === 'success') {
    return (
      <g
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      >
        <path d="M105 120 Q115 103 125 120" />
        <path d="M175 120 Q185 103 195 120" />
      </g>
    )
  }

  if (state === 'processing') {
    return (
      <g fill={color}>
        <rect
          x="105"
          y="115"
          width="20"
          height="7"
          rx="3.5"
        />

        <ellipse
          cx="185"
          cy="117"
          rx="7"
          ry="11"
        />
      </g>
    )
  }

  if (state === 'error') {
    return (
      <g
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      >
        <path d="M105 111 L125 123" />
        <path d="M175 123 L195 111" />
      </g>
    )
  }

  return (
    <g fill={color} className="pixel-blink">
      <ellipse
        cx="115"
        cy="117"
        rx="8"
        ry={state === 'escalated' ? 17 : 13}
      />

      <ellipse
        cx="185"
        cy="117"
        rx="8"
        ry={state === 'escalated' ? 17 : 13}
      />
    </g>
  )
}


// 04. Mouth expressions

function PixelMouth({ state, color }) {

  const mouths = {
    idle: 'M139 143 Q150 155 161 143',
    processing: 'M140 145 H160',
    success: 'M136 141 Q150 161 164 141',
    error: 'M139 151 Q150 139 161 151',
  }

  if (state === 'escalated') {
    return (
      <ellipse
        cx="150"
        cy="147"
        rx="6"
        ry="8"
        fill="none"
        stroke={color}
        strokeWidth="3"
      />
    )
  }

  return (
    <path
      d={mouths[state] || mouths.idle}
      fill="none"
      stroke={color}
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  )
}


// 05. Main Pixel component

export default function Pixel({
  state = 'idle',
  message,
  statusLabel,
}) {

  const currentState = Object.hasOwn(
    PIXEL_STATES,
    state
  )
    ? state
    : 'idle'

  const config = PIXEL_STATES[currentState]
  const displayedStatus =
  statusLabel ?? config.label
  const reducedMotion = useReducedMotion()

  const svgId = useId()

  const goldId = `${svgId}-gold`
  const darkGoldId = `${svgId}-dark-gold`
  const screenId = `${svgId}-screen`
  const glowId = `${svgId}-glow`

  const [greetingCount, setGreetingCount] =
    useState(0)

  const [pointer, setPointer] = useState({
    x: 0,
    y: 0,
  })


  // 06. Cursor-following eyes

  useEffect(() => {

    if (reducedMotion) return

    function handlePointerMove(event) {

      if (event.pointerType === 'touch') return

      const x =
        (event.clientX / window.innerWidth - 0.5) * 14

      const y =
        (event.clientY / window.innerHeight - 0.5) * 9

      setPointer({ x, y })
    }

    function resetPointer() {
      setPointer({ x: 0, y: 0 })
    }

    window.addEventListener(
      'pointermove',
      handlePointerMove
    )

    document.documentElement.addEventListener(
      'pointerleave',
      resetPointer
    )

    window.addEventListener(
      'blur',
      resetPointer
    )

    return () => {
      window.removeEventListener(
        'pointermove',
        handlePointerMove
      )

      document.documentElement.removeEventListener(
        'pointerleave',
        resetPointer
      )

      window.removeEventListener(
        'blur',
        resetPointer
      )
    }

  }, [reducedMotion])


  // 07. Speech bubble message

  const displayedMessage =
    message ??
    (
      currentState === 'idle' &&
      greetingCount > 0
        ? GREETINGS[
            (greetingCount - 1) % GREETINGS.length
          ]
        : config.message
    )


  // 08. Click interaction

  function handlePixelClick() {

    if (currentState !== 'idle') return

    setGreetingCount((previous) => previous + 1)
  }


  return (

    <div
      className={`pixel-wrapper pixel-${currentState}`}
      style={{
        '--pixel-state-color': config.color,
      }}
    >

      {/* Speech bubble */}

      <div
        className="pixel-speech-container"
        aria-live="polite"
      >

        <AnimatePresence mode="wait">

          <motion.div
            key={displayedMessage}
            className="pixel-speech"

            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 7, scale: 0.96 }
            }

            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}

            exit={{
              opacity: 0,
              y: -5,
            }}

            transition={{
              duration: reducedMotion ? 0 : 0.25,
            }}
          >

            <span className="pixel-speech-indicator">
              ✦
            </span>

            {displayedMessage}

          </motion.div>

        </AnimatePresence>

      </div>


      {/* Robot display area */}

      <div className="pixel-stage">

        <div className="pixel-ambient-glow" />

        <div className="pixel-orbit pixel-orbit-one" />

        <div className="pixel-orbit pixel-orbit-two" />


        {/* Floating robot */}

        <motion.div
          className="pixel-floating"

          animate={
            reducedMotion
              ? { y: 0 }
              : { y: [0, -10, 0] }
          }

          transition={{
            duration: 3.8,
            repeat: reducedMotion ? 0 : Infinity,
            ease: 'easeInOut',
          }}
        >

          <motion.button
            type="button"
            className="pixel-interaction"
            onClick={handlePixelClick}
            disabled={currentState !== 'idle'}

            aria-label={
              currentState === 'idle'
                ? 'Say hello to Pixel'
                : `Pixel is ${displayedStatus}`
            }

            whileHover={
              reducedMotion
                ? {}
                : { scale: 1.025 }
            }

            whileTap={
              reducedMotion
                ? {}
                : { scale: 0.97 }
            }
          >

            <svg
              viewBox="0 0 300 290"
              className="pixel-svg"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >

              {/* SVG gradients */}

              <defs>

                <linearGradient
                  id={goldId}
                  x1="0%"
                  y1="0%"
                  x2="85%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor="#ffe5b4"
                  />

                  <stop
                    offset="45%"
                    stopColor="#efb45e"
                  />

                  <stop
                    offset="100%"
                    stopColor="#a86d37"
                  />
                </linearGradient>


                <linearGradient
                  id={darkGoldId}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor="#cf9653"
                  />

                  <stop
                    offset="100%"
                    stopColor="#81542e"
                  />
                </linearGradient>


                <radialGradient id={screenId}>
                  <stop
                    offset="0%"
                    stopColor="#30283f"
                  />

                  <stop
                    offset="100%"
                    stopColor="#14121d"
                  />
                </radialGradient>


                <filter
                  id={glowId}
                  x="-100%"
                  y="-100%"
                  width="300%"
                  height="300%"
                >

                  <feGaussianBlur
                    stdDeviation="2"
                    result="blur"
                  />

                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>

                </filter>

              </defs>


              {/* Antenna */}

              <motion.g
                animate={
                  reducedMotion
                    ? { rotate: 0 }
                    : { rotate: [-4, 4, -4] }
                }

                transition={{
                  duration: 3,
                  repeat: reducedMotion ? 0 : Infinity,
                  ease: 'easeInOut',
                }}

                style={{
                  transformOrigin: '150px 61px',
                }}
              >

                <path
                  d="M150 61 V30"
                  stroke="#c18a49"
                  strokeWidth="6"
                  strokeLinecap="round"
                />

                <circle
                  cx="150"
                  cy="25"
                  r="9"
                  fill={config.color}
                  filter={`url(#${glowId})`}
                  className="pixel-antenna-light"
                />

                <circle
                  cx="147"
                  cy="22"
                  r="2.5"
                  fill="#fff1d1"
                />

              </motion.g>


              {/* Feet */}

              <rect
                x="111"
                y="245"
                width="30"
                height="27"
                rx="11"
                fill={`url(#${darkGoldId})`}
              />

              <rect
                x="159"
                y="245"
                width="30"
                height="27"
                rx="11"
                fill={`url(#${darkGoldId})`}
              />


              {/* Left arm */}

              <motion.g
                animate={
                  reducedMotion
                    ? { rotate: 0 }
                    : {
                        rotate: [-3, 5, -3],
                      }
                }

                transition={{
                  duration: 3.8,
                  repeat: reducedMotion ? 0 : Infinity,
                  ease: 'easeInOut',
                }}

                style={{
                  transformOrigin: '92px 193px',
                }}
              >

                <circle
                  cx="91"
                  cy="190"
                  r="13"
                  fill="#795235"
                />

                <rect
                  x="70"
                  y="184"
                  width="28"
                  height="56"
                  rx="14"
                  fill={`url(#${goldId})`}
                  stroke="#9c6a3e"
                  strokeWidth="2"
                />

                <path
                  d="M77 198 V213"
                  stroke="#ffdda1"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.6"
                />

              </motion.g>


              {/* Right arm */}

              <motion.g
                key={`wave-${greetingCount}`}

                animate={
                  reducedMotion
                    ? { rotate: 0 }
                    : currentState === 'idle' &&
                      greetingCount > 0
                      ? {
                          rotate: [
                            0, -135, -105,
                            -135, -105, 0,
                          ],
                        }
                      : {
                          rotate: [3, -4, 3],
                        }
                }

                transition={{
                  duration: reducedMotion
                    ? 0
                    : greetingCount > 0 &&
                      currentState === 'idle'
                      ? 1.3
                      : 3.8,

                  repeat:
                    reducedMotion ||
                    (
                      greetingCount > 0 &&
                      currentState === 'idle'
                    )
                      ? 0
                      : Infinity,

                  ease: 'easeInOut',
                }}

                style={{
                  transformOrigin: '208px 193px',
                }}
              >

                <circle
                  cx="209"
                  cy="190"
                  r="13"
                  fill="#795235"
                />

                <rect
                  x="202"
                  y="184"
                  width="28"
                  height="56"
                  rx="14"
                  fill={`url(#${goldId})`}
                  stroke="#9c6a3e"
                  strokeWidth="2"
                />

                <path
                  d="M209 198 V213"
                  stroke="#ffdda1"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.6"
                />

              </motion.g>


              {/* Neck */}

              <rect
                x="136"
                y="164"
                width="28"
                height="22"
                rx="6"
                fill="#926039"
              />


              {/* Robot body */}

              <rect
                x="94"
                y="176"
                width="112"
                height="83"
                rx="27"
                fill={`url(#${goldId})`}
                stroke="#a47340"
                strokeWidth="2"
              />

              <path
                d="M108 198 Q110 188 124 188"
                stroke="#ffe4b0"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />


              {/* Chest display */}

              <rect
                x="117"
                y="197"
                width="66"
                height="36"
                rx="9"
                fill="#8c5e38"
              />

              <rect
                x="121"
                y="201"
                width="58"
                height="28"
                rx="6"
                fill="#201b2b"
              />

              <path
                d="M128 216 H139
                   L145 207
                   L152 223
                   L159 212
                   H172"

                stroke={
                  currentState === 'error'
                    ? '#c75c69'
                    : '#83d6ac'
                }

                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pixel-heartbeat"
              />


              {/* Body indicator lights */}

              <circle
                cx="140"
                cy="244"
                r="2.5"
                fill={config.color}
              />

              <circle
                cx="150"
                cy="244"
                r="2.5"
                fill="#ffdb91"
              />

              <circle
                cx="160"
                cy="244"
                r="2.5"
                fill="#926039"
              />


              {/* Left and right ear pieces */}

              <rect
                x="48"
                y="102"
                width="24"
                height="48"
                rx="10"
                fill={`url(#${darkGoldId})`}
              />

              <rect
                x="228"
                y="102"
                width="24"
                height="48"
                rx="10"
                fill={`url(#${darkGoldId})`}
              />

              <path
                d="M54 114 V137
                   M246 114 V137"

                stroke="#efb45e"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.7"
              />


              {/* Main head shell */}

              <rect
                x="62"
                y="61"
                width="176"
                height="116"
                rx="35"
                fill={`url(#${goldId})`}
                stroke="#a47340"
                strokeWidth="2"
              />

              <path
                d="M78 85 Q85 70 112 70"
                fill="none"
                stroke="#fff0c7"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.65"
              />


              {/* Dark facial screen */}

              <rect
                x="75"
                y="74"
                width="150"
                height="90"
                rx="25"
                fill="#8c603c"
              />

              <rect
                x="79"
                y="78"
                width="142"
                height="82"
                rx="22"
                fill={`url(#${screenId})`}
              />


              {/* Screen reflection */}

              <path
                d="M91 99 Q95 88 112 88"
                fill="none"
                stroke="#fff3da"
                strokeWidth="2"
                opacity="0.07"
                strokeLinecap="round"
              />


              {/* Facial expressions */}

              <motion.g

                animate={{
                  x: reducedMotion ? 0 : pointer.x,
                  y: reducedMotion ? 0 : pointer.y,
                }}

                transition={{
                  type: 'spring',
                  stiffness: 110,
                  damping: 20,
                }}

                filter={`url(#${glowId})`}
              >

                <PixelEyes
                  state={currentState}
                  color={config.color}
                />

              </motion.g>


              <PixelMouth
                state={currentState}
                color={config.color}
              />


              {/* Cheek lights */}

              <circle
                cx="97"
                cy="143"
                r="3.5"
                fill={config.color}
                opacity="0.25"
              />

              <circle
                cx="203"
                cy="143"
                r="3.5"
                fill={config.color}
                opacity="0.25"
              />

            </svg>

          </motion.button>

        </motion.div>


        {/* Floating particles */}

        <span className="pixel-sparkle sparkle-one">
          ✦
        </span>

        <span className="pixel-sparkle sparkle-two">
          ✧
        </span>

        <span className="pixel-sparkle sparkle-three">
          ✦
        </span>


        {/* Ground shadow */}

        <div className="pixel-ground-shadow" />

      </div>


      {/* Robot identification */}

      <div className="pixel-identity">

        <p className="pixel-name">
          P I X E L
        </p>

        <p className="pixel-role">
          YOUR LITTLE SUPPORT COMPANION
        </p>

        <div className="pixel-status">

          <span className="pixel-status-dot" />

          {displayedStatus}

        </div>

      </div>


      <p className="pixel-interaction-hint">

        {currentState === 'idle'
          ? 'click pixel to say hello'
          : 'pixel is on duty'}

      </p>

    </div>
  )
}