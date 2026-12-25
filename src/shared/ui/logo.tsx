export function Logo({ markOnly }: { markOnly: boolean }) {
  return (
    <div className="flex items-center gap-2 px-1.5 text-[17px] font-bold">
      <svg viewBox="12 8 74 84" width="22" height="26" aria-hidden="true">
        <path
          fill="#EC5C12"
          d="M24 8H74Q86 8 86 20V72L78 63L70 72L62 63L54 72L46 63L39 71L32 66L15 89Q12 92 12 87V20Q12 8 24 8Z"
        />
        <g strokeWidth="6" strokeLinecap="round">
          <path stroke="#FFF3DC" d="M27 25H60M27 37H50" />
          <path stroke="#FFB224" d="M27 50H40M69 50H71" />
        </g>
      </svg>
      {!markOnly && 'Money Tale'}
    </div>
  )
}
