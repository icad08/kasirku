import type {
  ApiErrorCode,
  ApiErrorResponse,
  CreateProductPayload,
  CreateTransactionPayload,
  Product,
  ReportSummary,
  Transaction,
  UpdateProductPayload,
} from '../types/api';

export class ApiError extends Error {
  status: number;
  code?: ApiErrorCode;
  details?: unknown;

  constructor(message: string, status: number, code?: ApiErrorCode, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      ...options,
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend berjalan.', 0);
  }

  let body: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const errBody = (body ?? {}) as Partial<ApiErrorResponse>;
    throw new ApiError(
      errBody.error || `Terjadi kesalahan (${response.status})`,
      response.status,
      errBody.code,
      errBody.details
    );
  }

  return body as T;
}

export async function getProducts(params?: {
  search?: string;
  category?: string;
}): Promise<Product[]> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) {
    query.set('search', params.search.trim());
  }
  if (params?.category && params.category !== 'Semua') {
    query.set('category', params.category);
  }
  const qs = query.toString();
  const res = await request<{ data: Product[] }>(`/api/products${qs ? `?${qs}` : ''}`);
  return res.data;
}

export async function getProduct(id: number): Promise<Product> {
  const res = await request<{ data: Product }>(`/api/products/${id}`);
  return res.data;
}

export async function createProduct(payload: CreateProductPayload): Promise<Product> {
  const res = await request<{ data: Product }>('/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateProduct(id: number, payload: UpdateProductPayload): Promise<Product> {
  const res = await request<{ data: Product }>(`/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateProductStock(
  id: number,
  payload: { stock: number } | { delta: number }
): Promise<Product> {
  const res = await request<{ data: Product }>(`/api/products/${id}/stock`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteProduct(id: number): Promise<{ message: string; id: number }> {
  return request<{ message: string; id: number }>(`/api/products/${id}`, {
    method: 'DELETE',
  });
}

export async function createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
  const res = await request<{ data: Transaction }>('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function getTransactions(params?: {
  limit?: number;
  offset?: number;
  date?: string;
}): Promise<{ data: Transaction[]; total: number }> {
  const query = new URLSearchParams();
  if (params?.limit !== undefined) query.set('limit', String(params.limit));
  if (params?.offset !== undefined) query.set('offset', String(params.offset));
  if (params?.date) query.set('date', params.date);
  const qs = query.toString();
  return request<{ data: Transaction[]; total: number }>(`/api/transactions${qs ? `?${qs}` : ''}`);
}

export async function getTransaction(id: number): Promise<Transaction> {
  const res = await request<{ data: Transaction }>(`/api/transactions/${id}`);
  return res.data;
}

export async function getReportSummary(date?: string): Promise<ReportSummary> {
  const query = new URLSearchParams();
  if (date) query.set('date', date);
  const qs = query.toString();
  const res = await request<{ data: ReportSummary }>(`/api/reports/summary${qs ? `?${qs}` : ''}`);
  return res.data;
}
