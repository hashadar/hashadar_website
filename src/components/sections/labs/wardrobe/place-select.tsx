'use client';

import { orderedPlaces } from '@/lib/wardrobe/places';
import type { Place } from '@/lib/wardrobe/types';
import { field } from './wardrobe-ui';

export function PlaceSelect({
  places,
  value,
  onChange,
  emptyLabel = 'Not filed yet',
  extra,
  ...props
}: {
  places: Place[];
  value: string;
  onChange: (value: string) => void;
  emptyLabel?: string;
  extra?: Array<{ value: string; label: string }>;
  id?: string;
  'aria-label'?: string;
}) {
  return (
    <select {...props} className={field} value={value} onChange={(e) => onChange(e.target.value)}>
      {extra?.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
      <option value="">{emptyLabel}</option>
      {orderedPlaces(places).map(({ place, depth }) => (
        <option key={place.id} value={place.id}>
          {`${'\u00a0\u00a0'.repeat(depth)}${place.name}`}
        </option>
      ))}
    </select>
  );
}
