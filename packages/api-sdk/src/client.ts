import type {
  AvailabilityCalendarInput,
  AvailabilityCalendarResponse,
  AvailabilityItemsInput,
  AvailabilityItemsResponse,
  BookingCreateInput,
  BookingCreateResponse,
  BookingDetailResponse,
  BookingListParams,
  BookingListResponse,
  BookingNoteResponse,
  BookingsSummaryParams,
  BookingsSummaryResponse,
  BundleResponse,
  BundlesListParams,
  BundlesListResponse,
  CategoriesListResponse,
  ClientCreateInput,
  ClientCreateResponse,
  ClientLookupInput,
  ClientLookupResponse,
  InventoryListParams,
  InventoryListResponse,
  InventoryStatusParams,
  InventoryStatusResponse,
  ItemGroupParams,
  ItemGroupResponse,
  ItemPerformanceReportParams,
  ItemPerformanceReportResponse,
  ItemGroupUpdateInput,
  ItemGroupUpdateResponse,
  OrgInfoResponse,
  OrgSummaryResponse,
  OutstandingReportParams,
  OutstandingReportResponse,
  OverdueReportParams,
  OverdueReportResponse,
  PipelineReportParams,
  PipelineReportResponse,
  PricingQuoteInput,
  PricingQuoteResponse,
  ProfitReportParams,
  ProfitReportResponse,
  RevenueBreakdownReportParams,
  RevenueBreakdownReportResponse,
  QueryValue,
  RequiplyClientOptions,
  RequiplyErrorReason,
  RequiplyRequestOptions,
  RevenueReportParams,
  RevenueReportResponse,
  SaleCreateInput,
  SaleCreateResponse,
  SaleItemResponse,
  SaleItemsListParams,
  SaleItemsListResponse,
  SaleResponse,
  SalesListParams,
  SalesListResponse,
  ServicesListResponse,
  TopClientsReportParams,
  TopClientsReportResponse,
  TopItemsReportParams,
  TopItemsReportResponse,
  UnitUpdateInput,
  UnitUpdateResponse,
  UtilizationReportParams,
  UtilizationReportResponse,
} from './types.js';

interface RequestConfig {
  method?: 'GET' | 'POST' | 'PATCH';
  query?: object;
  body?: unknown;
  options?: RequiplyRequestOptions;
}

interface ApiErrorBody {
  message?: string;
  statusMessage?: string;
  data?: unknown;
  [key: string]: unknown;
}

export const DEFAULT_REQUIPLY_API_URL = 'https://api.requiply.com';

const PUBLISHABLE_KEY_PREFIX = 'rq_pk_';
const SECRET_KEY_PREFIX = 'rq_sk_';

/**
 * Tells whether a Requiply API key is a secret key (`rq_sk_...`), which must
 * only be used in server code.
 *
 * @param key - The API key as issued.
 * @returns True for a secret key.
 */
export function isSecretKey(key: string): boolean {
  return typeof key === 'string' && key.trim().startsWith(SECRET_KEY_PREFIX);
}

/**
 * Tells whether a Requiply API key is a publishable key (`rq_pk_...`), which is
 * safe to ship in browser code.
 *
 * @param key - The API key as issued.
 * @returns True for a publishable key.
 */
export function isPublishableKey(key: string): boolean {
  return typeof key === 'string' && key.trim().startsWith(PUBLISHABLE_KEY_PREFIX);
}

export class RequiplyError extends Error {
  readonly status: number;
  /**
   * Machine-readable refusal reason from the API, e.g. `out_of_stock`: the error's
   * `data.reason`, else its `data.code` (client, custom field and inventory edit checks).
   */
  readonly reason?: RequiplyErrorReason;
  /** Extra fields the API attached to the error, e.g. `availableQuantity`. */
  readonly data?: Record<string, unknown>;
  /** The raw response body. */
  readonly details?: unknown;
  /** Seconds to wait before retrying, from the `Retry-After` header. */
  readonly retryAfter?: number;

