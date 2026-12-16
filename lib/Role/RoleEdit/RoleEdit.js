import { isEmpty, isEqual } from 'lodash';
import PropTypes from 'prop-types';
import { useEffect, useState, useMemo } from 'react';
import { useQueryClient } from 'react-query';
import { useParams, useHistory } from 'react-router-dom';

import { useStripes } from '@folio/stripes/core';

import { MUTATION_ACTION_TYPE } from '../../constants';
import {
  useApplicationCapabilities,
  useApplicationCapabilitySets,
  useEditRoleMutation,
  useRoleById,
  useRoleCapabilities,
  useRoleCapabilitySets,
  useRoleMutationErrorHandler,
  useRoleSharing,
  useSelectionSignal,
  useShowCallout,
  useStableCallbacks,
} from '../../hooks';
import { isCapabilityVisible, isCapabilityDirect, isShared } from '../../utils';
import { RoleForm } from '../RoleForm';
import { getCheckboxHandlers, changesForUnselect } from '../utils';

export const RoleEdit = ({ path, tenantId }) => {
  const history = useHistory();
  const { id: roleId } = useParams();
  const queryClient = useQueryClient();
  const stripes = useStripes();
  const showCallout = useShowCallout();
  const { handleError } = useRoleMutationErrorHandler();

  const { roleDetails, isSuccess: isRoleDetailsLoaded } = useRoleById(roleId, { tenantId });

  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  // Stays true until the persisted role data has been copied into local state (including checkedAppIdsMap).
  // Until then the app capabilities/sets queries are disabled and would otherwise report "not loading".
  const [viewDataLoading, setViewDataLoading] = useState(true);

  const visibilityFilter = useMemo(
    () => (capability) => showHidden || isCapabilityVisible(capability),
    [showHidden],
  );

  // This useRoleCapabilities hook provides two main pieces of data for the view:
  // - initial state of selected capabilities for the role (all the checkboxes in the capabilities accordion.)
  // - a list of associated application ID's that is used to fetch associated capabilities and sets.
  const {
    initialRoleCapabilitiesSelectedMap,
    isSuccess: isInitialRoleCapabilitiesLoaded,
    isFetching: isRoleCapabilitiesFetching,
    capabilitiesAppIds
    // using expand=true to get all inherited and direct capablityAppIds for the role
    // so that this view can present the same applications as the Details view.
  } = useRoleCapabilities(
    roleId,
    tenantId,
    true,
    {},
    isCapabilityDirect,
  );

  const [checkedAppIdsMap, setCheckedAppIdsMap] = useState({});
  const [inheritedCapabilities, setInheritedCapabilities] = useState({});
  const [isUnselectApplicationConfirmationOpen, setIsUnselectApplicationConfirmationOpen] = useState(false);
  const [unselectedItemsInfo, setUnselectedItemsInfo] = useState({});

  // This useRoleCapabilitySets hook provides
  // - initial state of selected capability sets (checkboxes in the "Capability Sets" accordion)
  // - a list of associated application ID's that is used to fetch associated capabilities and sets.
  const {
    initialRoleCapabilitySetsSelectedMap,
    capabilitySetsCapabilities,
    isSuccess: isInitialRoleCapabilitySetsLoaded,
    isFetching: isRoleCapabilitySetsFetching,
    capabilitySetsAppIds,
  } = useRoleCapabilitySets(roleId, tenantId, {}, visibilityFilter);

  const {
    capabilities,
    selectedCapabilitiesMap,
    setSelectedCapabilitiesMap,
    roleCapabilitiesListIds,
    roleCapabilitiesListNames,
    isLoading: isAppCapabilitiesLoading,
    queryKeys: applicationCapabilitiesQueryKeys,
    actionCapabilities
  } = useApplicationCapabilities({
    checkedAppIdsMap,
    options: { tenantId },
    setInheritedCapabilities,
    filter: visibilityFilter,
  });

  const {
    capabilitySets,
    selectedCapabilitySetsMap,
    setSelectedCapabilitySetsMap,
    roleCapabilitySetsListIds,
    roleCapabilitySetsListNames,
    capabilitySetsList,
    isLoading: isAppCapabilitySetsLoading,
    queryKeys: applicationCapabilitySetsQueryKeys,
    actionCapabilitySets
  } = useApplicationCapabilitySets({
    checkedAppIdsMap,
    options: { tenantId },
    filter: visibilityFilter,
  });

  // Stable "assigned" state from the persisted roles' caps/capsets.
  const assignedAppIdsMap = useMemo(
    () => ({ ...capabilitiesAppIds, ...capabilitySetsAppIds }),
    [capabilitiesAppIds, capabilitySetsAppIds],
  );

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

  const isRoleShared = Boolean(stripes.hasInterface('consortia') && isShared(roleDetails));
  // Deep comparisons of maps with thousands of entries: only redo them when a map changes, not on every render.
  const shouldUpdateCapabilities = useMemo(
    () => !isEqual(initialRoleCapabilitiesSelectedMap, selectedCapabilitiesMap),
    [initialRoleCapabilitiesSelectedMap, selectedCapabilitiesMap],
  );
  const shouldUpdateCapabilitySets = useMemo(
    () => !isEqual(initialRoleCapabilitySetsSelectedMap, selectedCapabilitySetsMap),
    [initialRoleCapabilitySetsSelectedMap, selectedCapabilitySetsMap],
  );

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

  const isCapabilityInherited = (id) => !!inheritedCapabilities[id];
  /* inherited means that capability is included in some of the selected capability set,
  and not interactively selected. And we show that capabilities as inherited (read-only) and selected in the UI,
  instead of storing them in the selected capabilities
  */
  const isCapabilitySelected = (id) => !!selectedCapabilitiesMap[id] || isCapabilityInherited(id);
  const isCapabilitySetSelected = id => !!selectedCapabilitySetsMap[id];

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

  useEffect(() => {
    if (isRoleDetailsLoaded && roleDetails) {
      setRoleName(roleDetails.name);
      setDescription(roleDetails.description);
    }
  }, [isRoleDetailsLoaded, roleDetails]);

  const cleanupQueries = () => {
    queryClient.removeQueries({ queryKey: applicationCapabilitiesQueryKeys.flat() });
    queryClient.removeQueries({ queryKey: applicationCapabilitySetsQueryKeys.flat() });
  };

  const onClose = () => {
    cleanupQueries();
    history.push(`${path}/${roleId}`);
  };

  const roleData = {
    id: roleId,
    type: roleDetails?.type,
    metadata: roleDetails?.metadata,
    name: roleName,
    description,
  };
  const updateIndicators = {
    shouldUpdateCapabilities,
    shouldUpdateCapabilitySets,
  };

  const {
    isLoading: isRoleMutating,
    mutateRole,
  } = useEditRoleMutation(
    roleData,
    { roleCapabilitiesListIds, roleCapabilitySetsListIds, ...updateIndicators },
    { tenantId },
  );

  const {
    isLoading: isRoleSharing,
    upsertSharedRole,
  } = useRoleSharing();

  const onSubmit = async (event) => {
    event.preventDefault();

    try {
      if (isRoleShared) {
        await upsertSharedRole({
          role: { ...roleDetails, ...roleData },
          ...updateIndicators,
          capabilityNames: roleCapabilitiesListNames,
          capabilitySetNames: roleCapabilitySetsListNames,
        });
      } else {
        await mutateRole();
      }

      onClose();
      showCallout({ messageId: 'stripes-authorization-components.role.edit.success' });
    } catch (error) {
      await handleError(MUTATION_ACTION_TYPE.update, error);
    }
  };

  const isInitialDataReady = isInitialRoleCapabilitySetsLoaded && isInitialRoleCapabilitiesLoaded
    && !isRoleCapabilitiesFetching && !isRoleCapabilitySetsFetching;
  const isLoading = isRoleMutating || isRoleSharing;

  useEffect(() => {
    if (isInitialDataReady) {
      // Define the selected applications and capability sets based on role ID
      // and installed applications. We update checkedAppIdsMap,
      // which triggers useChunkedApplicationCapabilities and useChunkedApplicationCapabilitySets
      // to fetch the actual data for the tables.

      // Checked apps in the choose applications modal. Also used to fetch possible capabilities/sets for the view.
      setCheckedAppIdsMap({ ...capabilitiesAppIds, ...capabilitySetsAppIds });
      // Directly selected capabilities (NOT inherited) checkboxes in the Capabilities accordion.
      setSelectedCapabilitiesMap({ ...initialRoleCapabilitiesSelectedMap });
      // Selected Capability Sets in the capability sets accordion.
      setSelectedCapabilitySetsMap({ ...initialRoleCapabilitySetsSelectedMap });
      // Inherited capabilities presented in the Capabilities accordion - presented as 'readonly' checkboxes.
      setInheritedCapabilities({ ...capabilitySetsCapabilities });
      setViewDataLoading(false);
    }
    /* isInitialDataReady is enough to know if capabilities,capability sets fetched and can be settled safely to local state */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialDataReady]);

  return (
    <RoleForm
      title="stripes-authorization-components.crud.editRole"
      roleName={roleName}
      description={description}
      capabilities={capabilities}
      inheritedCapabilities={inheritedCapabilities}
      capabilitySets={capabilitySets}
      capabilitySetsList={capabilitySetsList}
      actionCapabilitySets={actionCapabilitySets}
      checkedAppIdsMap={checkedAppIdsMap}
      assignedAppIdsMap={assignedAppIdsMap}
      isLoading={isLoading || !isInitialDataReady || !isRoleDetailsLoaded}
      isCapabilitySelected={selectionCallbacks.isCapabilitySelected}
      isCapabilityInherited={selectionCallbacks.isCapabilityInherited}
      isCapabilitySetSelected={selectionCallbacks.isCapabilitySetSelected}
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
      isCapabilitiesLoading={viewDataLoading || isAppCapabilitiesLoading}
      isCapabilitySetsLoading={viewDataLoading || isAppCapabilitySetsLoading}
      unselectAllCapabilitiesAndSets={unselectAllCapabilitiesAndSets}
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

RoleEdit.propTypes = {
  path: PropTypes.string.isRequired,
  tenantId: PropTypes.string,
};
