import { useRef } from 'react';

const isShallowEqualArray = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);

/**
 * Returns the same array reference for as long as the array's items are the same (compared by reference).
 *
 * Some data hooks (e.g. stripes-core's `useChunkedCQLFetch`) rebuild their result array on every render even when
 * the data didn't change. Everything derived from such an array (grouping, filtering, table rows) then gets rebuilt
 * on every render too, and memoized children re-render because their props are all brand new objects. Passing the
 * array through this hook keeps the reference stable, so those memoizations work again.
 *
 * @param {Array} array - an array that may be a new instance on every render
 * @returns {Array} the previous array if it has the same items, otherwise `array`
 */
export const useStableArray = (array) => {
  const ref = useRef(array);

  if (ref.current !== array && !isShallowEqualArray(ref.current, array)) {
    ref.current = array;
  }

  return ref.current;
};
