import { CfaCapture } from '@/components/sections/labs/cfa/cfa-capture';
import { cfa } from '@/data';
import { cfaMetadata } from '@/lib/cfa/metadata';

export const metadata = cfaMetadata(cfa.capture.heading);

export default async function CfaCapturePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // `?addTo=<questionId>`: Add part, from the Question page.
  const addTo = typeof params.addTo === 'string' && params.addTo ? params.addTo : null;
  return <CfaCapture key={addTo ?? 'new'} addToQuestionId={addTo} />;
}
