import PropTypes from 'prop-types';
import {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import {
  FormattedMessage,
  useIntl,
} from 'react-intl';

import {
  Checkbox,
  Headline,
  MultiColumnList,
} from '@folio/stripes/components';

import {
  CAPABILITIES_COLUMN_NAMES,
  capabilitiesPropType,
  columnTranslations,
  columnWidths,
  visibleColumns,
} from '../constants';
import { ItemActionCheckbox } from '../ItemActionCheckbox';
import {
  getColumnMapping,
  getColumnMappingWithWrapper,
  getResultsFormatter,
} from '../utils';

const headerActions = [
  CAPABILITIES_COLUMN_NAMES.view,
  CAPABILITIES_COLUMN_NAMES.edit,
  CAPABILITIES_COLUMN_NAMES.create,
  CAPABILITIES_COLUMN_NAMES.delete,
  CAPABILITIES_COLUMN_NAMES.manage,
  CAPABILITIES_COLUMN_NAMES.execute,
];

// Module-level so the default doesn't create a new array (and a new formatter) on every render.
const NO_CAPABILITIES_TO_COMPARE = [];

// Subscribing to nothing: used when the parent doesn't provide `subscribeToSelection`.
const noopSubscribe = () => () => {};

// `read` returns one of these so that useSyncExternalStore can compare snapshots with Object.is.
// One of '', 's', 'i' or 'si'.
const toSnapshot = (selected, inherited) => `${selected ? 's' : ''}${inherited ? 'i' : ''}`;

/**
 * A tiny per-grid store that lets every checkbox cell subscribe to its own selected/inherited state.
 * The grid keeps `read` pointed at the latest `isCapabilitySelected` / `isCapabilityInherited` props and calls
 * `notify` after each commit. Each subscribed cell re-reads its own value and re-renders only if it changed,
 * so a select-all click re-renders just the checkboxes that flipped, not every row of the grid.
 */
const createSelectionStore = (read) => {
  const listeners = new Set();

  return {
    read,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    notify: () => listeners.forEach(listener => listener()),
  };
};

const SubscribedItemActionCheckbox = ({ store, capabilityId, ...rest }) => {
  const state = useSyncExternalStore(store.subscribe, () => store.read(capabilityId));

  return (
    <ItemActionCheckbox
      {...rest}
      checked={state.includes('s')}
      inherited={state.includes('i')}
    />
  );
};

SubscribedItemActionCheckbox.propTypes = {
  store: PropTypes.shape({
    read: PropTypes.func.isRequired,
    subscribe: PropTypes.func.isRequired,
  }).isRequired,
  capabilityId: PropTypes.string,
};

/**
 * One table of capabilities (or capability sets) of a single type, with a checkbox per action.
 *
 * Selection state is read through `isCapabilitySelected`, `isCapabilityInherited` and `isAllActionCapabilitiesSelected`.
 * Callers that keep those functions referentially stable (and the other props unchanged) can also pass
 * `subscribeToSelection`: the grid is memoized, so it then doesn't re-render when the selection changes. Instead it
 * is told through that subscription, and only the checkboxes (and header checkboxes) that changed update.
 * Without `subscribeToSelection` the grid reads the selection on each render, as usual.
 */
export const CapabilitiesGrid = memo(({
  content,
  readOnly,
  onChangeCapabilityCheckbox,
  isCapabilitySelected,
  isCapabilityInherited,
  capabilitiesToCompare = NO_CAPABILITIES_TO_COMPARE,
  isNeedToCompare = false,
  type,
  toggleCapabilitiesHeaderCheckbox,
  isAllActionCapabilitiesSelected,
  subscribeToSelection,
}) => {
  const { formatMessage } = useIntl();

  // The parents recreate the change handler on every render. Route through a ref so the memoized
  // ItemActionCheckbox cells receive a stable function and only re-render when their own state changes.
  const onChangeRef = useRef(onChangeCapabilityCheckbox);
  onChangeRef.current = onChangeCapabilityCheckbox;
  const stableOnChange = useCallback((event, id) => onChangeRef.current?.(event, id), []);

  // Selected/inherited state is not an input of the rows: each cell subscribes to its own value through the
  // store below. That keeps the row formatter referentially stable AND lets `pureRows` skip every row when the
  // selection changes, so only the checkboxes whose value actually flipped re-render.
  const isSelectedRef = useRef(isCapabilitySelected);
  isSelectedRef.current = isCapabilitySelected;
  const isInheritedRef = useRef(isCapabilityInherited);
  isInheritedRef.current = isCapabilityInherited;

  const storeRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = createSelectionStore((capabilityId) => (
      toSnapshot(isSelectedRef.current?.(capabilityId), isInheritedRef.current?.(capabilityId))
    ));
  }
  const selectionStore = storeRef.current;

  // After every commit of the grid the refs above point at the committed props: tell the cells to re-read.
  // Cells whose value didn't change bail out without rendering.
  useLayoutEffect(() => {
    selectionStore.notify();
  });

  // When the parent signals a selection change without re-rendering this grid, do the same.
  useLayoutEffect(
    () => subscribeToSelection?.(selectionStore.notify),
    [subscribeToSelection, selectionStore],
  );

  const hasOnChange = !!onChangeCapabilityCheckbox;

  // Translate each action's name once per grid instead of once per checkbox: formatMessage is costly
  // (it merges the intl formats on every call) and there are thousands of checkboxes.
  const actionLabels = useMemo(() => Object.fromEntries(
    headerActions.map(action => [action, formatMessage(columnTranslations[action])])
  ), [formatMessage]);

  const resultsFormatter = useMemo(() => {
    const renderItemActionCheckbox = (item, action) => (
      <SubscribedItemActionCheckbox
        store={selectionStore}
        capabilityId={item.actions?.[action]}
        action={action}
        actionLabel={actionLabels[action]}
        readOnly={readOnly}
        onChangeCapabilityCheckbox={hasOnChange ? stableOnChange : undefined}
        item={item}
      />
    );

    return getResultsFormatter({
      renderItemActionCheckbox,
      capabilitiesToCompare,
      isNeedToCompare,
    });
  }, [selectionStore, actionLabels, readOnly, hasOnChange, stableOnChange, capabilitiesToCompare, isNeedToCompare]);

  // Same ref pattern as above: keep the header onChange stable across renders.
  const toggleHeaderRef = useRef(toggleCapabilitiesHeaderCheckbox);
  toggleHeaderRef.current = toggleCapabilitiesHeaderCheckbox;

  // The refs above are written during render. That is only safe because every update to this grid is a
  // synchronous, always-committed render. Don't run the selection updates in a transition (or otherwise make
  // the render interruptible): the refs would then point at props that aren't on screen, and a second click
  // could be handled before the first commits. The header checkbox is deliberately driven by the real state.
  const isAllSelectedRef = useRef(isAllActionCapabilitiesSelected);
  isAllSelectedRef.current = isAllActionCapabilitiesSelected;

  // One character per header checkbox ('1' = every row of that column is selected). It is read through a
  // subscription, so the grid re-renders for a selection change only when one of its headers flips, and
  // columnMapping is only rebuilt then too.
  const headerCheckedKey = useSyncExternalStore(
    subscribeToSelection || noopSubscribe,
    () => headerActions.map(action => (isAllSelectedRef.current?.(action, type) ? '1' : '0')).join(''),
  );

  const handleHeaderChange = useCallback((action, checked) => {
    toggleHeaderRef.current?.(checked, type, action);
  }, [type]);

  const columnMapping = useMemo(() => {
    if (readOnly) return getColumnMapping(formatMessage);

    const renderHeaderActionCheckbox = (action) => {
      return <div key={action}>{formatMessage({ id:`stripes-authorization-components.columns.${action}` })} <Checkbox
        checked={headerCheckedKey[headerActions.indexOf(action)] === '1'}
        onChange={(event) => handleHeaderChange(action, event.target.checked)}
        aria-label={formatMessage({ id:'stripes-authorization-components.columns.header.checkbox' }, { action })}
      /></div>;
    };

    return getColumnMappingWithWrapper(formatMessage, renderHeaderActionCheckbox);
  }, [readOnly, formatMessage, headerCheckedKey, handleHeaderChange]);

  return (
    <div data-testid={`capabilities-${type}-type`}>
      <Headline size="large" margin="none" tag="h3">
        <FormattedMessage id={`stripes-authorization-components.details.${type}`} />
      </Headline>
      <MultiColumnList
        // The CSS grid renderer sizes the columns in CSS instead of measuring every cell and re-measuring on
        // every render, which is far cheaper for tables with hundreds of rows and checkboxes.
        useCSSGrid
        interactive={false}
        columnMapping={columnMapping}
        formatter={resultsFormatter}
        contentData={content}
        visibleColumns={visibleColumns[type]}
        columnWidths={columnWidths[type]}
        maxHeight={500}
        pureRows
      />
    </div>
  );
});

CapabilitiesGrid.displayName = 'CapabilitiesGrid';

CapabilitiesGrid.propTypes = {
  capabilitiesToCompare: capabilitiesPropType,
  content: capabilitiesPropType,
  isCapabilityInherited: PropTypes.func,
  isCapabilitySelected: PropTypes.func,
  isNeedToCompare: PropTypes.bool,
  onChangeCapabilityCheckbox: PropTypes.func,
  readOnly: PropTypes.bool,
  type: PropTypes.string,
  toggleCapabilitiesHeaderCheckbox: PropTypes.func,
  isAllActionCapabilitiesSelected: PropTypes.func,
  // Subscribes to "the selection changed" signals; returns the unsubscribe function.
  subscribeToSelection: PropTypes.func,
};
