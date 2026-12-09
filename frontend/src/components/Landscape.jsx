
export default function Landscape() {
  return (
    <div className="landscape" aria-hidden="true">

      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >

        {/* Distant hills */}
        <path
          d="M0 100
             Q180 35 360 100
             T720 95
             T1080 65
             T1440 90
             V220 H0 Z"
          fill="#201c2a"
        />

        {/* Middle hills */}
        <path
          d="M0 145
             Q200 90 400 145
             T800 130
             T1200 115
             T1440 140
             V220 H0 Z"
          fill="#181620"
        />

        {/* Foreground */}
        <path
          d="M0 185
             Q240 140 480 185
             T960 175
             T1440 165
             V220 H0 Z"
          fill="#0d0c13"
        />

      </svg>

    </div>
  )
}
