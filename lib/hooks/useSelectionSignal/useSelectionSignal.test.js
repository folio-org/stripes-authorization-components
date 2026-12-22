import { renderHook } from '@folio/jest-config-stripes/testing-library/react';

import { useSelectionSignal } from './useSelectionSignal';

describe('useSelectionSignal', () => {
  const initialProps = { selected: {}, inherited: {}, selectedSets: {}, other: 0 };
  const renderSignal = () => renderHook(
    ({ selected, inherited, selectedSets }) => useSelectionSignal(selected, inherited, selectedSets),
    { initialProps },
  );

  it('returns a subscribe function that keeps its identity', () => {
    const { result, rerender } = renderSignal();
    const { current: subscribe } = result;

    rerender({ ...initialProps, selected: { a: true } });

    expect(result.current).toBe(subscribe);
  });

  it.each([
    ['selected capabilities', { selected: { a: true } }],
    ['inherited capabilities', { inherited: { a: true } }],
    ['selected capability sets', { selectedSets: { a: true } }],
  ])('notifies listeners after %s change', (_name, change) => {
    const { result, rerender } = renderSignal();
    const listener = jest.fn();

    result.current(listener);
    rerender({ ...initialProps, ...change });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not notify listeners when nothing it watches changed', () => {
    const { result, rerender } = renderSignal();
    const listener = jest.fn();

    result.current(listener);
    rerender({ ...initialProps, other: 1 });

    expect(listener).not.toHaveBeenCalled();
  });

  it('stops notifying a listener once it unsubscribed', () => {
    const { result, rerender } = renderSignal();
    const listener = jest.fn();
    const unsubscribe = result.current(listener);

    unsubscribe();
    rerender({ ...initialProps, selected: { a: true } });

    expect(listener).not.toHaveBeenCalled();
  });
});
