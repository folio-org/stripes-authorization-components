import PropTypes from 'prop-types';
import { memo } from 'react';
import { FormattedMessage } from 'react-intl';

import {
  Accordion,
  Loading,
} from '@folio/stripes/components';

import { CapabilitiesSection } from '../CapabilitiesSection';

import css from '../style.css';

// Memoized: with stable props (see RoleForm) a change of the selection doesn't re-render the accordion.
export const CapabilitiesSetsAccordion = memo(({
  capabilitySets,
  isCapabilitySetSelected,
  isLoading,
  onChangeCapabilitySetCheckbox,
  toggleCapabilitySetsHeaderCheckbox,
  isAllActionCapabilitySetsSelected,
  subscribeToSelection,
}) => {
  return (
    <Accordion
      label={(
        <>
          <FormattedMessage id="stripes-authorization-components.details.capabilitySets" />
          {isLoading && <span className={css.loadingInTitle}> <Loading /></span>}
        </>
      )}
    >
      <CapabilitiesSection
        readOnly={false}
        isCapabilitySelected={isCapabilitySetSelected}
        onChangeCapabilityCheckbox={onChangeCapabilitySetCheckbox}
        capabilities={capabilitySets}
        toggleCapabilitiesHeaderCheckbox={toggleCapabilitySetsHeaderCheckbox}
        isAllActionCapabilitiesSelected={isAllActionCapabilitySetsSelected}
        subscribeToSelection={subscribeToSelection}
      />
    </Accordion>
  );
});

CapabilitiesSetsAccordion.displayName = 'CapabilitiesSetsAccordion';

CapabilitiesSetsAccordion.propTypes = {
  isCapabilitySetSelected: PropTypes.func,
  onChangeCapabilitySetCheckbox: PropTypes.func,
  capabilitySets: PropTypes.object,
  isLoading: PropTypes.bool,
  toggleCapabilitySetsHeaderCheckbox: PropTypes.func,
  isAllActionCapabilitySetsSelected: PropTypes.func,
  subscribeToSelection: PropTypes.func,
};
