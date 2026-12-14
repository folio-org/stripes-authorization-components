import userEvent from '@folio/jest-config-stripes/testing-library/user-event';
import {
  act,
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { CapabilitiesGrid } from './CapabilitiesGrid';

const content = [
  {
    id: 'cap-1',
    applicationId: 'app-1',
    resource: 'Invoices',
    actions: { view: 'cap-1-view', edit: 'cap-1-edit' },
  },
  {
    id: 'cap-2',
    applicationId: 'app-1',
    resource: 'Payments',
    actions: { view: 'cap-2-view' },
  },
];

const headerLabel = 'stripes-authorization-components.columns.header.checkbox';

const getHeaderCheckbox = (action) => screen.getAllByRole('checkbox')
  .find(checkbox => checkbox.getAttribute('aria-label') === headerLabel
    && checkbox.closest('[data-test-checkbox]')?.parentElement.textContent.includes(`columns.${action}`));

const renderComponent = (props = {}) => render(
  <CapabilitiesGrid
    content={content}
    type="data"
    isCapabilitySelected={jest.fn(() => false)}
    isCapabilityInherited={jest.fn(() => false)}
    onChangeCapabilityCheckbox={jest.fn()}
    toggleCapabilitiesHeaderCheckbox={jest.fn()}
    isAllActionCapabilitiesSelected={jest.fn(() => false)}
    {...props}
  />
);

describe('CapabilitiesGrid', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the grid container for the given type', () => {
    renderComponent();

    expect(screen.getByTestId('capabilities-data-type')).toBeInTheDocument();
  });

  it('renders a checkbox only for actions that exist on each row', () => {
    renderComponent();

    // 3 row checkboxes (cap-1 view/edit, cap-2 view) + header checkboxes
    expect(screen.getAllByRole('checkbox', { name: /Invoices|Payments/ })).toHaveLength(3);
  });

  it('checks row checkboxes using isCapabilitySelected with the capability id', () => {
    const isCapabilitySelected = jest.fn(id => id === 'cap-1-view');

    renderComponent({ isCapabilitySelected });

    expect(isCapabilitySelected).toHaveBeenCalledWith('cap-1-view');
    expect(isCapabilitySelected).toHaveBeenCalledWith('cap-2-view');

    const rowCheckboxes = screen.getAllByRole('checkbox', { name: /Invoices|Payments/ });

    expect(rowCheckboxes.filter(cb => cb.checked)).toHaveLength(1);
  });

  it('marks row checkboxes read-only using isCapabilityInherited', () => {
    renderComponent({ isCapabilityInherited: jest.fn(id => id === 'cap-2-view') });

    // Checkbox flags read-only state with a screen-reader label rather than a `readonly` attribute
    expect(screen.getAllByText('stripes-components.readonly')).toHaveLength(1);
  });

  it('calls onChangeCapabilityCheckbox with the event and capability id when a row is toggled', async () => {
    const onChangeCapabilityCheckbox = jest.fn();

    renderComponent({ onChangeCapabilityCheckbox });

    await userEvent.click(screen.getAllByRole('checkbox', { name: /Payments/ })[0]);

    expect(onChangeCapabilityCheckbox).toHaveBeenCalledWith(expect.anything(), 'cap-2-view');
  });

  it('uses the latest onChangeCapabilityCheckbox after a rerender', async () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = renderComponent({ onChangeCapabilityCheckbox: first });

    rerender(
      <CapabilitiesGrid
        content={content}
        type="data"
        isCapabilitySelected={jest.fn(() => false)}
        isCapabilityInherited={jest.fn(() => false)}
        onChangeCapabilityCheckbox={second}
        toggleCapabilitiesHeaderCheckbox={jest.fn()}
        isAllActionCapabilitiesSelected={jest.fn(() => false)}
      />
    );

    await userEvent.click(screen.getAllByRole('checkbox', { name: /Payments/ })[0]);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(expect.anything(), 'cap-2-view');
  });

  it('does not throw when toggling a row without a change handler', async () => {
    renderComponent({ onChangeCapabilityCheckbox: undefined });

    await userEvent.click(screen.getAllByRole('checkbox', { name: /Payments/ })[0]);

    expect(screen.getByTestId('capabilities-data-type')).toBeInTheDocument();
  });

  describe('header checkboxes', () => {
    it('renders a header checkbox per visible action when editable', () => {
      renderComponent();

      // `execute` is not a visible column for the "data" type
      expect(screen.getAllByRole('checkbox', { name: headerLabel })).toHaveLength(5);
    });

    it('does not render header checkboxes when readOnly', () => {
      renderComponent({ readOnly: true });

      expect(screen.queryAllByRole('checkbox', { name: headerLabel })).toHaveLength(0);
    });

    it('reflects isAllActionCapabilitiesSelected for each action and type', () => {
      const isAllActionCapabilitiesSelected = jest.fn((action) => action === 'view');

      renderComponent({ isAllActionCapabilitiesSelected });

      expect(isAllActionCapabilitiesSelected).toHaveBeenCalledWith('view', 'data');
      expect(isAllActionCapabilitiesSelected).toHaveBeenCalledWith('execute', 'data');
      expect(screen.getAllByRole('checkbox', { name: headerLabel }).filter(cb => cb.checked)).toHaveLength(1);
    });

    it('calls toggleCapabilitiesHeaderCheckbox with checked, type and action', async () => {
      const toggleCapabilitiesHeaderCheckbox = jest.fn();

      renderComponent({ toggleCapabilitiesHeaderCheckbox });

      await userEvent.click(getHeaderCheckbox('view'));

      expect(toggleCapabilitiesHeaderCheckbox).toHaveBeenCalledWith(true, 'data', 'view');
    });

    it('optimistically checks the clicked header before the real state updates', async () => {
      renderComponent();

      const checkbox = getHeaderCheckbox('view');

      await userEvent.click(checkbox);

      expect(getHeaderCheckbox('view')).toBeChecked();
    });

    it('drops the optimistic state once the real state catches up', async () => {
      let allSelected = false;
      const props = {
        isAllActionCapabilitiesSelected: jest.fn((action) => action === 'view' && allSelected),
      };
      const { rerender } = renderComponent(props);

      await userEvent.click(getHeaderCheckbox('view'));
      allSelected = true;

      rerender(
        <CapabilitiesGrid
          content={content}
          type="data"
          isCapabilitySelected={jest.fn(() => false)}
          isCapabilityInherited={jest.fn(() => false)}
          onChangeCapabilityCheckbox={jest.fn()}
          toggleCapabilitiesHeaderCheckbox={jest.fn()}
          {...props}
        />
      );

      expect(getHeaderCheckbox('view')).toBeChecked();
    });

    it('reverts the optimistic state after a timeout when the real state never changes', async () => {
      jest.useFakeTimers();

      try {
        renderComponent();

        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

        await user.click(getHeaderCheckbox('view'));

        expect(getHeaderCheckbox('view')).toBeChecked();

        act(() => {
          jest.advanceTimersByTime(1000);
        });

        expect(getHeaderCheckbox('view')).not.toBeChecked();
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
