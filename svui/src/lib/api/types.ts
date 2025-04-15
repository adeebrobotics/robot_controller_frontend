/**
 * API response interface for standardized responses
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: {
    field: string;
    message: string;
  }[];
}

/**
 * Custom API error class for better error handling
 */
export class ApiError extends Error {
  status: number;
  errors?: { field: string; message: string }[];
  
  constructor(message: string, status: number = 500, errors?: { field: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}
