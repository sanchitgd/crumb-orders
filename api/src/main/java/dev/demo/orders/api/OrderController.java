package dev.demo.orders.api;

import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import dev.demo.orders.api.ApiExceptions.BadRequestException;
import dev.demo.orders.api.Dtos.CreateOrderRequest;
import dev.demo.orders.api.Dtos.OrderDetail;
import dev.demo.orders.api.Dtos.OrderSummary;
import dev.demo.orders.api.Dtos.PageResponse;
import dev.demo.orders.api.Dtos.StatusChangeRequest;
import dev.demo.orders.domain.OrderStatus;
import dev.demo.orders.service.OrderService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/orders")
class OrderController {

	private static final Set<String> SORTABLE = Set.of("createdAt", "total", "customerName", "status");

	private final OrderService orders;

	OrderController(OrderService orders) {
		this.orders = orders;
	}

	/** Example: GET /api/orders?status=READY&q=smith&page=0&size=10&sort=total,desc */
	@GetMapping
	PageResponse<OrderSummary> list(@RequestParam(required = false) OrderStatus status,
			@RequestParam(required = false) String q,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(defaultValue = "createdAt,desc") String sort) {
		String[] parts = sort.split(",");
		if (!SORTABLE.contains(parts[0])) {
			throw new BadRequestException("Can't sort by " + parts[0] + ".");
		}
		Sort.Direction direction = parts.length > 1 && parts[1].equalsIgnoreCase("asc") ? Sort.Direction.ASC
				: Sort.Direction.DESC;
		PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100),
				Sort.by(direction, parts[0]).and(Sort.by(Sort.Direction.DESC, "id")));
		return orders.search(status, q, pageable);
	}

	@GetMapping("/{id}")
	OrderDetail get(@PathVariable long id) {
		return orders.get(id);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	OrderDetail create(@Valid @RequestBody CreateOrderRequest request) {
		return orders.create(request);
	}

	@PatchMapping("/{id}/status")
	OrderDetail changeStatus(@PathVariable long id, @Valid @RequestBody StatusChangeRequest request) {
		return orders.changeStatus(id, request.status());
	}
}
