// The student at a desk, drawn in two passes (ink outline, then fill) so the
// limbs read as one shape. The AR overlay (dashes, sight line, diamonds) is
// animated by the classes on the demo section: .drawn and .fixed.
export default function DeskScene({ label }) {
  return (
    <svg className="scene" viewBox="0 0 560 440" role="img" aria-label={label}>
      {/* furniture */}
      <path className="o" d="M20 400H540" />
      <rect className="f" x="84" y="140" width="16" height="150" rx="8" />
      <path className="o" d="M100 284V400M198 284V400" />
      <rect className="f" x="236" y="374" width="84" height="26" rx="3" />
      <path className="o" d="M306 262V400M524 262V400" />
      {/* books */}
      <g>
        <rect className="book" x="404" y="230" width="112" height="20" rx="2" fill="#FF4D6D" stroke="#15130F" strokeWidth="2.5" />
        <rect className="book" x="410" y="210" width="104" height="20" rx="2" fill="#C8F169" stroke="#15130F" strokeWidth="2.5" />
        <rect className="book" x="400" y="190" width="110" height="20" rx="2" fill="#F7F3EA" stroke="#15130F" strokeWidth="2.5" />
      </g>
      <rect className="f" x="290" y="250" width="250" height="12" rx="3" />
      <rect x="296" y="243" width="92" height="7" rx="2" fill="#15130F" />
      <g className="laptop">
        <rect x="410" y="244" width="100" height="6" rx="2" fill="#15130F" />
        <path d="M494 246 L510 164 L524 166 L508 246 Z" fill="#F7F3EA" stroke="#15130F" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      {/* person: outline pass then fill pass */}
      <g className="lo">
        <path d="M158 160L150 262" strokeWidth="62" />
        <path d="M150 262H272" strokeWidth="36" />
        <path d="M272 262V364" strokeWidth="31" />
        <path d="M266 366H310" strokeWidth="17" />
        <path d="M166 136L162 154" strokeWidth="24" />
        <path d="M168 172L212 232" strokeWidth="27" />
        <path d="M212 232L318 240" strokeWidth="23" />
      </g>
      <rect className="f" x="84" y="270" width="130" height="14" rx="7" />
      <g className="li">
        <path d="M158 160L150 262" strokeWidth="56" />
        <path d="M150 262H272" strokeWidth="30" />
        <path d="M272 262V364" strokeWidth="25" />
        <path d="M266 366H310" strokeWidth="11" />
        <path d="M166 136L162 154" strokeWidth="18" />
        <path d="M168 172L212 232" strokeWidth="21" />
        <path d="M212 232L318 240" strokeWidth="17" />
      </g>
      <circle cx="322" cy="240" r="9" fill="#FBFAFF" stroke="#15130F" strokeWidth="2.5" />
      <circle cx="172" cy="108" r="30" fill="#FBFAFF" stroke="#15130F" strokeWidth="2.5" />
      <circle cx="192" cy="104" r="3.5" fill="#15130F" />
      {/* AR overlay */}
      <path className="dash" d="M192 104H548" />
      <path className="dash v" d="M516 56V404" />
      <path className="dash" d="M192 414H516" />
      <path className="o" d="M192 406V422M516 406V422" strokeWidth="2" />
      <line className="sight" x1="192" y1="104" x2="516" y2="104" />
      <path className="arc" d="M240 104 A48 48 0 0 1 239.1 113" />
      <rect className="dia" x="-5" y="-5" width="10" height="10" transform="translate(192 104) rotate(45)" />
      <rect className="dia" x="-5" y="-5" width="10" height="10" transform="translate(516 104) rotate(45)" />
      <path className="o" d="M16 46V14H48M512 14H544V46M544 394V426H512M48 426H16V394" strokeWidth="3" />
    </svg>
  );
}
