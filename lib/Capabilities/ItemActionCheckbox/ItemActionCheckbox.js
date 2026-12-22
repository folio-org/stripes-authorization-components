import { memo } from 'react';
import PropTypes from 'prop-types';

import { NoValue } from '@folio/stripes/components';

import { CheckboxWithAsterisk } from '../CheckboxWithAsterisk';
import { useCheckboxAriaStates } from './hooks';

/**
 * Receives primitive `checked`/`inherited` values (instead of the isCapabilitySelected/isCapabilityInherited
 * callbacks) and is memoized, so toggling a header checkbox only re-renders the cells whose state changed.
 * `onChangeCapabilityCheckbox` must be referentially stable for the memoization to be effective.
 *
 * `actionLabel` is the already translated action name (e.g. "View"). A grid translates it once per action and
 * passes it to every cell, because react-intl's `formatMessage` is too expensive to call for each of the
 * thousands of cells on every render. Without it the cell translates the action itself.
 */
export const ItemActionCheckbox = memo(({
  item,
  action,
  actionLabel,
  onChangeCapabilityCheckbox,
  readOnly,
  checked,
  inherited,
}) => {
  const { getCheckboxAriaLabel } = useCheckboxAriaStates();
  const capabilityId = item.actions[action];

  if (!readOnly && !capabilityId) return null;

  if (readOnly && !checked) return <NoValue />;

  return (
    <CheckboxWithAsterisk
      aria-describedby="asterisk-policy-desc"
      aria-label={actionLabel ? `${actionLabel} ${item.resource}` : getCheckboxAriaLabel(action, item.resource)}
      onChange={event => {
        if (onChangeCapabilityCheckbox) {
          onChangeCapabilityCheckbox(event, capabilityId);
        }
      }}
      readOnly={readOnly || inherited}
      checked={checked}
    />
  );
});

ItemActionCheckbox.displayName = 'ItemActionCheckbox';

ItemActionCheckbox.propTypes = {
  item: PropTypes.shape({
    id: PropTypes.string.isRequired,
    description: PropTypes.string,
    resource: PropTypes.string.isRequired,
    applicationId: PropTypes.string.isRequired,
    actions: PropTypes.object,
  }),
  action: PropTypes.string.isRequired,
  actionLabel: PropTypes.string,
  onChangeCapabilityCheckbox: PropTypes.func,
  readOnly: PropTypes.bool,
  checked: PropTypes.bool,
  // The checked state comes from a parent capability set, so the checkbox can't be changed directly.
  inherited: PropTypes.bool,
};
