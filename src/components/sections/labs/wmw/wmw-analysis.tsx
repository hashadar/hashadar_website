'use client';

import { useMemo } from 'react';
import { Button, Heading, Text } from '@/components/ui';
import { WmwHeatmapTable } from '@/components/sections/labs/wmw/wmw-heatmap';
import { WmwSankey } from '@/components/sections/labs/wmw/wmw-sankey';
import { WmwSmallMultiples } from '@/components/sections/labs/wmw/wmw-small-multiples';
import { fillTemplate } from '@/components/sections/labs/wmw/wmw-chart-kit';
import {
  useWmwData,
  withWmwData,
} from '@/components/sections/labs/wmw/wmw-provider';
import { WmwOverviewSkeleton } from '@/components/sections/labs/wmw/wmw-skeleton';
import { wmw } from '@/data';
import {
  buildWmwFlows,
  buildWmwHeatmap,
  buildWmwHoldingSeries,
} from '@/lib/wmw/analysis';
import type { WmwFacade } from '@/lib/wmw/facade';
import { formatCalendarMonth, formatGbp } from '@/lib/wmw/format';

export type WmwAnalysisProps = { wmwClient?: WmwFacade };

function Block({
  id,
  heading,
  description,
  children,
}: {
  id: string;
  heading: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="space-y-3 border-t border-[var(--border)] pt-4"
    >
      <div className="space-y-0.5">
        <h3
          id={id}
          className="font-body text-sm font-medium text-[var(--foreground)]"
        >
          {heading}
        </h3>
        <p className="font-body text-xs text-[var(--wmw-muted)]">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function WmwAnalysisInner() {
  const copy = wmw.analysis;
  const { snapshot, status, retry } = useWmwData();
  const flows = useMemo(
    () => (snapshot ? buildWmwFlows(snapshot, 12) : null),
    [snapshot],
  );
  const heatmap = useMemo(
    () => (snapshot ? buildWmwHeatmap(snapshot, 12) : null),
    [snapshot],
  );
  const series = useMemo(
    () =>
      snapshot
        ? buildWmwHoldingSeries(snapshot, 36)
        : { holdings: [], total: null },
    [snapshot],
  );

  if (status === 'loading') {
    return <WmwOverviewSkeleton label={wmw.overview.loadingLabel} />;
  }
  if (status === 'error') {
    return (
      <div role="alert" className="max-w-md space-y-3">
        <Text variant="muted" className="!text-[var(--wmw-muted)]">
          {wmw.overview.errorLabel}
        </Text>
        <Button type="button" variant="outline" size="xs" onClick={retry}>
          {wmw.overview.retryLabel}
        </Button>
      </div>
    );
  }
  if (!flows && !heatmap) {
    return (
      <div className="max-w-xl space-y-1">
        <Heading size="sm" as="h2">
          {copy.heading}
        </Heading>
        <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
          {copy.empty}
        </Text>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="space-y-0.5">
        <Heading size="sm" as="h2">
          {copy.heading}
        </Heading>
        <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
          {copy.description}
        </Text>
      </header>

      {flows ? (
        <Block
          id="wmw-flows-heading"
          heading={fillTemplate(copy.flowsHeading, {
            amount: formatGbp(flows.netChange),
          })}
          description={fillTemplate(copy.flowsDescription, {
            from: formatCalendarMonth(flows.from),
            to: formatCalendarMonth(flows.to),
          })}
        >
          <WmwSankey flows={flows} />
        </Block>
      ) : null}

      {heatmap ? (
        <Block
          id="wmw-heatmap-heading"
          heading={copy.heatmapHeading}
          description={copy.heatmapDescription}
        >
          <WmwHeatmapTable data={heatmap} />
        </Block>
      ) : null}

      {series.holdings.length > 0 ? (
        <Block
          id="wmw-multiples-heading"
          heading={copy.multiplesHeading}
          description={copy.multiplesDescription}
        >
          <WmwSmallMultiples holdings={series.holdings} total={series.total} />
        </Block>
      ) : null}
    </div>
  );
}

export const WmwAnalysis = withWmwData<WmwAnalysisProps>(WmwAnalysisInner);
