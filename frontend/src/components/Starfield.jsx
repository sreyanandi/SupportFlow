
const stars = Array.from({ length: 140 }, (_, i) => ({
  id: i,
  left: (i * 37.137) % 100,
  top: (i * 19.739) % 100,
  size: i % 12 === 0 ? 2.5 : i % 4 === 0 ? 1.5 : 1,
  delay: (i % 13) * 0.4,
  duration: 2 + (i % 6),
}))

export default function Starfield() {
  return (
    <div className="starfield" aria-hidden="true">

      {stars.map((star) => (
        <span
          key={star.id}
          className="star"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: `${star.delay}s`,
            animationDuration: `${star.duration}s`,
          }}
        />
      ))}

      <span className="shooting-star shooting-star-one" />
      <span className="shooting-star shooting-star-two" />

    </div>
  )
}
