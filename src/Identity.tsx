import mark from "./hexaselect.svg?inline";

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
      <circle cx="62" cy="172" r="7" fill="#f2ba92" />
      <circle cx="370" cy="52" r="6" fill="#fffcf3" />
      <path
        d="m127 149 94-43 94 43v17l-94 43-94-43Z"
        fill="url(#hatch)"
        stroke="none"
      />
      {["#f1b78f", "#adc5e2", "#fffbef"].map((fill, i) => (
        <g key={fill} transform={"translate(210 " + (137 - i * 34) + ")"}>
          <path d="m-90 -8 90 -41 90 41v20L0 53l-90-41Z" fill={fill} />
          <path d="m0 33 90-41v20L0 53Z" fill="url(#hatch)" />
          <path d="M-90-8 0 33v20" />
        </g>
      ))}
      <path d="m168 59 15-7 23 11 28-28 20 7-43 39Z" fill="#427764" />
      <use href="#spark" transform="translate(105 50)" fill="#fffcf3" />
      <use
        href="#spark"
        transform="translate(333 147) scale(1.26)"
        fill="#f4c486"
      />
      <use
        href="#spark"
        transform="translate(360 115) scale(.5)"
        fill="currentColor"
      />
      <path d="M284 34l11-14m-1 23 20-7m-44-9 2-11" strokeWidth="3" />
    </svg>
  );
}
