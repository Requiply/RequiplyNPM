import { describe, expect, it, vi } from 'vitest';
import { RequiplyClient, RequiplyError, isPublishableKey, isSecretKey } from '../src/index';

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

describe('RequiplyClient', () => {
  it('uses the hosted Requiply API by default', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({ items: [], nextCursor: null }));
    const client = new RequiplyClient({ apiKey: 'rq_pk_live_test', fetch: fetcher });

    await client.inventory.list();

    expect(String(fetcher.mock.calls[0]![0])).toBe('https://api.requiply.com/api/public/v1/inventory/list');
  });

  it('calls the global fetch the way browsers require, not as a method of the client', async () => {
    // A browser's fetch throws "Illegal invocation" unless called on the window or detached.
    const browserFetch = vi.fn(function (this: unknown) {
      if (this !== undefined && this !== globalThis) throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
      return Promise.resolve(jsonResponse({ items: [], nextCursor: null }));
    });
    vi.stubGlobal('fetch', browserFetch);
    try {
      await new RequiplyClient({ apiKey: 'rq_pk_live_test' }).inventory.list();
      expect(browserFetch).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('sends auth and serializes query parameters', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({ items: [], nextCursor: null }));
    const client = new RequiplyClient({
      apiKey: 'rq_pk_live_test',
      baseUrl: 'https://example.com/',
      fetch: fetcher,
    });

    await client.inventory.list({ search: 'camera', limit: 25, cursor: undefined });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(String(url)).toBe('https://example.com/api/public/v1/inventory/list?search=camera&limit=25');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer rq_pk_live_test');
  });

  it('serializes POST bodies', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({ currency: 'USD', total: 100 }));
    const client = new RequiplyClient({
      apiKey: 'rq_pk_live_test',
      baseUrl: 'https://example.com',
      fetch: fetcher,
    });

    await client.pricing.quote(
      {
        startDate: '2026-07-01',
        endDate: '2026-07-02',
        items: [{ groupId: 'camera', quantity: 2 }],
        saleLines: [{ saleItemId: 'gloves', quantity: 1 }],
      },
    );

    const [, init] = fetcher.mock.calls[0]!;
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      startDate: '2026-07-01',
      items: [{ groupId: 'camera', quantity: 2 }],
      saleLines: [{ saleItemId: 'gloves', quantity: 1 }],
    });
  });

  it('rejects a missing api key with a clear message', () => {
    expect(() => new RequiplyClient({ apiKey: undefined as unknown as string })).toThrow('Requiply apiKey is required');
    expect(() => new RequiplyClient({ apiKey: '  ' })).toThrow('Requiply apiKey is required');
  });

  it('calls the sales endpoints', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({}));
    const client = new RequiplyClient({
      apiKey: 'rq_sk_live_test',
      baseUrl: 'https://example.com',
      fetch: fetcher,
    });

    await client.saleItems.list({ search: 'gloves', filter: 'all' });
    await client.saleItems.get('item 1');
    await client.sales.list({ kind: 'standalone', unpaid: true });
    await client.sales.get(12, { idKind: 'org' });
    await client.sales.create({ lines: [{ saleItemId: 'gloves', quantity: 2 }], paymentMethod: 'monobank' });

    const calls = fetcher.mock.calls.map(([url, init]) => `${init?.method} ${String(url)}`);
    expect(calls).toEqual([
      'GET https://example.com/api/public/v1/sale-items/list?search=gloves&filter=all',
      'GET https://example.com/api/public/v1/sale-items/item%201',
      'GET https://example.com/api/public/v1/sales/list?kind=standalone&unpaid=true',
      'GET https://example.com/api/public/v1/sales/12?idKind=org',
      'POST https://example.com/api/public/v1/sales/create',
    ]);
  });

  it('changes whether a rental product is visible to clients', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({
      itemGroup: { id: 'tent 1', sku: 'TENT', name: 'Tent', visibleToClients: false },
      changes: [{ field: 'visibleToClients', before: true, after: false }],
      warnings: [],
      applied: true,
    }));
    const client = new RequiplyClient({
      apiKey: 'rq_sk_live_test',
      baseUrl: 'https://example.com',
      fetch: fetcher,
    });

    const { itemGroup } = await client.inventory.updateGroup('tent 1', { visibleToClients: false });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(`${init?.method} ${String(url)}`).toBe('PATCH https://example.com/api/public/v1/inventory/groups/tent%201');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual({ visibleToClients: false });
    expect(itemGroup.visibleToClients).toBe(false);
  });

  it('edits a rental product with custom fields as a dry run', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({
      itemGroup: { id: 'tent', sku: 'TENT', name: 'Tent', basePrice: 120 },
      changes: [{ field: 'basePrice', before: 100, after: 120 }],
      warnings: ['The totals of bookings already made do not change.'],
      applied: false,
    }));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    const result = await client.inventory.updateGroup('tent', {
      basePrice: 120,
      labelId: null,
      customFields: { color: 'green' },
      dryRun: true,
    });

    const [, init] = fetcher.mock.calls[0]!;
    expect(JSON.parse(String(init?.body))).toEqual({
      basePrice: 120,
      labelId: null,
      customFields: { color: 'green' },
      dryRun: true,
    });
    expect(result.applied).toBe(false);
    expect(result.changes[0]).toEqual({ field: 'basePrice', before: 100, after: 120 });
  });

  it('edits a unit by its code', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({
      unit: { id: 'u1', sku: 'TENT-001', serialNumber: 'SN 1', status: 'onMaintenance', groupId: 'tent', groupName: 'Tent' },
      changes: [{ field: 'status', before: 'available', after: 'onMaintenance' }],
      warnings: [],
      applied: true,
    }));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    const { unit } = await client.inventory.updateUnit('TENT/001', { status: 'onMaintenance', serialNumber: 'SN 1' });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(`${init?.method} ${String(url)}`).toBe('PATCH https://example.com/api/public/v1/inventory/items/TENT%2F001');
    expect(JSON.parse(String(init?.body))).toEqual({ status: 'onMaintenance', serialNumber: 'SN 1' });
    expect(unit.status).toBe('onMaintenance');
  });

  it('joins inventory ids into one query value', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({ items: [], nextCursor: null }));
    const client = new RequiplyClient({ apiKey: 'rq_pk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    await client.inventory.list({ ids: ['a', 'b'] });
    await client.inventory.list({ ids: 'c' });

    expect(String(fetcher.mock.calls[0]![0])).toBe('https://example.com/api/public/v1/inventory/list?ids=a%2Cb');
    expect(String(fetcher.mock.calls[1]![0])).toBe('https://example.com/api/public/v1/inventory/list?ids=c');
  });

  it('joins inventory slugs into one query value', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({ items: [], nextCursor: null }));
    const client = new RequiplyClient({ apiKey: 'rq_pk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    await client.inventory.list({ slugs: ['red-tent', 'dance-floor'] });

    expect(String(fetcher.mock.calls[0]![0])).toBe('https://example.com/api/public/v1/inventory/list?slugs=red-tent%2Cdance-floor');
  });

  it('calls the profit and item performance reports', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({}));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    await client.reports.profit({ rankBy: 'profit', limit: 5, itemGroupId: 'tent' });
    await client.reports.itemPerformance({ itemGroupId: 'tent', dateFrom: '2026-11-01', dateTo: '2026-11-28' });

    const calls = fetcher.mock.calls.map(([url, init]) => `${init?.method} ${String(url)}`);
    expect(calls).toEqual([
      'GET https://example.com/api/public/v1/reports/profit?rankBy=profit&limit=5&itemGroupId=tent',
      'GET https://example.com/api/public/v1/reports/item-performance?itemGroupId=tent&dateFrom=2026-11-01&dateTo=2026-11-28',
    ]);
  });

  it('sends the revenue breakdown filter and key as JSON', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({}));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    await client.reports.revenueBreakdown({ type: 'service', groupBy: 'startDate.isWeekend', where: { field: 'services.name', op: 'contains', value: 'taxi' } });
    await client.reports.revenueBreakdown({ groupBy: { field: 'endDate', bucket: 'month' } });

    const urls = fetcher.mock.calls.map(([url]) => new URL(String(url)));
    expect(urls[0]!.pathname).toBe('/api/public/v1/reports/revenue-breakdown');
    expect(Object.fromEntries(urls[0]!.searchParams)).toEqual({
      type: 'service',
      groupBy: 'startDate.isWeekend',
      where: '{"field":"services.name","op":"contains","value":"taxi"}',
    });
    expect(urls[1]!.searchParams.get('groupBy')).toBe('{"field":"endDate","bucket":"month"}');
  });

  it('sends bundle choices and booking custom fields', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({ success: true, reservationId: 1, reservationOrgId: 1, totalCost: 10, currency: 'UAH', isRequest: true }));
    const client = new RequiplyClient({ apiKey: 'rq_pk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    await client.bookings.create({
      startDate: '2026-07-01T09:00',
      endDate: '2026-07-02T09:00',
      items: [],
      bundles: [{ bundleId: 'kit', quantity: 1, choices: ['helmet-m'] }],
      deliveryType: 'pickup',
      asRequest: true,
      customFields: { event_name: 'Wedding' },
    });

    const [, init] = fetcher.mock.calls[0]!;
    expect(JSON.parse(String(init?.body))).toMatchObject({
      bundles: [{ bundleId: 'kit', quantity: 1, choices: ['helmet-m'] }],
      customFields: { event_name: 'Wedding' },
    });
  });

  it('tells secret and publishable keys apart', () => {
    expect(isSecretKey('rq_sk_live_abc')).toBe(true);
    expect(isSecretKey('rq_pk_live_abc')).toBe(false);
    expect(isPublishableKey('rq_pk_live_abc')).toBe(true);
    expect(isPublishableKey('rq_sk_live_abc')).toBe(false);
    expect(isPublishableKey('rq_widget_abc')).toBe(false);
    expect(isSecretKey(undefined as unknown as string)).toBe(false);
  });

  it('refuses a secret key in the browser unless allowed', () => {
    vi.stubGlobal('window', {});
    try {
      expect(() => new RequiplyClient({ apiKey: 'rq_sk_live_test', fetch: vi.fn() })).toThrow('Secret Requiply API keys');
      expect(() => new RequiplyClient({ apiKey: 'rq_pk_live_test', fetch: vi.fn() })).not.toThrow();
      expect(() => new RequiplyClient({
        apiKey: 'rq_sk_live_test',
        fetch: vi.fn(),
        dangerouslyAllowSecretKeyInBrowser: true,
      })).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('resolves an unavailable booking with the short products', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({
      success: false,
      message: 'Not enough units',
      totalCost: 0,
      currency: 'UAH',
      reason: 'unavailable',
      unavailableGroups: [{ groupId: 'camera', name: 'Camera', requested: 3, available: 1 }],
    }));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', fetch: fetcher });

    const result = await client.bookings.create({
      startDate: '2026-07-01T09:00',
      endDate: '2026-07-02T09:00',
      items: [{ groupId: 'camera', quantity: 3 }],
      deliveryType: 'pickup',
      paymentType: 'payOnPickup',
    });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.unavailableGroups?.[0]?.available).toBe(1);
  });

  it('reads the reason from data.code when the API sends a code', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse(
      { statusCode: 400, statusMessage: 'email or phone is required', data: { code: 'client_contact_required' } },
      { status: 400 },
    ));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', fetch: fetcher });

    await expect(client.clients.create({ name: 'Olena' })).rejects.toMatchObject({
      status: 400,
      message: 'email or phone is required',
      reason: 'client_contact_required',
    });
  });

  it('sends a pickup location and reads why no location can supply a booking', async () => {
    const locations = [{ locationId: 'kyiv', name: 'Kyiv', supplies: false, shortages: [{ groupId: 'tent', name: 'Tent', requested: 2, available: 1 }] }];
    const fetcher = vi.fn<typeof fetch>(async (input) => (String(input).includes('/inventory/groups/')
      ? jsonResponse({ itemGroup: { id: 'tent', totalQuantity: 1, availableByLocation: { kyiv: 1 } } })
      : jsonResponse(
        { statusCode: 409, message: 'No single pickup location can supply the whole booking', data: { code: 'no_location_supplies', locationId: null, locations } },
        { status: 409 },
      )));
    const client = new RequiplyClient({ apiKey: 'rq_sk_live_test', baseUrl: 'https://example.com', fetch: fetcher });

    const { itemGroup } = await client.inventory.getGroup('tent', undefined, { locationId: 'kyiv' });
    expect(String(fetcher.mock.calls[0]![0])).toBe('https://example.com/api/public/v1/inventory/groups/tent?locationId=kyiv');
    expect(itemGroup.availableByLocation).toEqual({ kyiv: 1 });

    await expect(client.bookings.create({
      startDate: '2027-02-02T10:00:00',
      endDate: '2027-02-03T18:00:00',
      items: [{ groupId: 'tent', quantity: 2 }],
      deliveryType: 'pickup',
      asRequest: true,
      locationId: 'any',
    })).rejects.toMatchObject({ status: 409, reason: 'no_location_supplies', data: { locations } });
    expect(JSON.parse(String(fetcher.mock.calls[1]![1]?.body))).toMatchObject({ locationId: 'any' });
  });

  it('resolves a refused booking without throwing', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse({
      success: false,
      message: 'Outside working hours',
      totalCost: 0,
      currency: 'UAH',
      reason: 'working_hours',
    }));
    const client = new RequiplyClient({ apiKey: 'rq_pk_live_test', fetch: fetcher });

    const result = await client.bookings.create({
      startDate: '2026-07-01T07:00',
      endDate: '2026-07-02T07:00',
      items: [{ groupId: 'camera', quantity: 1 }],
      deliveryType: 'pickup',
      asRequest: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.reason).toBe('working_hours');
  });

  it('exposes the refusal reason and data of an API error', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse(
      {
        error: true,
        statusCode: 409,
        statusMessage: 'Server Error',
        message: 'Only 2 × Gloves left',
        data: { reason: 'out_of_stock', saleItemId: 'gloves', availableQuantity: 2 },
      },
      { status: 409 },
    ));
    const client = new RequiplyClient({ apiKey: 'rq_pk_live_test', fetch: fetcher });

    const request = client.pricing.quote({
      startDate: '2026-07-01',
      endDate: '2026-07-02',
      items: [],
      saleLines: [{ saleItemId: 'gloves', quantity: 3 }],
    });
    await expect(request).rejects.toMatchObject({
      status: 409,
      message: 'Only 2 × Gloves left',
      reason: 'out_of_stock',
      data: { availableQuantity: 2 },
    });
  });

  it('throws a typed error with retry information', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => jsonResponse(
      { message: 'Rate limit exceeded' },
      { status: 429, headers: { 'retry-after': '15' } },
    ));
    const client = new RequiplyClient({
      apiKey: 'rq_sk_live_test',
      baseUrl: 'https://example.com',
      fetch: fetcher,
    });

    const request = client.reports.pipeline();
    await expect(request).rejects.toBeInstanceOf(RequiplyError);
    await expect(request).rejects.toMatchObject({
      status: 429,
      message: 'Rate limit exceeded',
      retryAfter: 15,
    });
  });
});
