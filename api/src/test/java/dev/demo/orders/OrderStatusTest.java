package dev.demo.orders;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import dev.demo.orders.domain.OrderStatus;

class OrderStatusTest {

	@Test
	void ordersMoveForwardOrGetCancelled() {
		assertThat(OrderStatus.NEW.next()).containsExactlyInAnyOrder(OrderStatus.BAKING, OrderStatus.CANCELLED);
		assertThat(OrderStatus.BAKING.canMoveTo(OrderStatus.READY)).isTrue();
		assertThat(OrderStatus.READY.canMoveTo(OrderStatus.NEW)).isFalse();
		assertThat(OrderStatus.COMPLETED.next()).isEmpty();
		assertThat(OrderStatus.CANCELLED.next()).isEmpty();
		assertThat(OrderStatus.READY.isOpen()).isTrue();
		assertThat(OrderStatus.COMPLETED.isOpen()).isFalse();
	}
}
