import { renderHook } from '@folio/jest-config-stripes/testing-library/react';

import { useStableArray } from './useStableArray';

describe('useStableArray', () => {
  const a = { id: 'a' };
  const b = { id: 'b' };

  it('returns the first array as is', () => {
    const first = [a, b];
    const { result } = renderHook(() => useStableArray(first));

    expect(result.current).toBe(first);
  });

  it('keeps the previous reference when a new array holds the same items', () => {
    const first = [a, b];
    const { result, rerender } = renderHook(({ array }) => useStableArray(array), { initialProps: { array: first } });

    rerender({ array: [a, b] });

    expect(result.current).toBe(first);
  });

  it('keeps the previous reference for consecutive empty arrays', () => {
    const first = [];
    const { result, rerender } = renderHook(({ array }) => useStableArray(array), { initialProps: { array: first } });

    rerender({ array: [] });

    expect(result.current).toBe(first);
  });

  it.each([
    ['an item is replaced', [a, { id: 'c' }]],
    ['an item is added', [a, b, { id: 'c' }]],
    ['an item is removed', [a]],
    ['the order changes', [b, a]],
  ])('returns the new array when %s', (_name, next) => {
    const { result, rerender } = renderHook(({ array }) => useStableArray(array), { initialProps: { array: [a, b] } });

    rerender({ array: next });

    expect(result.current).toBe(next);
  });
});