  constructor(message: string, options: {
    status: number;
    reason?: RequiplyErrorReason;
    data?: Record<string, unknown>;
    details?: unknown;
    retryAfter?: number;
  }) {
    super(message);
    this.name = 'RequiplyError';
    this.status = options.status;
    this.reason = options.reason;
    this.data = options.data;
    this.details = options.details;
    this.retryAfter = options.retryAfter;
  }
}

export class RequiplyClient {
  readonly org = {
    info: (options?: RequiplyRequestOptions) =>
      this.request<OrgInfoResponse>('/org/info', { options }),
    /** Organization details with plan and usage stats. Secret keys only. */
    summary: (options?: RequiplyRequestOptions) =>
      this.request<OrgSummaryResponse>('/org/summary', { options }),
  };

  readonly categories = {
    list: (options?: RequiplyRequestOptions) =>
      this.request<CategoriesListResponse>('/categories/list', { options }),
  };

  readonly services = {
    list: (options?: RequiplyRequestOptions) =>
      this.request<ServicesListResponse>('/services/list', { options }),
  };

  readonly inventory = {
    list: (params: InventoryListParams = {}, options?: RequiplyRequestOptions) =>
      this.request<InventoryListResponse>('/inventory/list', {
        query: {
          ...params,
          ids: Array.isArray(params.ids) ? params.ids.join(',') : params.ids,
          slugs: Array.isArray(params.slugs) ? params.slugs.join(',') : params.slugs,
        },
        options,
      }),
    /** One product. Multi-location businesses: pass `params.locationId` to count units at one pickup location. */
    getGroup: (groupId: string, options?: RequiplyRequestOptions, params: ItemGroupParams = {}) =>
      this.request<ItemGroupResponse>(`/inventory/groups/${encodeURIComponent(groupId)}`, { query: params, options }),
    /**
     * Edits a rental product the way the app's product form does (photos aside):
     * name, description, category, prices, deposit, VAT rate, label, client
     * visibility, subrental terms and custom fields. `dryRun: true` returns the
     * changes without saving. Equipment for sale and archived products answer `400`.
     * Secret keys only.
     */
    updateGroup: (groupId: string, input: ItemGroupUpdateInput, options?: RequiplyRequestOptions) =>
      this.request<ItemGroupUpdateResponse>(`/inventory/groups/${encodeURIComponent(groupId)}`, {
        method: 'PATCH',
        body: input,
        options,
      }),
    /**
     * Edits a unit, found by id or unit code: serial number, status (put on
     * maintenance, or return a lost unit to stock) and custom fields. `dryRun: true`
     * returns the changes without saving. Secret keys only.
     */
    updateUnit: (unitIdOrCode: string, input: UnitUpdateInput, options?: RequiplyRequestOptions) =>
      this.request<UnitUpdateResponse>(`/inventory/items/${encodeURIComponent(unitIdOrCode)}`, {
        method: 'PATCH',
        body: input,
        options,
      }),
    /** Units on rent right now and the bookings holding them. Secret keys only. */
    status: (params: InventoryStatusParams = {}, options?: RequiplyRequestOptions) =>
      this.request<InventoryStatusResponse>('/inventory/status', { query: params, options }),
  };

  readonly bundles = {
    /** Bookable bundles; pass `startDate` and `endDate` for the whole sets free in that period. */
    list: (params: BundlesListParams = {}, options?: RequiplyRequestOptions) =>
      this.request<BundlesListResponse>('/bundles/list', { query: params, options }),
    get: (bundleId: string, params: BundlesListParams = {}, options?: RequiplyRequestOptions) =>
      this.request<BundleResponse>(`/bundles/${encodeURIComponent(bundleId)}`, { query: params, options }),
  };

  readonly availability = {
    calendar: (input: AvailabilityCalendarInput, options?: RequiplyRequestOptions) =>
      this.request<AvailabilityCalendarResponse>('/availability/calendar', {
        method: 'POST',
        body: input,
        options,
      }),
    items: (input: AvailabilityItemsInput, options?: RequiplyRequestOptions) =>
      this.request<AvailabilityItemsResponse>('/availability/items', {
        method: 'POST',
        body: input,
        options,
      }),
  };

