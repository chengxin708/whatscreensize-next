import type { TVProduct } from '@/types/product';

interface PKSpecTableProps {
  left: TVProduct;
  right: TVProduct;
}

const SPEC_ROWS = [
  { label: 'Panel', key: 'panel_type' },
  { label: 'Resolution', key: 'resolution' },
  { label: 'Price', key: 'price_range' },
  { label: 'Year', key: 'year' },
] as const;

export function PKSpecTable({ left, right }: PKSpecTableProps) {
  return (
    <div className="bento-card">
      <div className="text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-dim)' }}>
        Spec comparison
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th className="text-left py-2" style={{ color: 'var(--text-dim)' }}></th>
            <th className="text-left py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
              {left.brand} {left.model}
            </th>
            <th className="text-left py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
              {right.brand} {right.model}
            </th>
          </tr>
        </thead>
        <tbody>
          {SPEC_ROWS.map((row) => (
            <tr key={row.key} style={{ borderBottom: '1px solid var(--border)' }}>
              <td className="py-2" style={{ color: 'var(--text-dim)' }}>{row.label}</td>
              <td className="py-2 font-mono" style={{ color: 'var(--text-secondary)' }}>
                {String(left[row.key as keyof TVProduct] ?? '—')}
              </td>
              <td className="py-2 font-mono" style={{ color: 'var(--text-secondary)' }}>
                {String(right[row.key as keyof TVProduct] ?? '—')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
