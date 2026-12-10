package dev.demo.orders.api;

/** Errors the API turns into clear HTTP responses (see {@link ApiExceptionHandler}). */
public final class ApiExceptions {

	private ApiExceptions() {
	}

	public static class NotFoundException extends RuntimeException {
		public NotFoundException(String message) { super(message); }
	}

	public static class ConflictException extends RuntimeException {
		public ConflictException(String message) { super(message); }
	}

	public static class BadRequestException extends RuntimeException {
		public BadRequestException(String message) { super(message); }
	}
}
