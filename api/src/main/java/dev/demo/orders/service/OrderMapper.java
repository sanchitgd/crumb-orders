package dev.demo.orders.service;

import java.util.List;

import dev.demo.orders.api.Dtos.OrderDetail;
import dev.demo.orders.api.Dtos.OrderItemView;
import dev.demo.orders.api.Dtos.OrderSummary;
import dev.demo.orders.api.Dtos.ProductView;
import dev.demo.orders.domain.CustomerOrder;
import dev.demo.orders.domain.OrderStatus;
import dev.demo.orders.domain.Product;

final class OrderMapper {

	private OrderMapper() {
	}

	static OrderSummary summary(CustomerOrder o) {
		return new OrderSummary(o.getId(), o.getReference(), o.getCustomerName(), o.getCustomerEmail(),
				o.getStatus(), o.getChannel(), o.getItemCount(), o.getTotal(), o.getCreatedAt());
	}

	static OrderDetail detail(CustomerOrder o) {
		List<OrderItemView> items = o.getItems().stream()
				.map(i -> new OrderItemView(i.getProduct().getId(), i.getProduct().getName(), i.getQuantity(),
						i.getUnitPrice(), i.getLineTotal()))
				.toList();
		List<OrderStatus> next = o.getStatus().next().stream().sorted().toList();
		return new OrderDetail(o.getId(), o.getReference(), o.getCustomerName(), o.getCustomerEmail(), o.getStatus(),
				o.getChannel(), o.getNotes(), items, o.getTotal(), next, o.getCreatedAt(), o.getUpdatedAt());
	}

	static ProductView product(Product p) {
		return new ProductView(p.getId(), p.getName(), p.getCategory(), p.getPrice(), p.isActive());
	}
}
