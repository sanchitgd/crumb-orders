package dev.demo.orders.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import dev.demo.orders.domain.Channel;
import dev.demo.orders.domain.OrderStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Request and response shapes for the REST API. */
public final class Dtos {

	private Dtos() {
	}

	// --- auth ---

	public record LoginRequest(
			@NotBlank(message = "Enter your email") @Email(message = "Enter a valid email") String email,
			@NotBlank(message = "Enter your password") String password) {
	}

	public record UserView(String email, String name, List<String> roles) {
	}

	public record LoginResponse(String token, Instant expiresAt, UserView user) {
	}

	// --- products ---

	public record ProductView(Long id, String name, String category, BigDecimal price, boolean active) {
	}

	public record ProductRequest(
			@NotBlank(message = "Enter a name") @Size(max = 80, message = "Keep the name under 80 characters") String name,
			@NotBlank(message = "Enter a category") @Size(max = 40, message = "Keep the category under 40 characters") String category,
			@NotNull(message = "Enter a price") @DecimalMin(value = "0.01", message = "Price must be at least 0.01")
			@Digits(integer = 6, fraction = 2, message = "Use a price like 4.50") BigDecimal price,
			Boolean active) {
	}

	// --- orders ---

	public record OrderItemRequest(
			@NotNull(message = "Pick a product") Long productId,
			@NotNull(message = "Enter a quantity") @Min(value = 1, message = "Quantity must be at least 1")
			@Max(value = 100, message = "Quantity can be at most 100") Integer quantity) {
	}

	public record CreateOrderRequest(
			@NotBlank(message = "Enter the customer's name") @Size(max = 80, message = "Keep the name under 80 characters") String customerName,
			@NotBlank(message = "Enter the customer's email") @Email(message = "Enter a valid email")
			@Size(max = 120, message = "Keep the email under 120 characters") String customerEmail,
			@NotNull(message = "Pick a channel") Channel channel,
			@Size(max = 500, message = "Keep notes under 500 characters") String notes,
			@NotEmpty(message = "Add at least one item") @Size(max = 20, message = "An order can have up to 20 lines")
			List<@Valid OrderItemRequest> items) {
	}

	public record StatusChangeRequest(@NotNull(message = "Pick a status") OrderStatus status) {
	}

	public record OrderSummary(Long id, String reference, String customerName, String customerEmail,
			OrderStatus status, Channel channel, int itemCount, BigDecimal total, Instant createdAt) {
	}

	public record OrderItemView(Long productId, String productName, int quantity, BigDecimal unitPrice,
			BigDecimal lineTotal) {
	}

	public record OrderDetail(Long id, String reference, String customerName, String customerEmail,
			OrderStatus status, Channel channel, String notes, List<OrderItemView> items, BigDecimal total,
			List<OrderStatus> nextStatuses, Instant createdAt, Instant updatedAt) {
	}

	public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
	}

	// --- dashboard ---

	public record DailyPoint(LocalDate date, BigDecimal revenue, long orders) {
	}

	public record StatusCount(OrderStatus status, long count) {
	}

	public record TopProduct(Long productId, String name, long quantity, BigDecimal revenue) {
	}

	public record StatsResponse(int days, BigDecimal revenue, long orders, BigDecimal averageOrderValue,
			Double revenueChangePct, Double ordersChangePct, long openOrders, long cancelledOrders,
			List<DailyPoint> daily, List<StatusCount> byStatus, List<TopProduct> topProducts) {
	}
}
