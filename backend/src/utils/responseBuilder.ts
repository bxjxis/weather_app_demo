import { v4 as uuidv4 } from 'uuid';
import { ApiResponse, PaginatedData, PaginationMeta } from '../types/api.types';

export function buildSuccess<T>(data: T, requestId?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    error: null,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: requestId ?? uuidv4(),
    },
  };
}

export function buildError(
  code: string,
  message: string,
  details?: unknown,
  requestId?: string,
): ApiResponse<null> {
  return {
    success: false,
    data: null,
    error: { code, message, details },
    meta: {
      timestamp: new Date().toISOString(),
      requestId: requestId ?? uuidv4(),
    },
  };
}

export function buildPaginated<T>(
  items: T[],
  pagination: PaginationMeta,
  requestId?: string,
): ApiResponse<PaginatedData<T>> {
  return buildSuccess({ items, pagination }, requestId);
}