  readonly pricing = {
    quote: (input: PricingQuoteInput, options?: RequiplyRequestOptions) =>
      this.request<PricingQuoteResponse>('/pricing/quote', {
        method: 'POST',
        body: input,
        options,
      }),
  };

  readonly bookings = {
    create: (input: BookingCreateInput, options?: RequiplyRequestOptions) =>
      this.request<BookingCreateResponse>('/bookings/create', {
        method: 'POST',
        body: input,
        options,
      }),
    /** Secret keys only. */
    list: (params: BookingListParams = {}, options?: RequiplyRequestOptions) =>
      this.request<BookingListResponse>('/bookings/list', { query: params, options }),
    /** Secret keys only. `id` is the internal id, or the booking number shown in the app with `idKind: 'org'`. */
    get: (
      id: number,
      params: { idKind?: 'internal' | 'org' } = {},
      options?: RequiplyRequestOptions,
    ) => this.request<BookingDetailResponse>(`/bookings/${id}`, { query: params, options }),
    /** Adds a staff note (up to 4000 characters) to a booking by its internal id. Secret keys only. */
    addNote: (id: number, content: string, options?: RequiplyRequestOptions) =>
      this.request<BookingNoteResponse>(`/bookings/${id}/notes`, {
        method: 'POST',
        body: { content },
        options,
      }),
  };

  /** Secret keys only. */
  readonly clients = {
    lookup: (input: ClientLookupInput, options?: RequiplyRequestOptions) =>
      this.request<ClientLookupResponse>('/clients/lookup', {
        method: 'POST',
        body: input,
        options,
      }),
    create: (input: ClientCreateInput, options?: RequiplyRequestOptions) =>
      this.request<ClientCreateResponse>('/clients/create', {
        method: 'POST',
        body: input,
        options,
      }),
  };

  readonly saleItems = {
    list: (params: SaleItemsListParams = {}, options?: RequiplyRequestOptions) =>
      this.request<SaleItemsListResponse>('/sale-items/list', { query: params, options }),
    get: (saleItemId: string, options?: RequiplyRequestOptions) =>
      this.request<SaleItemResponse>(`/sale-items/${encodeURIComponent(saleItemId)}`, { options }),
  };

  readonly sales = {
    /** Secret keys only. */
    list: (params: SalesListParams = {}, options?: RequiplyRequestOptions) =>
      this.request<SalesListResponse>('/sales/list', { query: params, options }),
    /** Secret keys only. `id` is the sale UUID, or the sale number shown in the app with `idKind: 'org'`. */
    get: (
      id: string | number,
      params: { idKind?: 'internal' | 'org' } = {},
      options?: RequiplyRequestOptions,
    ) => this.request<SaleResponse>(`/sales/${encodeURIComponent(String(id))}`, { query: params, options }),
    create: (input: SaleCreateInput, options?: RequiplyRequestOptions) =>
      this.request<SaleCreateResponse>('/sales/create', {
        method: 'POST',
        body: input,
        options,
      }),
  };

