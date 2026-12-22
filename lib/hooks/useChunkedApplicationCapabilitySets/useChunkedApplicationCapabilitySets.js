import { isEmpty } from 'lodash';

import { useChunkedCQLFetch } from '@folio/stripes/core';

import {
  APPLICATIONS_STEP_SIZE,
  CAPABILITIES_LIMIT,
} from '../../constants';
import { useStableArray } from '../useStableArray';

// When fetching from a potentially large list of applications derived from appIds list
// make sure to chunk the request to avoid hitting limits.

export const useChunkedApplicationCapabilitySets = (appIds, options = {}) => {
  const { tenantId } = options;

  const { items, isLoading, queryKeys = [] } = useChunkedCQLFetch({
    endpoint: 'capability-sets',
    ids: appIds,
    limit: CAPABILITIES_LIMIT,
    idName: 'applicationId',
    queryOptions:{
      enabled: !isEmpty(appIds)
    },
    reduceFunction: data => data.flatMap(d => d.data?.capabilitySets || []),
    STEP_SIZE: APPLICATIONS_STEP_SIZE,
    tenantId,
  });

  // useChunkedCQLFetch builds a new `items` array on every render. Keep the reference stable while the items are
  // unchanged, otherwise everything derived from them (grouping, table rows) is rebuilt on every render.
  const stableItems = useStableArray(items);

  return { items: stableItems, isLoading, queryKeys };
};
