import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { WmwSeriesChart } from '@/components/sections/labs/wmw/wmw-series-chart';
import { formatRelativeAsOf } from '@/lib/wmw/format';

afterEach(cleanup);

const points = [
  { label: 'Jan 2026', value: 100 },
  { label: 'Feb 2026', value: 120 },
  { label: 'Mar 2026', value: 90 },
];

function renderChart() {
  return render(
    <WmwSeriesChart
      points={points}
      ariaLabel="Test series"
      formatValue={(v) => `£${v}`}
      tableToggleLabel="View as table"
      tableHeaders={['Month', 'Value']}
    />,
  );
}

describe('WmwSeriesChart', () => {
  it('is keyboard operable: arrow keys move through points and announce them', async () => {
    const user = userEvent.setup();
    renderChart();
    const group = screen.getByRole('group', { name: /Test series/ });
    expect(group).toHaveAttribute('tabindex', '0');

    await user.tab();
    expect(group).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Jan 2026');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Feb 2026');
    await user.keyboard('{End}');
    expect(screen.getByRole('tooltip')).toHaveTextContent('£90');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('exposes every value in a data table fallback', () => {
    renderChart();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(points.length + 1);
    expect(within(table).getByText('Feb 2026')).toBeInTheDocument();
    expect(within(table).getByText('£120')).toBeInTheDocument();
  });
});

describe('formatRelativeAsOf', () => {
  const now = Date.parse('2026-03-31T12:00:00Z');
  it('formats minutes, hours and days', () => {
    expect(formatRelativeAsOf('2026-03-31T11:59:40Z', now)).toBe('just now');
    expect(formatRelativeAsOf('2026-03-31T11:15:00Z', now)).toBe('45m ago');
    expect(formatRelativeAsOf('2026-03-31T09:00:00Z', now)).toBe('3h ago');
    expect(formatRelativeAsOf('2026-03-29T12:00:00Z', now)).toBe('2d ago');
  });
});
