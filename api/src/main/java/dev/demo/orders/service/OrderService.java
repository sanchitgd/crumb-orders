package dev.demo.orders.service;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.demo.orders.api.ApiExceptions.BadRequestException;
import dev.demo.orders.api.ApiExceptions.ConflictException;
import dev.demo.orders.api.ApiExceptions.NotFoundException;
import dev.demo.orders.api.Dtos.CreateOrderRequest;
import dev.demo.orders.api.Dtos.OrderDetail;
import dev.demo.orders.api.Dtos.OrderItemRequest;
import dev.demo.orders.api.Dtos.OrderSummary;
import dev.demo.orders.api.Dtos.PageResponse;
import dev.demo.orders.domain.CustomerOrder;
import dev.demo.orders.domain.OrderStatus;
import dev.demo.orders.domain.Product;
import dev.demo.orders.repo.OrderRepository;
import dev.demo.orders.repo.ProductRepository;
import jakarta.persistence.criteria.Predicate;

@Service
@Transactional
public class OrderService {

	private static final Pattern REFERENCE = Pattern.compile("^CR-?(\\d+)$", Pattern.CASE_INSENSITIVE);

	private final OrderRepository orders;
	private final ProductRepository products;
	private final Clock clock;

	public OrderService(OrderRepository orders, ProductRepository products, Clock clock) {
		this.orders = orders;
		this.products = products;
		this.clock = clock;
	}

	/** Search by status and free text (customer name, email or an order number like CR-1042). */
	@Transactional(readOnly = true)
	public PageResponse<OrderSummary> search(OrderStatus status, String query, Pageable pageable) {
		String q = query == null ? "" : query.trim();
		Specification<CustomerOrder> spec = (root, cq, cb) -> {
			List<Predicate> where = new ArrayList<>();
			if (status != null) {
				where.add(cb.equal(root.get("status"), status));
			}
			if (!q.isEmpty()) {
				Matcher ref = REFERENCE.matcher(q);
				if (ref.matches()) {
					where.add(cb.equal(root.get("id"), Long.parseLong(ref.group(1)) - CustomerOrder.REFERENCE_OFFSET));
				}
				else {
					String like = "%" + q.toLowerCase(Locale.ROOT) + "%";
					where.add(cb.or(cb.like(cb.lower(root.get("customerName")), like),
							cb.like(cb.lower(root.get("customerEmail")), like)));
				}
			}
			return cb.and(where.toArray(Predicate[]::new));
		};
		Page<CustomerOrder> page = orders.findAll(spec, pageable);
		return new PageResponse<>(page.getContent().stream().map(OrderMapper::summary).toList(), page.getNumber(),
				page.getSize(), page.getTotalElements(), page.getTotalPages());
	}

	@Transactional(readOnly = true)
	public OrderDetail get(long id) {
		return OrderMapper.detail(load(id));
	}

	/** Prices come from the product table, never from the client. */
	public OrderDetail create(CreateOrderRequest request) {
		List<Long> ids = request.items().stream().map(OrderItemRequest::productId).distinct().toList();
		Map<Long, Product> byId = products.findAllById(ids).stream()
				.collect(Collectors.toMap(Product::getId, Function.identity()));

		CustomerOrder order = new CustomerOrder(request.customerName().trim(),
				request.customerEmail().trim().toLowerCase(Locale.ROOT), request.channel(),
				blankToNull(request.notes()), clock.instant());
		for (OrderItemRequest line : request.items()) {
			Product product = byId.get(line.productId());
			if (product == null) {
				throw new BadRequestException("Product " + line.productId() + " doesn't exist.");
			}
			if (!product.isActive()) {
				throw new BadRequestException(product.getName() + " isn't on sale right now.");
			}
			order.addItem(product, line.quantity());
		}
		return OrderMapper.detail(orders.save(order));
	}

	public OrderDetail changeStatus(long id, OrderStatus target) {
		CustomerOrder order = load(id);
		if (!order.getStatus().canMoveTo(target)) {
			throw new ConflictException("Order " + order.getReference() + " is " + order.getStatus()
					+ " and can't move to " + target + ".");
		}
		order.moveTo(target, clock.instant());
		return OrderMapper.detail(order);
	}

	private CustomerOrder load(long id) {
		return orders.findWithItemsById(id)
				.orElseThrow(() -> new NotFoundException("Order " + id + " doesn't exist."));
	}

	private static String blankToNull(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}
}
