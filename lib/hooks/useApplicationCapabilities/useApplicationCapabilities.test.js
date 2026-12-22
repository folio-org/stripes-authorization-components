import { renderHook } from '@folio/jest-config-stripes/testing-library/react';
import { waitFor } from '@folio/jest-config-stripes/testing-library/dom';

import { useChunkedApplicationCapabilities } from '../useChunkedApplicationCapabilities';
import { useApplicationCapabilities } from './useApplicationCapabilities';

jest.mock('../useChunkedApplicationCapabilities', () => ({
  useChunkedApplicationCapabilities: jest.fn()
}));

jest.mock('@folio/stripes/core', () => ({
  ...jest.requireActual('@folio/stripes/core'),
  useStripes: jest.fn(() => ({ config: { maxUnpagedResourceCount: 10 },
    discovery: { applications: {
      cap1: {},
      cap12: {}
    } } })),
}));

describe('useApplicationCapabilities', () => {
  afterAll(() => {
    jest.clearAllMocks();
  });
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should test if returning fields and methods are defined', () => {
    useChunkedApplicationCapabilities.mockReset().mockReturnValue({ items: [], isLoading: false, queryKeys: [['key1', 'key2']] });
    const { result } = renderHook(useApplicationCapabilities, { initialProps: {
      checkedAppIdsMap: { cap1: true },
      setInheritedCapabilities: jest.fn()
    } });

    expect(result.current.capabilities).toStrictEqual({ data: [], settings: [], procedural: [] });
    expect(result.current.roleCapabilitiesListIds).toStrictEqual([]);
    expect(result.current.selectedCapabilitiesMap).toStrictEqual({});
    expect(result.current.setSelectedCapabilitiesMap).toBeDefined();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.queryKeys).toStrictEqual([['key1', 'key2']]);
    expect(result.current.actionCapabilities).toStrictEqual({ data:{}, procedural: {}, settings:{} });
  });
  it('should set checkedAppIdsMap and call onSubmitSelectApplications', async () => {
    const items = [
      { id: 1, applicationId: 'cap1', type: 'data', action:'edit', resource: 'r1' },
      { id: 12, applicationId: 'cap12', type: 'data', action: 'create', resource: 'r1' }
    ];
    useChunkedApplicationCapabilities.mockClear().mockReturnValue({ items, isLoading: false });

    const { result } = renderHook(useApplicationCapabilities, { initialProps: {
      checkedAppIdsMap:{ cap1: true },
      setInheritedCapabilities: jest.fn()
    } });

    expect(result.current.capabilities).toStrictEqual({
      data:  [
        {
          actions: {
            edit: 1,
          },
          applicationId: 'cap1',
          id: 1,
          resource: 'r1',
        },
        {
          actions: {
            create: 12,
          },
          applicationId: 'cap12',
          id: 12,
          resource: 'r1',
        },
      ],
      procedural:  [],
      settings:  [],
    });
  });

  it('should set empty capabilities in the case of empty appIds', async () => {
    useChunkedApplicationCapabilities.mockClear().mockReturnValue({ items: [], isLoading: false, queryKeys: [] });
    const { result } = renderHook(useApplicationCapabilities, { initialProps: { checkedAppIdsMap: {}, setInheritedCapabilities: jest.fn() } });

    await waitFor(async () => {
      expect(result.current.capabilities).toStrictEqual({ data: [], settings: [], procedural: [] });
      expect(result.current.selectedCapabilitiesMap).toStrictEqual({});
    });
  });

  it('should remove unchecked capabilities from selectedCapabilitiesMap', async () => {
    useChunkedApplicationCapabilities.mockClear().mockReturnValue({
      items: [
        { id: 1, applicationId: 'app1', type: 'data', action:'edit', resource: 'r1' },
      ],
      isLoading: false
    });

    const { result, rerender } = renderHook(useApplicationCapabilities, { initialProps: {
      checkedAppIdsMap: { app1: true },
      setInheritedCapabilities: jest.fn()
    } });

    await waitFor(() => {
      result.current.setSelectedCapabilitiesMap({ 333: true, 222: true });
    });

    rerender({ checkedAppIdsMap:{ app2: true }, setInheritedCapabilities: jest.fn() });
    expect(result.current.selectedCapabilitiesMap).toEqual({ 222:true, 333: true });

    useChunkedApplicationCapabilities.mockClear().mockReturnValue({
      items: [
        { id: 222, applicationId: 'app1', type: 'data', action:'edit', resource: 'r1' },
      ],
      isLoading: false
    });

    rerender({ checkedAppIdsMap:{ app2:true }, setInheritedCapabilities: jest.fn() });
    expect(result.current.selectedCapabilitiesMap).toEqual({ 222:true });
  });

  it('should apply the provided filter function to the capabilities', () => {
    const items = [
      { id: 1, applicationId: 'cap1', type: 'data', action: 'edit', resource: 'r1' },
      { id: 12, applicationId: 'cap12', type: 'data', action: 'create', resource: 'r1' },
    ];
    useChunkedApplicationCapabilities.mockClear().mockReturnValue({ items, isLoading: false });

    const filter = (capability) => capability.applicationId === 'cap1';

    const { result } = renderHook(useApplicationCapabilities, { initialProps: {
      checkedAppIdsMap: { cap1: true },
      setInheritedCapabilities: jest.fn(),
      filter,
    } });

    expect(result.current.capabilities).toStrictEqual({
      data: [
        {
          actions: {
            edit: 1,
          },
          applicationId: 'cap1',
          id: 1,
          resource: 'r1',
        },
      ],
      procedural: [],
      settings: [],
    });
    expect(result.current.actionCapabilities).toStrictEqual({
      data: { edit: [1] },
      procedural: {},
      settings: {},
    });
  });

  it('should retain checked state and keep selectedCapabilitiesMap unfiltered when the visibility filter is toggled', async () => {
    const items = [
      { id: 'cap-visible', applicationId: 'cap1', type: 'data', action: 'view', resource: 'r1', visible: true },
      { id: 'cap-hidden', applicationId: 'cap1', type: 'data', action: 'view', resource: 'r2', visible: false },
    ];
    useChunkedApplicationCapabilities.mockClear().mockReturnValue({ items, isLoading: false });

    const showOnlyVisible = (capability) => capability.visible;
    const showAll = () => true;

    const { result, rerender } = renderHook(useApplicationCapabilities, { initialProps: {
      checkedAppIdsMap: { cap1: true },
      setInheritedCapabilities: jest.fn(),
      filter: showOnlyVisible,
    } });

    // Only the visible capability is present in the filtered, displayed data.
    expect(result.current.capabilities.data.map(({ id }) => id)).toEqual(['cap-visible']);

    // Simulate the role already having a checked capability that happens to be hidden.
    await waitFor(() => {
      result.current.setSelectedCapabilitiesMap({ 'cap-visible': true, 'cap-hidden': true });
    });

    // Toggle "show hidden" on: the filter changes, revealing the hidden capability...
    rerender({ checkedAppIdsMap: { cap1: true }, setInheritedCapabilities: jest.fn(), filter: showAll });

    expect(result.current.capabilities.data.map(({ id }) => id)).toEqual(['cap-visible', 'cap-hidden']);
    // ...but the checked state was never filtered in the first place, so it is unchanged.
    expect(result.current.selectedCapabilitiesMap).toEqual({ 'cap-visible': true, 'cap-hidden': true });

    // Toggle "show hidden" back off: the displayed list is filtered again...
    rerender({ checkedAppIdsMap: { cap1: true }, setInheritedCapabilities: jest.fn(), filter: showOnlyVisible });

    expect(result.current.capabilities.data.map(({ id }) => id)).toEqual(['cap-visible']);
    // ...but the checked state for the now-hidden capability is still retained.
    expect(result.current.selectedCapabilitiesMap).toEqual({ 'cap-visible': true, 'cap-hidden': true });
  });
});
