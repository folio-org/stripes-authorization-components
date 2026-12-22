import PropTypes from 'prop-types';
import { useState, useMemo } from 'react';
import { useHistory } from 'react-router';
import { isEmpty } from 'lodash';

import { useQueryClient } from 'react-query';
import { MUTATION_ACTION_TYPE } from '../../constants';
import {
  useApplicationCapabilities,
  useApplicationCapabilitySets,
  useCreateRoleMutation,
  useRoleMutationErrorHandler,
  useSelectionSignal,
  useShowCallout,
  useStableCallbacks,
} from '../../hooks';
import { composeFilters, isCapabilityVisible } from '../../utils';
import { RoleForm } from '../RoleForm';
import { getCheckboxHandlers, changesForUnselect } from '../utils';

export const RoleCreate = ({
  path,
  tenantId,
}) => {
  const history = useHistory();
  const showCallout = useShowCallout();
  const queryClient = useQueryClient();
  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [checkedAppIdsMap, setCheckedAppIdsMap] = useState({});
  const [inheritedCapabilities, setInheritedCapabilities] = useState({});
  const [isUnselectApplicationConfirmationOpen, setIsUnselectApplicationConfirmationOpen] = useState(false);
  const [unselectedItemsInfo, setUnselectedItemsInfo] = useState({});
  const [showHidden, setShowHidden] = useState(false);

  const visibilityFilter = useMemo(
    () => (capability) => showHidden || isCapabilityVisible(capability),
    [showHidden],
  );
  // Future filters (search text, type, action, ...) are added here as their own
  // memoized predicate and appended to composeFilters below.
  const capabilitiesFilter = useMemo(
    () => composeFilters(visibilityFilter),
    [visibilityFilter],
  );

  const {
    capabilities,
    selectedCapabilitiesMap,
    setSelectedCapabilitiesMap,
    roleCapabilitiesListIds,
    isLoading: isAppCapabilitiesLoading,
    queryKeys: applicationCapabilitiesQueryKeys,
    actionCapabilities
  } = useApplicationCapabilities({
    checkedAppIdsMap,
    options: { tenantId },
    setInheritedCapabilities,
    filter: capabilitiesFilter
  });

  const {
    capabilitySets,
    selectedCapabilitySetsMap,
    setSelectedCapabilitySetsMap,
    roleCapabilitySetsListIds,
    capabilitySetsList,
    isLoading: isAppCapabilitySetsLoading,
    queryKeys: applicationCapabilitySetsQueryKeys,
    actionCapabilitySets
  } = useApplicationCapabilitySets({
    checkedAppIdsMap,
    options: { tenantId },
    filter: capabilitiesFilter
  });

  const { handleError } = useRoleMutationErrorHandler();

  const {
    onChangeCapabilityCheckbox,
    onChangeCapabilitySetCheckbox,
    toggleCapabilitiesHeaderCheckbox,
    isAllActionCapabilitiesSelected,
    isAllActionCapabilitySetsSelected,
    toggleCapabilitySetsHeaderCheckbox,
  } = getCheckboxHandlers({
    selectedCapabilitiesMap,
    setSelectedCapabilitiesMap,
    capabilitySetsList,
    setInheritedCapabilities,
    selectedCapabilitySetsMap,
    setSelectedCapabilitySetsMap,
    actionCapabilities,
    inheritedCapabilities,
    actionCapabilitySets,
  });

  const isCapabilitySetSelected = id => !!selectedCapabilitySetsMap[id];
  const isCapabilityInherited = id => !!inheritedCapabilities[id];
  /* inherited means that capability is included in the some of the capability set,
  and not interactively selected. And we show that capabilities as inherited (read-only) and selected in the UI,
  instead of storing them in the selected capabilities
  */
  const isCapabilitySelected = id => !!selectedCapabilitiesMap[id] || isCapabilityInherited(id);

  // The grids are memoized and don't re-render when the selection changes: give them callbacks with a stable
  // identity (that always use the latest state), and a signal that tells them when the selection did change.
  const selectionCallbacks = useStableCallbacks({
    onChangeCapabilityCheckbox,
    onChangeCapabilitySetCheckbox,
    toggleCapabilitiesHeaderCheckbox,
    toggleCapabilitySetsHeaderCheckbox,
    isAllActionCapabilitiesSelected,
    isAllActionCapabilitySetsSelected,
    isCapabilitySelected,
    isCapabilityInherited,
    isCapabilitySetSelected,
  });
  const subscribeToSelection = useSelectionSignal(
    selectedCapabilitiesMap,
    inheritedCapabilities,
    selectedCapabilitySetsMap,
  );

  const { mutateRole, isLoading } = useCreateRoleMutation(
    roleCapabilitiesListIds,
    roleCapabilitySetsListIds,
    null,
    { tenantId },
  );

  const cleanupQueries = () => {
    queryClient.removeQueries({ queryKey: applicationCapabilitiesQueryKeys.flat() });
    queryClient.removeQueries({ queryKey: applicationCapabilitySetsQueryKeys.flat() });
  };

  const onClose = () => {
    cleanupQueries();
    history.push(path);
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    try {
      const { id: roleId } = await mutateRole({ name: roleName, description });
      cleanupQueries();
      history.push(`${path}/${roleId}`);
      showCallout({ messageId: 'stripes-authorization-components.role.create.success' });
    } catch (error) {
      handleError(MUTATION_ACTION_TYPE.create, error);
    }
  };

  const unselectAllCapabilitiesAndSets = () => {
    setSelectedCapabilitiesMap({});
    setSelectedCapabilitySetsMap({});
    setInheritedCapabilities({});
  };

  const applyAppIdsChanges = (appIds) => {
    if (isEmpty(appIds)) {
      unselectAllCapabilitiesAndSets();
    }
    setCheckedAppIdsMap(appIds);
  };

  const onSubmitSelectApplications = (selectedAppIds, onCloseHandler) => {
    const unselectedAppInfo = changesForUnselect(selectedAppIds, checkedAppIdsMap,
      capabilities, capabilitySetsList, selectedCapabilitiesMap, selectedCapabilitySetsMap);

    if (unselectedAppInfo.isConfirmationNeeded) {
      setUnselectedItemsInfo({ ...unselectedAppInfo, selectedAppIds, onCloseHandler });
      setIsUnselectApplicationConfirmationOpen(true);
    } else if (onCloseHandler) { // Changes can be applied directly if no capabilities or capability sets would be unselected
      applyAppIdsChanges(selectedAppIds);
      onCloseHandler();
    }
  };

  return (
    <RoleForm
      title="stripes-authorization-components.crud.createRole"
      roleName={roleName}
      description={description}
      isLoading={isLoading}
      capabilities={capabilities}
      inheritedCapabilities={inheritedCapabilities}
      capabilitySets={capabilitySets}
      capabilitySetsList={capabilitySetsList}
      actionCapabilitySets={actionCapabilitySets}
      isCapabilityInherited={selectionCallbacks.isCapabilityInherited}
      isCapabilitySetSelected={selectionCallbacks.isCapabilitySetSelected}
      isCapabilitySelected={selectionCallbacks.isCapabilitySelected}
      subscribeToSelection={subscribeToSelection}
      setRoleName={setRoleName}
      setDescription={setDescription}
      setShowHidden={setShowHidden}
      showHidden={showHidden}
      onSubmit={onSubmit}
      onClose={onClose}
      onChangeCapabilityCheckbox={selectionCallbacks.onChangeCapabilityCheckbox}
      onChangeCapabilitySetCheckbox={selectionCallbacks.onChangeCapabilitySetCheckbox}
      selectedCapabilitySetsMap={selectedCapabilitySetsMap}
      selectedCapabilitiesMap={selectedCapabilitiesMap}
      onSaveSelectedApplications={onSubmitSelectApplications}
      checkedAppIdsMap={checkedAppIdsMap}
      assignedAppIdsMap={{}}
      isCapabilitiesLoading={isAppCapabilitiesLoading}
      isCapabilitySetsLoading={isAppCapabilitySetsLoading}
      toggleCapabilitiesHeaderCheckbox={selectionCallbacks.toggleCapabilitiesHeaderCheckbox}
      isAllActionCapabilitiesSelected={selectionCallbacks.isAllActionCapabilitiesSelected}
      toggleCapabilitySetsHeaderCheckbox={selectionCallbacks.toggleCapabilitySetsHeaderCheckbox}
      isAllActionCapabilitySetsSelected={selectionCallbacks.isAllActionCapabilitySetsSelected}
      isUnselectApplicationConfirmationOpen={isUnselectApplicationConfirmationOpen}
      setIsUnselectApplicationConfirmationOpen={setIsUnselectApplicationConfirmationOpen}
      unselectedItemsInfo={unselectedItemsInfo}
      applyAppIdsChanges={applyAppIdsChanges}
    />
  );
};

RoleCreate.propTypes = {
  path: PropTypes.string.isRequired,
  tenantId: PropTypes.string,
};
