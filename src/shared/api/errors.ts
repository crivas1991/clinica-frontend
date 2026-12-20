/** Error returned by the clinic API, with the HTTP status and Laravel's validation errors. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: Record<string, string[]> = {},
    public readonly code?: string,
    /** Full JSON body of the error (e.g. the existing record of a 409). */
    public readonly payload?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isValidation() {
    return this.status === 422;
  }

  get isTooManyRequests() {
    return this.status === 429;
  }

  get isPasswordChangeRequired() {
    return this.status === 403 && this.code === "password_change_required";
  }
}
