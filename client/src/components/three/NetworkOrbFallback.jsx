// components/three/NetworkOrbFallback.jsx
// Static / CSS-pulse SVG fallback rendered on reduced-motion, mobile, or low-power devices.

export default function NetworkOrbFallback() {
  const nodes = [
    { x: 180, y: 120 }, { x: 290, y: 75 }, { x: 430, y: 90 }, { x: 540, y: 155 },
    { x: 575, y: 270 }, { x: 520, y: 385 }, { x: 410, y: 430 }, { x: 270, y: 420 },
    { x: 160, y: 365 }, { x: 125, y: 255 }, { x: 220, y: 210 }, { x: 480, y: 220 },
    { x: 465, y: 330 }, { x: 235, y: 325 }, { x: 350, y: 95 }, { x: 350, y: 405 },
  ];

  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <svg viewBox="0 0 700 500" className="w-full max-w-[780px] opacity-65">
        <defs>
          <radialGradient id="eg-core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7CF5C8" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#5CC8FF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#07080C" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="350" cy="250" r="190" fill="url(#eg-core-glow)" />

        {nodes.map((n, i) => (
          <line
            key={`l-${i}`}
            x1="350"
            y1="250"
            x2={n.x}
            y2={n.y}
            stroke={i % 2 === 0 ? '#7CF5C8' : '#5CC8FF'}
            strokeOpacity="0.22"
            strokeWidth="1"
          />
        ))}

        {nodes.map((n, i) => (
          <circle
            key={`n-${i}`}
            cx={n.x}
            cy={n.y}
            r={i % 3 === 0 ? 4 : 2.5}
            fill={i % 2 === 0 ? '#7CF5C8' : '#5CC8FF'}
            fillOpacity="0.75"
          />
        ))}

        {/* Central phone-shaped node */}
        <rect
          x="332"
          y="218"
          width="36"
          height="64"
          rx="8"
          fill="#0D1017"
          stroke="#7CF5C8"
          strokeWidth="2"
        />
        <circle cx="350" cy="272" r="2.5" fill="#7CF5C8" />
      </svg>
    </div>
  );
}
