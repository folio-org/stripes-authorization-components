import { renderHook } from '@folio/jest-config-stripes/testing-library/react';

import { useStableCallbacks } from './useStableCallbacks';

describe('useStableCallbacks', () => {
  it('returns functions with the same names', () => {
    const { result } = renderHook(() => useStableCallbacks({ a: jest.fn(), b: jest.fn() }));

    expect(Object.keys(result.current)).toEqual(['a', 'b']);
  });

  it('keeps the identity of the returned functions across renders', () => {
    const { result, rerender } = renderHook(() => useStableCallbacks({ a: () => 1, b: () => 2 }));
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
    expect(result.current.a).toBe(first.a);
    expect(result.current.b).toBe(first.b);
  });

  it('calls the latest callback with the given arguments and returns its result', () => {
    const { result, rerender } = renderHook(
      ({ factor }) => useStableCallbacks({ multiply: (value) => value * factor }),
      { initialProps: { factor: 2 } },
    );
    const { multiply } = result.current;

    expect(multiply(5)).toBe(10);

    rerender({ factor: 3 });

    expect(multiply(5)).toBe(15);
  });
});
