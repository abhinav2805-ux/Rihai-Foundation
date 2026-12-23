export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (code: string, message: string) => new AppError(400, code, message);
export const unauthorized = (message = "Please log in again") => new AppError(401, "auth", message);
export const forbidden = (message = "You do not have access to this") => new AppError(403, "forbidden", message);
export const notFoundError = (message = "Not found") => new AppError(404, "not_found", message);
export const conflict = (code: string, message: string) => new AppError(409, code, message);
export const invalid = (message: string, code = "req") => new AppError(422, code, message);
export const unavailable = (code: string, message: string) => new AppError(503, code, message);