  /** Secret keys only. */
  readonly reports = {
    revenue: (params: RevenueReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<RevenueReportResponse>('/reports/revenue', { query: params, options }),
    bookingsSummary: (params: BookingsSummaryParams = {}, options?: RequiplyRequestOptions) =>
      this.request<BookingsSummaryResponse>('/reports/bookings-summary', { query: params, options }),
    utilization: (params: UtilizationReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<UtilizationReportResponse>('/reports/utilization', { query: params, options }),
    topItems: (params: TopItemsReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<TopItemsReportResponse>('/reports/top-items', { query: params, options }),
    topClients: (params: TopClientsReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<TopClientsReportResponse>('/reports/top-clients', { query: params, options }),
    outstanding: (params: OutstandingReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<OutstandingReportResponse>('/reports/outstanding', { query: params, options }),
    overdue: (params: OverdueReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<OverdueReportResponse>('/reports/overdue', { query: params, options }),
    pipeline: (params: PipelineReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<PipelineReportResponse>('/reports/pipeline', { query: params, options }),
    /** Revenue, expenses and profit per product, service and subrental, as the Analytics page counts them. */
    profit: (params: ProfitReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<ProfitReportResponse>('/reports/profit', { query: params, options }),
    /**
     * The profit report's revenue split per product, service and subrental, for only the
     * bookings an RQL `where` picks, grouped by one booking key such as `startDate.isWeekend`.
     */
    revenueBreakdown: ({ where, groupBy, ...params }: RevenueBreakdownReportParams = {}, options?: RequiplyRequestOptions) =>
      this.request<RevenueBreakdownReportResponse>('/reports/revenue-breakdown', {
        query: {
          ...params,
          ...(where !== undefined ? { where: JSON.stringify(where) } : {}),
          ...(groupBy !== undefined ? { groupBy: typeof groupBy === 'string' ? groupBy : JSON.stringify(groupBy) } : {}),
        },
        options,
      }),
    /** One product's figures, series, units, clients and bookings, as the Analytics page item view shows them. */
    itemPerformance: (params: ItemPerformanceReportParams, options?: RequiplyRequestOptions) =>
      this.request<ItemPerformanceReportResponse>('/reports/item-performance', { query: params, options }),
  };

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetcher: typeof globalThis.fetch;
  private readonly defaultHeaders: HeadersInit;

  constructor(options: RequiplyClientOptions) {
    if (typeof options?.apiKey !== 'string' || !options.apiKey.trim()) {
      throw new TypeError('Requiply apiKey is required');
    }
    const baseUrl = options.baseUrl?.trim() || DEFAULT_REQUIPLY_API_URL;
    if (
      typeof window !== 'undefined'
      && isSecretKey(options.apiKey)
      && !options.dangerouslyAllowSecretKeyInBrowser
    ) {
      throw new TypeError(
        'Secret Requiply API keys must only be used on the server. Use a publishable key in browser code.',
      );
    }

    this.apiKey = options.apiKey;
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.fetcher = options.fetch ?? globalThis.fetch;
    this.defaultHeaders = options.headers ?? {};

    if (!this.fetcher) {
      throw new TypeError('No fetch implementation is available');
    }
  }

  private async request<T>(path: string, config: RequestConfig = {}): Promise<T> {
    const url = new URL(`${this.baseUrl}/api/public/v1${path}`);
    for (const [key, value] of Object.entries(config.query ?? {}) as Array<[string, QueryValue]>) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }

    const headers = new Headers(this.defaultHeaders);
    for (const [key, value] of new Headers(config.options?.headers)) {
      headers.set(key, value);
    }
    headers.set('Accept', 'application/json');
    headers.set('Authorization', `Bearer ${this.apiKey}`);
    if (config.body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }

    // Called detached, never as `this.fetcher(...)`: browsers reject a `fetch` whose receiver
    // is not the window ("Illegal invocation").
    const fetcher = this.fetcher;
    const response = await fetcher(url, {
      method: config.method ?? 'GET',
      headers,
      body: config.body === undefined ? undefined : JSON.stringify(config.body),
      signal: config.options?.signal,
    });

    const raw = await response.text();
    const data = raw ? parseJson(raw) : undefined;

    if (!response.ok) {
      const error = isObject(data) ? data as ApiErrorBody : undefined;
      const errorData = isObject(error?.data) ? error.data : undefined;
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
      throw new RequiplyError(
        error?.message || error?.statusMessage || `Requiply API request failed with status ${response.status}`,
        {
          status: response.status,
          reason: typeof errorData?.reason === 'string'
            ? errorData.reason
            : typeof errorData?.code === 'string' ? errorData.code : undefined,
          data: errorData,
          details: data,
          retryAfter: retryAfter !== undefined && Number.isFinite(retryAfter) ? retryAfter : undefined,
        },
      );
    }

    return data as T;
  }
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
