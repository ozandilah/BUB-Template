// Centralized error handling.
// All server actions catch AppError and map it to ActionResult.
// API routes use handleApiError() to produce consistent JSON responses.

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
  }

  static notFound(resource = "Data") {
    return new AppError(`${resource} tidak ditemukan`, "NOT_FOUND", 404);
  }

  static unauthorized() {
    return new AppError(
      "Sesi tidak valid, silakan login ulang",
      "UNAUTHORIZED",
      401
    );
  }

  static forbidden(message = "Anda tidak memiliki akses") {
    return new AppError(message, "FORBIDDEN", 403);
  }

  static duplicate(resource = "Data") {
    return new AppError(`${resource} sudah ada`, "DUPLICATE", 409);
  }

  static validation(message = "Data tidak valid", fieldErrors?: Record<string, string[]>) {
    return new AppError(message, "VALIDATION_ERROR", 422, fieldErrors);
  }

  static internal(message = "Terjadi kesalahan internal") {
    return new AppError(message, "INTERNAL_ERROR", 500);
  }
}

interface ApiErrorResponse {
  success: false;
  error: string;
  code: string;
  statusCode: number;
}

export function handleApiError(error: unknown): [ApiErrorResponse, number] {
  if (error instanceof AppError) {
    return [
      { success: false, error: error.message, code: error.code, statusCode: error.statusCode },
      error.statusCode,
    ];
  }

  console.error("[Unhandled API Error]", error);
  return [
    { success: false, error: "Terjadi kesalahan internal", code: "INTERNAL_ERROR", statusCode: 500 },
    500,
  ];
}
