import {
  useMemo,
  useRef,
} from 'react';

/**
 * Gives referentially stable versions of a fixed set of callbacks.
 *
 * Every returned function keeps the same identity for the lifetime of the component, but always calls the
 * latest version of the callback it wraps (so it never sees stale state or props). This lets memoized children
 * receive handlers that close over frequently changing state without re-rendering whenever that state changes.
 *
 * The set of keys must not change between renders.
 *
 * Don't call the returned functions while rendering the component that owns them: the latest callbacks
 * are only guaranteed to be in place once that render has finished.
 *
 * @param {Object.<string, Function>} callbacks - the callbacks to stabilize, by name
 * @returns {Object.<string, Function>} stable functions with the same names
 */
export const useStableCallbacks = (callbacks) => {
  const callbacksRef = useRef(callbacks);

  callbacksRef.current = callbacks;

  return useMemo(() => Object.fromEntries(
    Object.keys(callbacks).map(name => [name, (...args) => callbacksRef.current[name](...args)])
  // The keys are fixed for the lifetime of the component, see above.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), []);
};
