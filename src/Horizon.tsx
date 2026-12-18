export default function Horizon() {
  return (
    <svg
      className="horizon"
      aria-hidden="true"
      viewBox="0 0 540 312"
      fill="none"
    >
      <circle
        cx="350"
        cy="149"
        r="137"
        stroke="#94e3cc"
        strokeOpacity=".3"
        strokeDasharray="3 9"
      />
      <circle cx="350" cy="149" r="107" stroke="#94e3cc" strokeOpacity=".4" />
      <circle cx="350" cy="149" r="76" fill="#ffce72" />
      <path
        d="M95 120q18-6 33 11 4-20 25-21M182 72q12-4 23 8 3-14 17-15M461 44q12-4 23 8 3-14 17-15"
        stroke="#fff5ce"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M0 235Q105 108 230 165T540 115V312H0Z" fill="#52b9a3" />
      <path d="M0 274Q140 237 249 194T540 219V312H0Z" fill="#9ae0be" />
      <path d="M0 191Q65 171 232 235T540 206V312H0Z" fill="#137e75" />
      <path d="M0 294Q138 216 257 264T540 247V312H0Z" fill="#095453" />
      <path
        d="M185 312Q410 261 321 239T346 195Q300 208 354 221T290 312"
        fill="#ffe4a4"
      />
      <g fill="#093d43">
        <path d="M475 273l17-115 18 115zM451 273l12-81 12 81zM117 271l12-108 17 108Z" />
      </g>
    </svg>
  );
}
