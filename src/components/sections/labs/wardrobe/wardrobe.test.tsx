import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createDemoWardrobeStore } from '@/lib/wardrobe/demo-store';
import { WardrobeAdd } from './wardrobe-add';
import { WardrobeInventory } from './wardrobe-inventory';
import { WardrobeItem } from './wardrobe-item';
import { WardrobePlaces } from './wardrobe-places';
import { WardrobeProvider } from './wardrobe-provider';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

function renderWith(ui: React.ReactNode, store = createDemoWardrobeStore()) {
  const createStore = async () => store;
  render(<WardrobeProvider createStore={createStore}>{ui}</WardrobeProvider>);
  return store;
}

describe('Wardrobe lab', () => {
  it('searches items and moves the selected one', async () => {
    const store = renderWith(<WardrobeInventory />);
    fireEvent.change(await screen.findByLabelText('Search'), { target: { value: 'jumper' } });
    expect(screen.getByText('1 of 3 items')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    fireEvent.click(screen.getByRole('button', { name: /Sample jumper/ }));
    fireEvent.change(screen.getByLabelText('Move selected to'), { target: { value: 'rail-1' } });

    await waitFor(async () => {
      const jumper = (await store.listItems()).find((i) => i.name === 'Sample jumper');
      expect(jumper?.placeId).toBe('rail-1');
    });
  });

  it('files a chosen photo in the picked place', async () => {
    URL.createObjectURL = () => 'blob:x';
    const photo = new Blob(['x'], { type: 'image/webp' });
    const store = renderWith(<WardrobeAdd prepare={async () => ({ original: photo, cutout: null })} />);
    fireEvent.change(await screen.findByLabelText('File them in'), { target: { value: 'shelf-1' } });
    fireEvent.change(screen.getByLabelText('Choose photos'), {
      target: { files: [new File(['x'], 'tee.jpg', { type: 'image/jpeg' })] },
    });

    expect(await screen.findByText('Saved. Check the details when you can.')).toBeInTheDocument();
    expect((await store.listItems()).at(-1)).toMatchObject({ placeId: 'shelf-1', name: 'Demo suggestion' });
  });

  it('saves edits to an item and marks it checked', async () => {
    const store = createDemoWardrobeStore();
    const [first] = await store.listItems();
    await store.updateItem(first.id, { needsReview: true });
    renderWith(<WardrobeItem itemId={first.id} />, store);
    fireEvent.change(await screen.findByLabelText('Brand'), { target: { value: 'Acme' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect((await store.listItems())[0]).toMatchObject({ brand: 'Acme', needsReview: false });
  });

  it('adds a shelf to a unit and will not remove a place in use', async () => {
    const store = renderWith(<WardrobePlaces />);
    fireEvent.click(await screen.findByRole('button', { name: '+ shelf' }));
    expect(await screen.findByDisplayValue('Shelf 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove Top shelf' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Shelf 2' })).toBeInTheDocument();
    expect(await store.listPlaces()).toHaveLength(5);
  });
});
