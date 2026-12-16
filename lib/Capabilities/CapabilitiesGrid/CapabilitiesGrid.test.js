import userEvent from '@folio/jest-config-stripes/testing-library/user-event';
import {
  act,
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { CapabilitiesGrid } from './CapabilitiesGrid';

// Every checkbox cell that renders goes through CheckboxWithAsterisk, so this records which cells rendered
// (by their accessible name, which contains the resource).
const mockRenderedLabels = [];

jest.mock('../CheckboxWithAsterisk', () => {
  const actual = jest.requireActual('../CheckboxWithAsterisk');

  return {
    ...actual,
    CheckboxWithAsterisk: (props) => {
      mockRenderedLabels.push(props['aria-label']);

      return actual.CheckboxWithAsterisk(props);
    },
  };
});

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

  describe('pure rows', () => {
    const baseProps = {
      content,
      type: 'data',
      onChangeCapabilityCheckbox: jest.fn(),
      toggleCapabilitiesHeaderCheckbox: jest.fn(),
      isAllActionCapabilitiesSelected: jest.fn(() => false),
    };

    it('updates a row checkbox when its selected state changes', () => {
      const { rerender } = render(
        <CapabilitiesGrid
          {...baseProps}
          isCapabilitySelected={() => false}
          isCapabilityInherited={() => false}
        />
      );

      expect(screen.getAllByRole('checkbox', { name: /Invoices|Payments/ }).filter(cb => cb.checked)).toHaveLength(0);

      rerender(
        <CapabilitiesGrid
          {...baseProps}
          isCapabilitySelected={id => id === 'cap-2-view'}
          isCapabilityInherited={() => false}
        />
      );

      const checked = screen.getAllByRole('checkbox', { name: /Invoices|Payments/ }).filter(cb => cb.checked);

      expect(checked).toHaveLength(1);
      expect(checked[0]).toHaveAccessibleName(/Payments/);
    });

    it('updates a row checkbox when its inherited state changes', () => {
      const { rerender } = render(
        <CapabilitiesGrid
          {...baseProps}
          isCapabilitySelected={() => false}
          isCapabilityInherited={() => false}
        />
      );

      expect(screen.queryAllByText('stripes-components.readonly')).toHaveLength(0);

      rerender(
        <CapabilitiesGrid
          {...baseProps}
          isCapabilitySelected={() => true}
          isCapabilityInherited={id => id === 'cap-1-edit'}
        />
      );

      expect(screen.getAllByText('stripes-components.readonly')).toHaveLength(1);
    });

    it('only re-renders the checkboxes whose state changed', () => {
      const { rerender } = render(
        <CapabilitiesGrid
          {...baseProps}
          isCapabilitySelected={() => false}
          isCapabilityInherited={() => false}
        />
      );

      mockRenderedLabels.length = 0;

      rerender(
        <CapabilitiesGrid
          {...baseProps}
          isCapabilitySelected={id => id === 'cap-2-view'}
          isCapabilityInherited={() => false}
        />
      );

      // Only the Payments checkbox flipped; the Invoices checkboxes must not render again.
      expect(mockRenderedLabels.some(label => label.includes('Payments'))).toBe(true);
      expect(mockRenderedLabels.some(label => label.includes('Invoices'))).toBe(false);
    });
  });

  describe('subscribeToSelection', () => {
    const createSignal = () => {
      const listeners = new Set();

      return {
        subscribe: jest.fn(listener => {
          listeners.add(listener);

          return () => listeners.delete(listener);
        }),
        notify: () => listeners.forEach(listener => listener()),
        listenerCount: () => listeners.size,
      };
    };

    // The selection lives outside of React and the callbacks never change, like in RoleEdit and RoleCreate.
    const setup = () => {
      const selection = {};
      const signal = createSignal();
      const props = {
        content,
        type: 'data',
        isCapabilitySelected: jest.fn(id => !!selection[id]),
        isCapabilityInherited: () => false,
        isAllActionCapabilitiesSelected: jest.fn(action => action === 'view' && !!selection['cap-1-view'] && !!selection['cap-2-view']),
        onChangeCapabilityCheckbox: jest.fn(),
        toggleCapabilitiesHeaderCheckbox: jest.fn(),
        subscribeToSelection: signal.subscribe,
      };

      return { selection, signal, props };
    };

    const rowCheckboxes = () => screen.getAllByRole('checkbox', { name: /Invoices|Payments/ });

    it('updates row checkboxes and header checkboxes when the selection signal fires', () => {
      const { selection, signal, props } = setup();

      render(<CapabilitiesGrid {...props} />);

      expect(rowCheckboxes().filter(cb => cb.checked)).toHaveLength(0);
      expect(getHeaderCheckbox('view')).not.toBeChecked();

      selection['cap-1-view'] = true;
      selection['cap-2-view'] = true;
      act(() => signal.notify());

      expect(rowCheckboxes().filter(cb => cb.checked)).toHaveLength(2);
      expect(getHeaderCheckbox('view')).toBeChecked();

      delete selection['cap-1-view'];
      act(() => signal.notify());

      expect(rowCheckboxes().filter(cb => cb.checked)).toHaveLength(1);
      expect(getHeaderCheckbox('view')).not.toBeChecked();
    });

    it('does not render the grid again when its parent re-renders with the same props', () => {
      const { props } = setup();
      const { rerender } = render(<CapabilitiesGrid {...props} />);

      props.isCapabilitySelected.mockClear();
      props.isAllActionCapabilitiesSelected.mockClear();
      rerender(<CapabilitiesGrid {...props} />);

      expect(props.isCapabilitySelected).not.toHaveBeenCalled();
      expect(props.isAllActionCapabilitiesSelected).not.toHaveBeenCalled();
    });

    it('does not accumulate subscriptions when re-rendered, and unsubscribes when unmounted', () => {
      const { signal, props } = setup();
      const { rerender, unmount } = render(<CapabilitiesGrid {...props} />);
      const subscriptions = signal.listenerCount();

      expect(subscriptions).toBeGreaterThan(0);

      rerender(<CapabilitiesGrid {...props} content={[...content]} />);

      expect(signal.listenerCount()).toBe(subscriptions);

      unmount();

      expect(signal.listenerCount()).toBe(0);
    });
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

    it('follows isAllActionCapabilitiesSelected immediately, with no intermediate state', () => {
      const props = {
        content,
        type: 'data',
        isCapabilitySelected: () => false,
        isCapabilityInherited: () => false,
        onChangeCapabilityCheckbox: jest.fn(),
        toggleCapabilitiesHeaderCheckbox: jest.fn(),
      };
      const { rerender } = render(
        <CapabilitiesGrid {...props} isAllActionCapabilitiesSelected={() => false} />
      );

      expect(getHeaderCheckbox('view')).not.toBeChecked();

      rerender(<CapabilitiesGrid {...props} isAllActionCapabilitiesSelected={action => action === 'view'} />);

      expect(getHeaderCheckbox('view')).toBeChecked();

      rerender(<CapabilitiesGrid {...props} isAllActionCapabilitiesSelected={() => false} />);

      expect(getHeaderCheckbox('view')).not.toBeChecked();
    });

    it('leaves the header unchecked when the toggle does not change the selection', async () => {
      renderComponent({ toggleCapabilitiesHeaderCheckbox: jest.fn() });

      await userEvent.click(getHeaderCheckbox('view'));

      expect(getHeaderCheckbox('view')).not.toBeChecked();
    });
  });
});
