import {
  useLayoutEffect,
  useMemo,
} from 'react';

const createSelectionSignal = () => {
  const listeners = new Set();

  return {
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    notify: () => listeners.forEach(listener => listener()),
  };
};

/**
 * A stable "the selection changed" signal for the capabilities and capability sets grids.
 *
 * The grids are memoized and receive handlers with stable identities, so they don't re-render when the selection
 * changes. Instead they subscribe to this signal (through their `subscribeToSelection` prop) and update just the
 * checkboxes that changed. The signal fires after each commit in which one of the selection maps changed.
 *
 * @param {Object} selectedCapabilitiesMap - selected capability ids
 * @param {Object} inheritedCapabilities - capability ids inherited from selected capability sets
 * @param {Object} selectedCapabilitySetsMap - selected capability set ids
 * @returns {{subscribe: Function}} an object with a stable `subscribe(listener) => unsubscribe`
 */
export const useSelectionSignal = (selectedCapabilitiesMap, inheritedCapabilities, selectedCapabilitySetsMap) => {
  const signal = useMemo(createSelectionSignal, []);

  // Layout effects run children first, so by the time this runs the grids have subscribed and committed.
  useLayoutEffect(() => {
    signal.notify();
  }, [signal, selectedCapabilitiesMap, inheritedCapabilities, selectedCapabilitySetsMap]);

  return signal.subscribe;
};
