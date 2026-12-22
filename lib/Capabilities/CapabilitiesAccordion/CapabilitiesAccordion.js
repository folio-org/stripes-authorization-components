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
export const CapabilitiesAccordion = memo(({
  isCapabilitySelected,
  onChangeCapabilityCheckbox,
  isCapabilityInherited,
  capabilities,
  isLoading,
  toggleCapabilitiesHeaderCheckbox,
  isAllActionCapabilitiesSelected,
  subscribeToSelection,
}) => {
  return (
    <Accordion
      label={(
        <>
          <FormattedMessage id="stripes-authorization-components.details.capabilities" />
          {isLoading && <span className={css.loadingInTitle}> <Loading /></span>}
        </>
      )}
    >
      <CapabilitiesSection
        readOnly={false}
        isCapabilitySelected={isCapabilitySelected}
        onChangeCapabilityCheckbox={onChangeCapabilityCheckbox}
        capabilities={capabilities}
        isCapabilityInherited={isCapabilityInherited}
        toggleCapabilitiesHeaderCheckbox={toggleCapabilitiesHeaderCheckbox}
        isAllActionCapabilitiesSelected={isAllActionCapabilitiesSelected}
        subscribeToSelection={subscribeToSelection}
      />
      {!isLoading && (
        <p id="asterisk-policy-desc">
          <FormattedMessage id="stripes-authorization-components.details.nonSinglePolicyText" />
        </p>
      )}
    </Accordion>
  );
});

CapabilitiesAccordion.displayName = 'CapabilitiesAccordion';

CapabilitiesAccordion.propTypes = {
  isCapabilitySelected: PropTypes.func,
  onChangeCapabilityCheckbox: PropTypes.func,
  capabilities: PropTypes.object,
  isCapabilityInherited: PropTypes.func,
  isLoading: PropTypes.bool,
  toggleCapabilitiesHeaderCheckbox: PropTypes.func,
  isAllActionCapabilitiesSelected: PropTypes.func,
  subscribeToSelection: PropTypes.func,
};
