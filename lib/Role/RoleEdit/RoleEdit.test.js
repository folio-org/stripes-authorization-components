import { axe, toHaveNoViolations } from 'jest-axe';

import userEvent from '@folio/jest-config-stripes/testing-library/user-event';
import {
  act,
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';
import { CalloutContext } from '@folio/stripes/core';

import { renderWithRouter } from 'helpers';
import {
  useApplicationCapabilities,
  useApplicationCapabilitySets,
  useEditRoleMutation,
  useRoleById,
  useRoleCapabilities,
  useRoleCapabilitySets,
  useRoleSharing,
} from '../../hooks';
import { isShared } from '../../utils';
import { RoleEdit } from './RoleEdit';

const mockPutRequest = jest.fn().mockReturnValue({ ok: true });
const mockPostRequest = jest.fn().mockReturnValue({ ok: true });
const mockSetSelectedCapabilitiesMap = jest.fn();
const mockSetSelectedCapabilitySetsMap = jest.fn();


jest.mock('../../hooks', () => ({
  ...jest.requireActual('../../hooks'),
  useCapabilities: jest.fn(),
  useEditRoleMutation: jest.fn(),
  useRoleById: jest.fn(),
  useCapabilitySets: jest.fn(),
  useApplicationCapabilities: jest.fn(),
  useApplicationCapabilitySets: jest.fn(),
  useRoleCapabilities: jest.fn(),
  useRoleCapabilitySets: jest.fn(),
  useRoleSharing: jest.fn(),
}));
jest.mock('../../utils', () => ({
  ...jest.requireActual('../../utils'),
  isShared: jest.fn(() => false),
}));

const mockMutateFn = jest.fn(() => Promise.resolve({ id: 'role-id' }));
jest.mock('react-query', () => ({
  ...jest.requireActual('react-query'),
  useMutation: jest.fn(() => ({ mutate: mockMutateFn, isLoading: false })),
}));

const mockRemoveQueries = jest.fn();
jest.mock('react-query', () => ({
  ...jest.requireActual('react-query'),
  useQueryClient: jest.fn(() => ({
    clear: jest.fn(),
    removeQueries: mockRemoveQueries
  }))
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: jest.fn().mockReturnValue({ id: 1 }),
  useHistory: jest.fn(() => ({ push: jest.fn() })),
}));

const mockPluggableOnClose = jest.fn();

const mockSubmitPluginImplementation = jest.fn().mockImplementation((onSave, checkedAppIdsMap) => {
  return () => onSave(checkedAppIdsMap, mockPluggableOnClose);
});

jest.mock('@folio/stripes/core', () => ({
  ...jest.requireActual('@folio/stripes/core'),
  useOkapiKy: () => ({
    put: mockPutRequest,
    post: mockPostRequest
  }),
  Pluggable: ({ checkedAppIdsMap, onSave, assignedAppIdsMap }) => {
    return <div data-testid="pluggable-select-application" data-assigned-app-ids-map={JSON.stringify(assignedAppIdsMap)}>
      <button data-testid="pluggable-submit-button" type="button" onClick={mockSubmitPluginImplementation(onSave, checkedAppIdsMap)}>Select application</button>
    </div>;
  }
}));

jest.mock('@folio/stripes/components', () => {
  const original = jest.requireActual('@folio/stripes/components');
  return {
    ...original,
    Layer: jest.fn(({ children }) => <div data-testid="mock-layer">{children}</div>)
  };
});

const sendCallout = jest.fn();

const renderComponent = () => render(renderWithRouter(
  <CalloutContext.Provider value={{ sendCallout }}>
    <RoleEdit path="/auz/roles/1" />
  </CalloutContext.Provider>
));

describe('RoleEdit', () => {
  const mockMutateRole = jest.fn();
  const upsertSharedRole = jest.fn(() => Promise.resolve());

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    jest.clearAllMocks();
  });

  beforeEach(() => {
    mockMutateRole.mockClear();
    upsertSharedRole.mockClear();
    useEditRoleMutation.mockReturnValue({ mutateRole: mockMutateRole, isLoading: false });
    useRoleCapabilities.mockReturnValue({
      initialRoleCapabilitiesSelectedMap: { '6e59c367-888a-4561-a3f3-3ca677de437f': true },
      isSuccess: true
    });
    useRoleById.mockReturnValue({
      roleDetails: { id: '1', name: 'Admin', description: 'Description' },
      isSuccess: true
    });
    useRoleCapabilitySets.mockReturnValue({
      initialRoleCapabilitySetsSelectedMap: {},
      isSuccess: true,
      capabilitySetsAppIds: { 'app-platform-complete-0.0.5': true }
    });
    useRoleSharing
      .mockClear()
      .mockReturnValue({ upsertSharedRole });
    useApplicationCapabilities.mockReturnValue({
      capabilities: {
        data: [{
          id: '6e59c367-888a-4561-a3f3-3ca677de437f',
          applicationId: 'app-platform-complete-0.0.5',
          resource: 'Data type resource 1',
          actions: { 'view': '6e59c367-888a-4561-a3f3-3ca677de437f' },
          visible: true,
        },
        {
          id: '5c5198f9-de27-4349-9537-dc0b2b41c8c3',
          applicationId: 'app-platform-complete-0.0.5',
          resource: 'Data type resource 2',
          'actions': { 'edit': '5c5198f9-de27-4349-9537-dc0b2b41c8c3' },
          visible: true,
        }],
        procedural: [{
          id: '98af4c92-1df2-4916-96b4-886bec72ad29',
          applicationId: 'app-platform-complete-0.0.5',
          resource: 'Procedural type resource',
          actions: { execute: '98af4c92-1df2-4916-96b4-886bec72ad29' },
          visible: true,
        }],
        settings: []
      },
      roleCapabilitiesListIds: ['5c5198f9-de27-4349-9537-dc0b2b41c8c3'],
      selectedCapabilitiesMap: { '5c5198f9-de27-4349-9537-dc0b2b41c8c3': true },
      setSelectedCapabilitiesMap: mockSetSelectedCapabilitiesMap,
      isLoading: false,
      queryKeys: ['core', ['app-platform-complete-0.0.5']],
      actionCapabilities: { data: {}, settings: {}, procedural: {} }
    });

    useApplicationCapabilitySets.mockReturnValue({
      capabilitySets: {
        data: [{
          id: 'd2e91897-c10d-46f6-92df-dad77c1e8862',
          applicationId: 'app-platform-complete-0.0.5',
          resource: 'Erm Agreements Collection set',
          actions: { view: 'd2e91897-c10d-46f6-92df-dad77c1e8862' },
          capabilities: []
        }]
      },
      setSelectedCapabilitySetsMap: mockSetSelectedCapabilitySetsMap,
      selectedCapabilitySetsMap: {},
      roleCapabilitySetsListIds: [],
      isLoading: false,
      capabilitySetsList: [
        {
          'id': 'd2e91897-c10d-46f6-92df-dad77c1e8862',
          'description': 'Sample: Create foo item',
          'resource': 'Erm Agreements Collection',
          'action': 'create',
          'type': 'data',
          'applicationId': 'app-platform-complete-0.0.5',
          'capabilities': ['5c5198f9-de27-4349-9537-dc0b2b41c8c3']
        }
      ],
      queryKeys: [['app-platform-complete-0.0.5']],
      actionCapabilitySets: { data: {}, settings: {}, procedural: {} }
    });
  });

  it('renders TextField and Button components', async () => {
    const { getByTestId } = renderComponent();

    expect(getByTestId('create-role-form')).toBeInTheDocument();
  });

  it('changes name, description input values', async () => {
    const { getByTestId } = renderComponent();

    const nameInput = getByTestId('rolename-input');
    const descriptionInput = getByTestId('description-input');

    await act(async () => {
      await userEvent.type(nameInput, ' New Role');
      await userEvent.type(descriptionInput, ' changed');
    });

    expect(nameInput).toHaveValue('Admin New Role');
    expect(descriptionInput).toHaveValue('Description changed');
  });

  it('actions on click footer buttons', async () => {
    const { getByTestId, getByRole } = renderComponent();

    const submitButton = getByRole('button', { name: 'stripes-components.saveAndClose' });
    const cancelButton = getByRole('button', { name: 'stripes-authorization-components.crud.cancel' });

    expect(cancelButton).toBeInTheDocument();

    await act(async () => {
      await userEvent.type(getByTestId('rolename-input'), 'New Role');
    });

    expect(submitButton).toBeEnabled();

    await userEvent.click(cancelButton);
    expect(mockRemoveQueries).toHaveBeenCalledTimes(2);
    expect(mockRemoveQueries).toHaveBeenNthCalledWith(1, { 'queryKey': ['core', 'app-platform-complete-0.0.5'] });
    expect(mockRemoveQueries).toHaveBeenNthCalledWith(2, { 'queryKey': ['app-platform-complete-0.0.5'] });
  });

  it('onSubmit invalidates "ui-authorization-roles" query and calls goBack on success', async () => {
    const { getByRole, getByTestId } = renderComponent();
    const submitButton = getByRole('button', { name: 'stripes-components.saveAndClose' });

    await act(async () => {
      await userEvent.type(getByTestId('rolename-input'), 'Change role');

      await userEvent.click(submitButton);
    });
    expect(submitButton).toBeEnabled();
    expect(mockMutateRole).toHaveBeenCalledTimes(1);
  });

  it('should set role name and description when selectedRole is truthy', () => {
    const { getByTestId } = renderComponent();

    const roleNameInput = getByTestId('rolename-input');
    const descriptionInput = getByTestId('description-input');

    expect(roleNameInput.value).toBe('Admin');
    expect(descriptionInput.value).toBe('Description');
    expect(getByTestId('pluggable-select-application')).toBeInTheDocument();
  });

  it('should pass role metadata to useEditRoleMutation', () => {
    const metadata = {
      version: 1,
      createdDate: '2024-01-01',
      createdByUserId: 'user1',
      updatedDate: '2024-01-02',
      updatedByUserId: 'user2',
    };

    useRoleById.mockReturnValue({
      roleDetails: {
        id: '1',
        type: 'REGULAR',
        name: 'Admin',
        description: 'Description',
        metadata,
      },
      isSuccess: true,
    });

    renderComponent();

    expect(useEditRoleMutation).toHaveBeenCalledWith(
      expect.objectContaining({ metadata }),
      expect.any(Object),
      expect.any(Object),
    );
  });

  it('should call capability/sets to local state on initial loading page, i.e. in useEffect', async () => {
    const { getAllByRole } = renderComponent();

    const headerCheckboxes = 4 * 3;
    const capabilitiesCheckboxLength = 2;
    const capabilitySetsCheckboxLength = 1;
    const showHiddenCheckboxLength = 1;

    expect(getAllByRole('checkbox').length).toBe(
      capabilitiesCheckboxLength + capabilitySetsCheckboxLength + headerCheckboxes + showHiddenCheckboxLength
    );
    expect(mockSetSelectedCapabilitiesMap).toHaveBeenCalledTimes(1);
    expect(mockSetSelectedCapabilitiesMap).toHaveBeenCalledWith({ '6e59c367-888a-4561-a3f3-3ca677de437f': true });
    expect(mockSetSelectedCapabilitySetsMap).toHaveBeenCalledTimes(1);
    expect(mockSetSelectedCapabilitySetsMap).toHaveBeenLastCalledWith({});
  });

  it('should call capabilities checkbox handler UNCHECK action on click', async () => {
    useApplicationCapabilities.mockReturnValue({
      capabilities: {
        data: [
          {
            id: '5c5198f9-de27-4349-9537-dc0b2b41c8c3',
            applicationId: 'app-platform-complete-0.0.5',
            resource: 'Data type resource 2',
            'actions': { 'edit': '5c5198f9-de27-4349-9537-dc0b2b41c8c3' }
          }],
        procedural: [],
        settings: []
      },
      roleCapabilitiesListIds: ['5c5198f9-de27-4349-9537-dc0b2b41c8c3'],
      selectedCapabilitiesMap: { '5c5198f9-de27-4349-9537-dc0b2b41c8c3': true },
      setSelectedCapabilitiesMap: mockSetSelectedCapabilitiesMap,
      isLoading: false,
      queryKeys: ['core', 'app-platform-complete-0.0.5'],
      actionCapabilities: {
        data: {},
        settings: {},
        procedural: {},
      }
    });
    const { getAllByRole } = renderComponent();

    await act(async () => {
      // first 4 checkboxes are header checkboxes
      await userEvent.click(getAllByRole('checkbox')[5]);
    });

    expect(mockSetSelectedCapabilitiesMap).toHaveBeenLastCalledWith({ '6e59c367-888a-4561-a3f3-3ca677de437f': true });
  });

  it('should call capabilities checkbox handler CHECK action on click', async () => {
    useApplicationCapabilities.mockReturnValue({
      capabilities: {
        data: [
          {
            id: '5c5198f9-de27-4349-9537-dc0b2b41c8c3',
            applicationId: 'app-platform-complete-0.0.5',
            resource: 'Data type resource 2',
            'actions': { 'edit': '5c5198f9-de27-4349-9537-dc0b2b41c8c3' }
          }],
        procedural: [],
        settings: []
      },
      roleCapabilitiesListIds: [],
      selectedCapabilitiesMap: {},
      setSelectedCapabilitiesMap: mockSetSelectedCapabilitiesMap,
      isLoading: false,
      actionCapabilities: {
        data: {},
        settings: {},
        procedural: {},
      }
    });
    const { getAllByRole } = renderComponent();

    await act(async () => {
      // first 4 checkboxes are header checkboxes
      await userEvent.click(getAllByRole('checkbox')[5]);
    });

    expect(mockSetSelectedCapabilitiesMap).toHaveBeenLastCalledWith({ '6e59c367-888a-4561-a3f3-3ca677de437f': true });
  });

  it('should call capability sets checkbox handler CHECK action on click', async () => {
    const { getAllByRole } = renderComponent();

    await act(async () => {
      // index 0 is the "show hidden" checkbox, followed by 4 header checkboxes
      await userEvent.click(getAllByRole('checkbox')[6]);
    });

    expect(mockSetSelectedCapabilitySetsMap).toHaveBeenCalledTimes(2);
    expect(mockSetSelectedCapabilitySetsMap).toHaveBeenLastCalledWith({ 'd2e91897-c10d-46f6-92df-dad77c1e8862': true });
  });

  it('should call capability sets checkbox handler UNCHECK action on click', async () => {
    useApplicationCapabilitySets.mockReturnValue({
      capabilitySets: {
        data: [{
          id: 'd2e91897-c10d-46f6-92df-dad77c1e8862',
          applicationId: 'app-platform-complete-0.0.5',
          resource: 'Erm Agreements Collection set',
          actions: { view: 'd2e91897-c10d-46f6-92df-dad77c1e8862' },
          capabilities: []
        }]
      },
      setSelectedCapabilitySetsMap: mockSetSelectedCapabilitySetsMap,
      selectedCapabilitySetsMap: { 'd2e91897-c10d-46f6-92df-dad77c1e8862': true },
      roleCapabilitySetsListIds: ['d2e91897-c10d-46f6-92df-dad77c1e8862'],
      isLoading: false,
      capabilitySetsList: [
        {
          'id': 'd2e91897-c10d-46f6-92df-dad77c1e8862',
          'description': 'Sample: Create foo item',
          'resource': 'Erm Agreements Collection',
          'action': 'create',
          'type': 'data',
          'applicationId': 'app-platform-complete-0.0.5',
          'capabilities': []
        }
      ],
      actionCapabilitySets: {
        data: {},
        settings: {},
        procedural: {},
      }
    });
    const { getAllByRole } = renderComponent();

    await act(async () => {
      // index 0 is the "show hidden" checkbox; index 1 is the capability sets header checkbox
      await userEvent.click(getAllByRole('checkbox')[1]);
    });

    expect(mockSetSelectedCapabilitySetsMap).toHaveBeenCalledTimes(2);
  });

  it('should call on submit select application on mocked Pluggable component ', async () => {
    useRoleCapabilities.mockReturnValue({
      initialRoleCapabilitiesSelectedMap: {},
      isSuccess: true
    });
    useRoleCapabilitySets.mockReturnValue({
      initialRoleCapabilitySetsSelectedMap: {},
      isSuccess: true,
      capabilitySetsAppIds: {}
    });

    const { getByTestId } = renderComponent();

    expect(getByTestId('pluggable-submit-button')).toBeInTheDocument();
    await act(async () => {
      await userEvent.click(getByTestId('pluggable-submit-button'));
    });

    expect(mockSetSelectedCapabilitiesMap).toHaveBeenLastCalledWith({});
  });

  describe('Error handling', () => {
    it('should handle role edit error', async () => {
      const error = new Error('edit fail');

      useEditRoleMutation.mockReturnValue({ mutateRole: jest.fn(() => Promise.reject(error)) });

      const { getByTestId, getByRole } = renderComponent();

      await userEvent.type(getByTestId('rolename-input'), 'Update Role');
      await userEvent.click(getByRole('button', { name: 'stripes-components.saveAndClose' }));

      expect(sendCallout).toHaveBeenCalled();
    });
  });

  describe('ECS mode', () => {
    it('should handle trigger role sharing when a shared role is updated', async () => {
      isShared.mockReturnValue(true);

      render(renderWithRouter(<RoleEdit path="/auz/roles/1" />));

      await userEvent.type(screen.getByTestId('rolename-input'), 'Change role');
      await userEvent.click(screen.getByRole('button', { name: 'stripes-components.saveAndClose' }));

      expect(upsertSharedRole).toHaveBeenCalled();
      expect(mockMutateRole).not.toHaveBeenCalled();
    });
  });

  describe('stale-while-revalidate guard', () => {
    it('should NOT initialize selected maps while capabilities are still re-fetching (isFetching: true)', () => {
      // Simulates the re-open-after-save scenario: react-query returns stale cache immediately
      // with isSuccess:true but marks the query as isFetching:true while the fresh request is
      // in-flight. Without the fix the init effect would fire with stale data, causing the
      // newly-saved capability to appear unchecked until a full page reload.
      useRoleCapabilities.mockReturnValue({
        initialRoleCapabilitiesSelectedMap: { 'cap-stale': true },
        isSuccess: true,
        isFetching: true, // background refetch still in progress
        capabilitiesAppIds: { 'app-platform-complete-0.0.5': true },
      });

      renderComponent();

      // isInitialDataReady must be false → init useEffect must not fire
      expect(mockSetSelectedCapabilitiesMap).not.toHaveBeenCalled();
      expect(mockSetSelectedCapabilitySetsMap).not.toHaveBeenCalled();
    });

    it('should NOT initialize selected maps while capability sets are still re-fetching (isFetching: true)', () => {
      useRoleCapabilitySets.mockReturnValue({
        initialRoleCapabilitySetsSelectedMap: { 'set-stale': true },
        capabilitySetsCapabilities: {},
        isSuccess: true,
        isFetching: true, // background refetch still in progress
        capabilitySetsAppIds: { 'app-platform-complete-0.0.5': true },
      });

      renderComponent();

      expect(mockSetSelectedCapabilitiesMap).not.toHaveBeenCalled();
      expect(mockSetSelectedCapabilitySetsMap).not.toHaveBeenCalled();
    });

    it('should initialize selected maps once both hooks finish fetching (isFetching: false)', () => {
      const FRESH_CAP = 'cap-fresh-after-save';

      useRoleCapabilities.mockReturnValue({
        initialRoleCapabilitiesSelectedMap: { [FRESH_CAP]: true },
        isSuccess: true,
        isFetching: false, // refetch complete – fresh data available
        capabilitiesAppIds: { 'app-platform-complete-0.0.5': true },
      });
      useRoleCapabilitySets.mockReturnValue({
        initialRoleCapabilitySetsSelectedMap: {},
        capabilitySetsCapabilities: {},
        isSuccess: true,
        isFetching: false,
        capabilitySetsAppIds: {},
      });

      renderComponent();

      expect(mockSetSelectedCapabilitiesMap).toHaveBeenCalledWith({ [FRESH_CAP]: true });
    });
  });

  it('should call useRoleCapabilities with the expand flag and composed visibility filter currently wired in', () => {
    renderComponent();

    // tenantId is undefined because no tenantId prop is passed in this test
    expect(useRoleCapabilities).toHaveBeenCalledWith(
      expect.anything(),    // roleId
      undefined,            // tenantId
      true,                 // expand flag as currently wired
      {},                   // options
      expect.any(Function), // composed filters
    );
  });

  it('should initialize selectedCapabilitiesMap from initialRoleCapabilitiesSelectedMap, excluding set-inherited capabilities', () => {
    const CAP_DIRECT = '6e59c367-888a-4561-a3f3-3ca677de437f'; // directly assigned to role
    const CAP_FROM_SET = 'cap-inherited-from-set-111';           // only comes from a capability set

    // initialRoleCapabilitiesSelectedMap is derived from capabilities already filtered by the
    // isCapabilityDirect predicate, even though expand=true causes the API to also return
    // set-inherited capabilities.
    useRoleCapabilities.mockReturnValue({
      initialRoleCapabilitiesSelectedMap: { [CAP_DIRECT]: true },
      isSuccess: true,
      capabilitiesAppIds: { 'app-platform-complete-0.0.5': true },
    });

    // The role also has a capability set whose capabilities include CAP_DIRECT and CAP_FROM_SET
    useRoleCapabilitySets.mockReturnValue({
      initialRoleCapabilitySetsSelectedMap: { 'd2e91897-c10d-46f6-92df-dad77c1e8862': true },
      // capabilitySetsCapabilities tracks set-owned caps for inheritedCapabilities, not selectedCapabilitiesMap
      capabilitySetsCapabilities: { [CAP_DIRECT]: true, [CAP_FROM_SET]: true },
      isSuccess: true,
      capabilitySetsAppIds: { 'app-platform-complete-0.0.5': true },
    });

    renderComponent();

    // selectedCapabilitiesMap must only contain caps returned by expand=false (directly assigned)
    expect(mockSetSelectedCapabilitiesMap).toHaveBeenCalledWith({ [CAP_DIRECT]: true });
    // CAP_FROM_SET must NOT be in selectedCapabilitiesMap — it is tracked only in inheritedCapabilities
    expect(mockSetSelectedCapabilitiesMap).not.toHaveBeenCalledWith(
      expect.objectContaining({ [CAP_FROM_SET]: true }),
    );
  });

  it('derives assignedAppIdsMap as the merge of capabilitiesAppIds and capabilitySetsAppIds, and forwards it to the plugin', () => {
    useRoleCapabilities.mockReturnValue({
      initialRoleCapabilitiesSelectedMap: {},
      isSuccess: true,
      capabilitiesAppIds: { 'app-platform-complete-0.0.5': true },
    });
    useRoleCapabilitySets.mockReturnValue({
      initialRoleCapabilitySetsSelectedMap: {},
      capabilitySetsCapabilities: {},
      isSuccess: true,
      capabilitySetsAppIds: { 'app-other-module-1.2.3': true },
    });

    renderComponent();

    expect(screen.getByTestId('pluggable-select-application')).toHaveAttribute(
      'data-assigned-app-ids-map',
      JSON.stringify({ 'app-platform-complete-0.0.5': true, 'app-other-module-1.2.3': true }),
    );
  });

  describe('show hidden capabilities filter', () => {
    const visibleCapability = {
      id: 'cap-visible',
      applicationId: 'app-platform-complete-0.0.5',
      resource: 'Visible Capability',
      actions: { view: 'cap-visible' },
      visible: true,
    };
    const hiddenCapability = {
      id: 'cap-hidden',
      applicationId: 'app-platform-complete-0.0.5',
      resource: 'Hidden Capability',
      actions: { view: 'cap-hidden' },
      visible: false,
    };
    const visibleCapabilitySet = {
      id: 'cap-set-visible',
      applicationId: 'app-platform-complete-0.0.5',
      resource: 'Visible Capability Set',
      action: 'view',
      type: 'data',
      actions: { view: 'cap-set-visible' },
      capabilities: [],
      visible: true,
    };
    const hiddenCapabilitySet = {
      id: 'cap-set-hidden',
      applicationId: 'app-platform-complete-0.0.5',
      resource: 'Hidden Capability Set',
      action: 'view',
      type: 'data',
      actions: { view: 'cap-set-hidden' },
      capabilities: [],
      visible: false,
    };

    beforeEach(() => {
      useApplicationCapabilities.mockImplementation(({ filter }) => ({
        capabilities: {
          data: [visibleCapability, hiddenCapability].filter(filter),
          procedural: [],
          settings: [],
        },
        roleCapabilitiesListIds: [],
        selectedCapabilitiesMap: {},
        setSelectedCapabilitiesMap: mockSetSelectedCapabilitiesMap,
        isLoading: false,
        queryKeys: ['core', []],
        actionCapabilities: { data: {}, settings: {}, procedural: {} },
      }));

      useApplicationCapabilitySets.mockImplementation(({ filter }) => {
        const capabilitySetsList = [visibleCapabilitySet, hiddenCapabilitySet].filter(filter);

        return {
          capabilitySets: { data: capabilitySetsList, procedural: [], settings: [] },
          capabilitySetsList,
          setSelectedCapabilitySetsMap: mockSetSelectedCapabilitySetsMap,
          selectedCapabilitySetsMap: {},
          roleCapabilitySetsListIds: [],
          isLoading: false,
          queryKeys: [[]],
          actionCapabilitySets: { data: {}, settings: {}, procedural: {} },
        };
      });
    });

    it('hides non-visible capabilities and capability sets until "show hidden" is checked', async () => {
      const { getByRole, getByText, queryByText } = renderComponent();

      expect(getByText('Visible Capability')).toBeInTheDocument();
      expect(queryByText('Hidden Capability')).not.toBeInTheDocument();
      expect(getByText('Visible Capability Set')).toBeInTheDocument();
      expect(queryByText('Hidden Capability Set')).not.toBeInTheDocument();

      const showHiddenCheckbox = getByRole('checkbox', {
        name: 'stripes-authorization-components.form.labels.showHidden',
      });

      expect(showHiddenCheckbox).not.toBeChecked();

      await act(async () => {
        await userEvent.click(showHiddenCheckbox);
      });

      expect(showHiddenCheckbox).toBeChecked();
      expect(getByText('Hidden Capability')).toBeInTheDocument();
      expect(getByText('Hidden Capability Set')).toBeInTheDocument();
    });

    it('retains and displays the checked state of capabilities/sets that were hidden when "show hidden" is toggled', async () => {
      // Simulate a role that already has the hidden capability/set checked (e.g. persisted from
      // before, or checked earlier while "show hidden" was on). This checked state is reported by
      // the hooks regardless of the visibility filter passed into them.
      useApplicationCapabilities.mockImplementation(({ filter }) => ({
        capabilities: {
          data: [visibleCapability, hiddenCapability].filter(filter),
          procedural: [],
          settings: [],
        },
        roleCapabilitiesListIds: ['cap-hidden'],
        selectedCapabilitiesMap: { 'cap-hidden': true },
        setSelectedCapabilitiesMap: mockSetSelectedCapabilitiesMap,
        isLoading: false,
        queryKeys: ['core', []],
        actionCapabilities: { data: {}, settings: {}, procedural: {} },
      }));

      useApplicationCapabilitySets.mockImplementation(({ filter }) => {
        const capabilitySetsList = [visibleCapabilitySet, hiddenCapabilitySet].filter(filter);

        return {
          capabilitySets: { data: capabilitySetsList, procedural: [], settings: [] },
          capabilitySetsList,
          setSelectedCapabilitySetsMap: mockSetSelectedCapabilitySetsMap,
          selectedCapabilitySetsMap: { 'cap-set-hidden': true },
          roleCapabilitySetsListIds: ['cap-set-hidden'],
          isLoading: false,
          queryKeys: [[]],
          actionCapabilitySets: { data: {}, settings: {}, procedural: {} },
        };
      });

      const { getByRole, queryByRole } = renderComponent();

      // While hidden, the rows aren't rendered at all, so their checkboxes can't be queried yet.
      expect(queryByRole('checkbox', { name: /Hidden Capability$/ })).not.toBeInTheDocument();
      expect(queryByRole('checkbox', { name: /Hidden Capability Set$/ })).not.toBeInTheDocument();

      const showHiddenCheckbox = getByRole('checkbox', {
        name: 'stripes-authorization-components.form.labels.showHidden',
      });

      await act(async () => {
        await userEvent.click(showHiddenCheckbox);
      });

      // Once revealed, the previously-checked hidden capability/set render as checked, proving
      // their checked state was retained instead of being reset by the visibility filter.
      expect(getByRole('checkbox', { name: /Hidden Capability$/ })).toBeChecked();
      expect(getByRole('checkbox', { name: /Hidden Capability Set$/ })).toBeChecked();

      // The hooks are still invoked with the composed visibility filter, but the 'checked' output
      // they report (selectedCapabilitiesMap/selectedCapabilitySetsMap) is independent of it.
      expect(useApplicationCapabilities).toHaveBeenLastCalledWith(
        expect.objectContaining({ filter: expect.any(Function) }),
      );
      expect(useApplicationCapabilitySets).toHaveBeenLastCalledWith(
        expect.objectContaining({ filter: expect.any(Function) }),
      );
    });
  });

  it('has no a11y violations according to axe', async () => {
    expect.extend(toHaveNoViolations);

    const { container } = renderComponent();
    const results = await axe(container);

    expect(results).toHaveNoViolations();
  });
});
