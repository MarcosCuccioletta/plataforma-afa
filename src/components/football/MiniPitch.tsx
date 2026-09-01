import type { Lineup } from '@/types/football'

// Places startXI players on a pitch using the API's "row:col" grid.
// Row 1 = goalkeeper (own goal); higher rows move toward the opponent's goal.
function layoutSlots(lineup: Lineup) {
  const withGrid = lineup.startXI.filter(p => p.player.grid)
  const rows = [...new Set(withGrid.map(p => Number(p.player.grid!.split(':')[0])))].sort((a, b) => a - b)
  const outfieldRows = rows.length - 1

  return withGrid.map(({ player }) => {
    const [rowNum, colNum] = player.grid!.split(':').map(Number)
    const rowIndex = rows.indexOf(rowNum)

    // Goalkeeper sits close to the byline; outfield lines fan out ahead of it
    // instead of splitting the whole pitch evenly (which stranded the GK).
    const yPct = rowIndex === 0
      ? 91
      : 76 - ((rowIndex - 1) / (outfieldRows - 1 || 1)) * 62

    const sameRow = withGrid
      .filter(p => Number(p.player.grid!.split(':')[0]) === rowNum)
      .sort((a, b) => Number(a.player.grid!.split(':')[1]) - Number(b.player.grid!.split(':')[1]))
    const posInRow = sameRow.findIndex(p => p.player.id === player.id)
    const count = sameRow.length

    // Narrower lines (e.g. a front two) stay central; wider lines (a back four)
    // stretch toward the touchlines — a fixed edge-to-edge spread made every
    // line look like a back four, including the strikers.
    const width = count === 1 ? 0 : Math.min(82, 22 + (count - 1) * 16)
    const left = 50 - width / 2
    const xPct = count === 1 ? 50 : left + (posInRow / (count - 1)) * width

    return { id: player.id, name: player.name, number: player.number, xPct, yPct, colNum }
  })
}

export default function MiniPitch({ lineup }: { lineup: Lineup }) {
  const slots = layoutSlots(lineup)

  return (
    <div className="relative rounded-xl overflow-hidden shadow-lg mx-auto" style={{ width: '100%', maxWidth: 400, aspectRatio: '0.72', background: '#2d7a2d' }}>
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 138" preserveAspectRatio="none">
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
          <rect key={i} x="0" y={i * 17.25} width="100" height="8.625" fill={i % 2 === 0 ? '#2d7a2d' : '#2a7228'} />
        ))}
        <rect x="3" y="3" width="94" height="132" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.6" />
        <line x1="3" y1="69" x2="97" y2="69" stroke="rgba(255,255,255,0.65)" strokeWidth="0.5" />
        <circle cx="50" cy="69" r="11" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.5" />
        <rect x="22" y="3" width="56" height="18" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.5" />
        <rect x="22" y="117" width="56" height="18" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.5" />
      </svg>

      {slots.map(slot => (
        <div
          key={slot.id}
          className="absolute flex flex-col items-center gap-1"
          style={{ left: `${slot.xPct}%`, top: `${slot.yPct}%`, transform: 'translate(-50%,-50%)' }}
        >
          <div className="w-9 h-9 rounded-full bg-brand-blue border-2 border-white shadow-md flex items-center justify-center shrink-0">
            <span className="text-white font-bold" style={{ fontSize: '11px' }}>{slot.number}</span>
          </div>
          <span
            className="text-white font-semibold leading-none text-center"
            style={{ fontSize: '9px', textShadow: '0 1px 3px rgba(0,0,0,0.95)', maxWidth: 68, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {slot.name}
          </span>
        </div>
      ))}
    </div>
  )
}
