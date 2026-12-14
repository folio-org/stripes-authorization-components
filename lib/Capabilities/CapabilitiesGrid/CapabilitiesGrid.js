import PropTypes from 'prop-types';
import {
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
  useTransition,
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

export const CapabilitiesGrid = ({
  content,
  readOnly,
  onChangeCapabilityCheckbox,
  isCapabilitySelected,
  isCapabilityInherited,
  capabilitiesToCompare = [],
  isNeedToCompare = false,
  type,
  toggleCapabilitiesHeaderCheckbox,
  isAllActionCapabilitiesSelected
}) => {
  const { formatMessage } = useIntl();

  // The parents recreate the change handler on every render. Route through a ref so the memoized
  // ItemActionCheckbox cells receive a stable function and only re-render when their own state changes.
  const onChangeRef = useRef(onChangeCapabilityCheckbox);
  onChangeRef.current = onChangeCapabilityCheckbox;
  const stableOnChange = useCallback((event, id) => onChangeRef.current?.(event, id), []);

  const renderItemActionCheckbox = (item, action) => {
    const capabilityId = item.actions?.[action];

    return (
      <ItemActionCheckbox
        action={action}
        readOnly={readOnly}
        inherited={!!isCapabilityInherited?.(capabilityId)}
        onChangeCapabilityCheckbox={onChangeCapabilityCheckbox ? stableOnChange : undefined}
        item={item}
        checked={!!isCapabilitySelected?.(capabilityId)}
      />
    );
  };

  // Same ref pattern as above: keep the header onChange stable across renders.
  const toggleHeaderRef = useRef(toggleCapabilitiesHeaderCheckbox);
  toggleHeaderRef.current = toggleCapabilitiesHeaderCheckbox;

  // Evaluate each header's checked state once per render; columnMapping is only rebuilt when one flips.
  const headerChecked = headerActions.map(action => !!isAllActionCapabilitiesSelected?.(action, type));

  // Optimistic header state: paint the clicked header checkbox immediately and run the (expensive)
  // selection update as a low-priority transition so the browser can paint before the rows re-render.
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState(null); // { action, checked } | null

  // Drop the optimistic value once the real state catches up...
  const hasCaughtUp = !!optimistic
    && headerChecked[headerActions.indexOf(optimistic.action)] === optimistic.checked;

  useEffect(() => {
    if (hasCaughtUp) setOptimistic(null);
  }, [hasCaughtUp]);

  // ...or fall back to the real state if it never does (e.g. the user cancelled a confirmation modal).
  useEffect(() => {
    if (!optimistic) return undefined;
    const timer = setTimeout(() => setOptimistic(null), 1000);
    return () => clearTimeout(timer);
  }, [optimistic]);

  const displayedChecked = headerActions.map((action, i) => (
    optimistic?.action === action ? optimistic.checked : headerChecked[i]
  ));
  const headerCheckedKey = displayedChecked.join(',');

  const handleHeaderChange = useCallback((action, checked) => {
    setOptimistic({ action, checked });
    startTransition(() => toggleHeaderRef.current(checked, type, action));
  }, [startTransition, type]);

  const columnMapping = useMemo(() => {
    if (readOnly) return getColumnMapping(formatMessage);

    const renderHeaderActionCheckbox = (action) => {
      return <div key={action}>{formatMessage({ id:`stripes-authorization-components.columns.${action}` })} <Checkbox
        checked={displayedChecked[headerActions.indexOf(action)]}
        onChange={(event) => handleHeaderChange(action, event.target.checked)}
        aria-label={formatMessage({ id:'stripes-authorization-components.columns.header.checkbox' }, { action })}
      /></div>;
    };

    return getColumnMappingWithWrapper(formatMessage, renderHeaderActionCheckbox);
    // displayedChecked is represented by headerCheckedKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, formatMessage, type, headerCheckedKey, handleHeaderChange]);

  // Rebuilt every render on purpose: it closes over the current selection state, and the memoized
  // ItemActionCheckbox cells are what keep unchanged rows cheap.
  const resultsFormatter = getResultsFormatter({
    renderItemActionCheckbox,
    capabilitiesToCompare,
    isNeedToCompare
  });

  return (
    <div data-testid={`capabilities-${type}-type`}>
      <Headline size="large" margin="none" tag="h3">
        <FormattedMessage id={`stripes-authorization-components.details.${type}`} />
      </Headline>
      <MultiColumnList
        interactive={false}
        columnMapping={columnMapping}
        formatter={resultsFormatter}
        contentData={content}
        visibleColumns={visibleColumns[type]}
        columnWidths={columnWidths[type]}
        maxHeight={500}
      />
    </div>
  );
};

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
};
