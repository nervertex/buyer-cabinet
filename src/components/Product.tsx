import { useId } from 'react';

// Small schematic silhouettes to distinguish the pipe and fitting families.
export function Product({ id }: { id: number }) {
  const key = useId().replaceAll(':', '');
  const paint = 'url(#' + key + ')';
  const pipe = (x: number, width: number, rotation = 0) => (
    <g transform={'rotate(' + rotation + ' 32 32)'}>
      <rect x={x} y="21" width={width} height="22" rx="3" fill={paint} />
      <rect
        x={x + width - 10}
        y="18.5"
        width="11"
        height="27"
        rx="2"
        fill={paint}
        stroke="#8e452b"
        strokeWidth=".6"
      />
      <ellipse
        cx={x + width + 1}
        cy="32"
        rx="5.6"
        ry="12.6"
        fill="#77331c"
        stroke="#ef9a6f"
        strokeWidth="2"
      />
      <ellipse cx={x + width + 2} cy="33" rx="3.6" ry="10" fill="#49291f" />
    </g>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" width="52" height="52">
      <defs>
        <linearGradient id={key} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#a34723" />
          <stop offset=".18" stopColor="#ed8a53" />
          <stop offset=".32" stopColor="#ffb787" />
          <stop offset=".55" stopColor="#e57941" />
          <stop offset=".88" stopColor="#b94e24" />
          <stop offset="1" stopColor="#7d321c" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="54" rx="21" ry="3" fill="#172135" opacity=".08" />
      {id === 9 ? (
        <g transform="rotate(-20 32 32)">
          <rect x="4" y="25" width="56" height="18" rx="3" fill="#636c7a" />
          <rect x="12" y="18" width="38" height="30" rx="6" fill="#353945" />
          <rect x="12" y="16" width="38" height="6" rx="2" fill="#d7663a" />
          <rect x="28" y="10" width="7" height="10" rx="2" fill="#ac4523" />
        </g>
      ) : id === 3 || id === 4 ? (
        <g transform="translate(4 5) scale(.86) rotate(32 32 32)">
          <path
            d={id === 4 ? 'M20 6v17q0 10 12 10h9' : 'M6 12l18 17q4 4 14 4'}
            fill="none"
            stroke="#b3532a"
            strokeWidth="23"
          />
          <path
            d={id === 4 ? 'M17 6v16q0 9 14 9h9' : 'M4 10l19 17q4 4 14 4'}
            fill="none"
            stroke="#eb8852"
            strokeWidth="15"
          />
          {pipe(26, 23)}
        </g>
      ) : (
        <g transform="rotate(-32 32 32)">
          {(id === 5 || id === 10) && pipe(29, 22, -58)}
          {pipe(
            id === 7 ? 20 : id === 6 ? 14 : 6,
            id === 7 ? 20 : id === 6 ? 31 : id === 2 ? 42 : 47,
          )}
        </g>
      )}
    </svg>
  );
}
