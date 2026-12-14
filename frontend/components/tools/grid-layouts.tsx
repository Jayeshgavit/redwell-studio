export function GridLayouts({ rows, choose }: { rows: number; choose: (rows: number) => void }) {
  return (
    <fieldset aria-label="Grid layout" className="grid-layouts">
      {[1, 2, 3, 4].map((count) => (
        <button
          key={count}
          type="button"
          aria-label={`3 columns, ${count} ${count === 1 ? "row" : "rows"}`}
          aria-pressed={rows === count}
          onClick={() => choose(count)}
        >
          <svg aria-hidden="true" width="36" height="32" viewBox="0 0 36 32" fill="currentColor">
            {Array.from({ length: count * 3 }, (_, i) => i).map(i => (
              <rect key={i} x={4 + (i % 3) * 10} y={17 - count * 4 + Math.floor(i / 3) * 8} width="8" height="6" rx="1" />
            ))}
          </svg>
          3 × {count}
        </button>
      ))}
    </fieldset>
  );
}
