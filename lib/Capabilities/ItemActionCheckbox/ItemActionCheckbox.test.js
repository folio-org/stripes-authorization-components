import userEvent from '@folio/jest-config-stripes/testing-library/user-event';
import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { ItemActionCheckbox } from './ItemActionCheckbox';

const item = {
  id: 'cap-1',
  resource: 'Invoices',
  actions: { view: 'cap-1-view' },
};

const renderComponent = (props = {}) => render(
  <ItemActionCheckbox
    item={item}
    action="view"
    checked={false}
    inherited={false}
    onChangeCapabilityCheckbox={jest.fn()}
    {...props}
  />
);

describe('ItemActionCheckbox', () => {
  it('renders an unchecked checkbox', () => {
    renderComponent();

    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('renders a checked checkbox when `checked` is true', () => {
    renderComponent({ checked: true });

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('builds the accessible name from the provided action label and the resource', () => {
    renderComponent({ actionLabel: 'Consult' });

    expect(screen.getByRole('checkbox', { name: 'Consult Invoices' })).toBeInTheDocument();
  });

  it('renders nothing when the item has no capability for the action and is editable', () => {
    const { container } = renderComponent({ action: 'edit' });

    expect(container).toBeEmptyDOMElement();
  });

  it('calls onChangeCapabilityCheckbox with the event and the capability id', async () => {
    const onChangeCapabilityCheckbox = jest.fn();

    renderComponent({ onChangeCapabilityCheckbox });

    await userEvent.click(screen.getByRole('checkbox'));

    expect(onChangeCapabilityCheckbox).toHaveBeenCalledTimes(1);
    expect(onChangeCapabilityCheckbox).toHaveBeenCalledWith(expect.anything(), 'cap-1-view');
  });

  it('does not throw when no change handler is provided', async () => {
    renderComponent({ onChangeCapabilityCheckbox: undefined });

    await userEvent.click(screen.getByRole('checkbox'));

    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('is read-only when `inherited` is true', () => {
    renderComponent({ inherited: true });

    // Checkbox flags read-only state with a screen-reader label rather than a `readonly` attribute
    expect(screen.getByText('stripes-components.readonly')).toBeInTheDocument();
  });

  describe('when readOnly', () => {
    it('renders a read-only checkbox when checked', () => {
      renderComponent({ readOnly: true, checked: true });

      const checkbox = screen.getByRole('checkbox');

      expect(checkbox).toBeChecked();
      expect(screen.getByText('stripes-components.readonly')).toBeInTheDocument();
    });

    it('renders a no-value placeholder when unchecked', () => {
      renderComponent({ readOnly: true, checked: false });

      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });
  });
});
