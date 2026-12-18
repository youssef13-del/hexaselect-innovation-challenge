import mark from "../assets/hexaselect.svg?inline";

export function Identity() {
  return (
    <div className="brand">
      <img alt="" src={mark} />
      Hexa<span>Select</span>
    </div>
  );
}

export function CampaignArt() {
  return (
    <svg
      viewBox="0 0 420 212"
      className="art"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="hatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <path d="M0 0v6" strokeWidth="2.6" />
        </pattern>
        <path
          id="spark"
          d="M0 -20Q2 -2 18 0Q2 2 0 20Q-2 2 -18 0Q-2 -2 0 -20Z"
        />
      </defs>
      <ellipse
        cx="216"
        cy="112"
        rx="196"
        ry="48"
        transform="rotate(-16 216 112)"
        strokeDasharray="5 8"
        strokeWidth="1.6"
      />
      <circle cx="62" cy="172" r="7" fill="#ff906d" />
      <circle cx="370" cy="52" r="6" fill="#ffffff" />
      <g>
        <g transform="rotate(12 210 110)">
          <path
            d="M184 150C184 125 148 119 148 79a62 62 0 1 1 124 0c0 40-36 46-36 71Z"
            fill="#ffdf54"
            strokeWidth="3"
          />
          <path
            d="M246 34Q288 79 245 118Q228 133 228 149H211Q212 129 234 110Q267 79 246 34Z"
            fill="#ffad47"
            stroke="none"
          />
          <path d="M165 68Q169 45 193 35" stroke="#fffdf0" strokeWidth="9" />
          <circle cx="164" cy="83" r="4.5" fill="#fffdf0" stroke="none" />
          <path
            d="M201 150L191 94C188 74 168 87 184 98C196 106 224 106 236 98C252 87 232 74 229 94L219 150"
            strokeWidth="3.5"
          />
          <path d="M193 178a17 17 0 0 0 34 0Z" fill="currentColor" />
          <rect x="183" y="148" width="54" height="34" rx="10" fill="#83caff" />
          <path d="M218 149H227Q236 149 236 158V172Q236 181 227 181H218Z" fill="url(#hatch)" stroke="none" />
          {[146,158,170].map(y => (
            <rect key={y} x="180" y={y} width="60" height="10" rx="5" fill="#fffef5" transform="rotate(-4 210 163)" />
          ))}
        </g>
      </g>
      <g strokeWidth="3.5">
        <path d="M143 42L130 30M136 67L113 62M137 92L122 96M291 39L305 24M303 68L326 63M304 96L320 101" />
      </g>
      <use href="#spark" transform="translate(105 50)" fill="#ffffff" />
      <use
        href="#spark"
        transform="translate(333 147) scale(1.26)"
        fill="#ffda47"
      />
      <use
        href="#spark"
        transform="translate(360 115) scale(.5)"
        fill="currentColor"
      />
    </svg>
  );
}
