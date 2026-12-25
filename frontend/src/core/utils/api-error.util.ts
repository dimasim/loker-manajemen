import axios from 'axios';

export interface FieldValidationIssue {
  field: string;
  message: string;
}

export class ApiClientError extends Error {
  public readonly statusCode?: number;
  public readonly fieldErrors: Record<string, string>;
  public readonly rawErrors: FieldValidationIssue[];

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      rawErrors?: FieldValidationIssue[];
    }
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = options?.statusCode;
    this.rawErrors = options?.rawErrors ?? [];

    const mapped: Record<string, string> = {};
    for (const issue of this.rawErrors) {
      if (issue.field && !mapped[issue.field]) {
        mapped[issue.field] = issue.message;
      }
    }
    this.fieldErrors = mapped;
  }
}

/**
 * Mengubah error dari Axios atau exception lain menjadi ApiClientError
 * yang tetap menyimpan daftar error validasi per kolom dari backend.
 */
export function toApiClientError(err: unknown, fallbackMessage: string): ApiClientError {
  if (err instanceof ApiClientError) {
    return err;
  }

  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | {
          message?: string;
          errors?: Array<{ field?: string; message?: string }>;
        }
      | undefined;

    const rawErrors: FieldValidationIssue[] = Array.isArray(data?.errors)
      ? data!.errors
          .filter((item): item is { field: string; message: string } =>
            typeof item?.field === 'string' && typeof item?.message === 'string'
          )
          .map((item) => ({ field: item.field, message: item.message }))
      : [];

    const message =
      data?.message ||
      (rawErrors.length > 0 ? rawErrors[0].message : undefined) ||
      err.message ||
      fallbackMessage;

    return new ApiClientError(message, {
      statusCode: err.response?.status,
      rawErrors,
    });
  }

  if (err instanceof Error) {
    return new ApiClientError(err.message || fallbackMessage);
  }

  return new ApiClientError(fallbackMessage);
}

/**
 * Mengekstrak peta error validasi per field `{ [field]: message }` dari exception.
 */
export function extractFieldErrors(err: unknown): Record<string, string> {
  if (err instanceof ApiClientError) {
    return { ...err.fieldErrors };
  }
  return toApiClientError(err, '').fieldErrors;
}
