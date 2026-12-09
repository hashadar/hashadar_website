import type { Metadata } from 'next';
import { WmwAnalysis } from '@/components/sections/labs/wmw/wmw-analysis';
import { site, wmw } from '@/data';

export const metadata: Metadata = {
  title: `${wmw.analysis.heading} - ${site.metadata.author}`,
  description: wmw.analysis.description,
  robots: { index: false, follow: false },
};

export default function WmwAnalysisPage() {
  return <WmwAnalysis />;
}
