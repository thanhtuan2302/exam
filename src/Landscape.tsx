export function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 800 178"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <path
          id="pine"
          d="M0 0-5 13-2 12-9 23-5 22-13 34-8 33-15 43-2 40-1 48H1L2 40 15 43 8 33 13 34 5 22 9 23 2 12 5 13Z"
        />
        <pattern
          id="water"
          width="108"
          height="19"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M7 6h53m13 7h23M33 16h12"
            stroke="currentColor"
            opacity=".28"
          />
        </pattern>
      </defs>
      <g className="stars" fill="#fff1cc">
        {Array.from({ length: 36 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 137) % 794}
            cy={(i * 27) % 91}
            r={i % 3 === 0 ? 1.65 : 1}
          />
        ))}
      </g>
      <circle cx="130" cy="81" r="32" fill="var(--sun)" />
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      >
        <path d="M190 53q6-2 10 4 3-7 10-8m15-14q4-1 7 3 3-5 7-5m-67 1q4-1 7 3 3-5 7-5" />
      </g>
      <path
        fill="currentColor"
        opacity=".16"
        d="M0 48l58 13 53 25 40-6 46 17 13-3 44 18 47-8 28 7 18-3 66 17 79-20 17 3 35-19 21 2 48-28 35 10 55-26 97-14v145H0Z"
      />
      <path
        fill="currentColor"
        opacity=".24"
        d="M0 60q69 8 92 35l23-1 40 17 29-5 77 21 56 8 98-4 97-11 30-11 32 1 59-22 19 3 51-23 97 4v106H0Z"
      />
      <path fill="var(--lake)" d="M0 132h800v46H0z" />
      <path fill="url(#water)" d="M0 132h800v46H0z" />
      <path
        fill="currentColor"
        opacity=".54"
        d="M0 85q56 4 125 33l46 2 70 18 87 6H0ZM800 74l-60 5-43 21-49 4-71 26-109 12h332Z"
      />
      <g transform="translate(426 150)">
        <path d="M-18 0H18L12 6H-12Z" fill="var(--ink)" />
        <path d="M0-36V-3H-16Z" fill="#fffef2" />
        <path d="M3-27V-3H16Z" fill="#e77e46" />
        <path
          d="M-8 10h21m-15 4h9m-13 4h12"
          stroke="var(--paper)"
          opacity=".7"
        />
      </g>
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(800 0) scale(-1 1)" : ""}>
          <path
            fill="currentColor"
            d="M0 98Q54 114 108 142L234 160 160 164 286 178H0Z"
          />
          {Array.from({ length: 32 }, (_, j) => {
            const x = j * 4.7,
              h =
                (1 - j / 38) *
                (0.55 + Math.sin(j * 43 + i) * 0.46) *
                (i ? 1.8 : 1.35);
            return (
              <use
                key={j}
                href="#pine"
                transform={`translate(${x} ${105 + x * 0.39 - h * 44}) scale(${h * 0.65} ${h})`}
                fill="currentColor"
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}
