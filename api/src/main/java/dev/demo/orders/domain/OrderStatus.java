package dev.demo.orders.domain;

import java.util.EnumSet;
import java.util.Set;

/** The life of a bakery order. Only the moves listed in {@link #next()} are allowed. */
public enum OrderStatus {
	NEW, BAKING, READY, COMPLETED, CANCELLED;

	public Set<OrderStatus> next() {
		return switch (this) {
			case NEW -> EnumSet.of(BAKING, CANCELLED);
			case BAKING -> EnumSet.of(READY, CANCELLED);
			case READY -> EnumSet.of(COMPLETED, CANCELLED);
			case COMPLETED, CANCELLED -> EnumSet.noneOf(OrderStatus.class);
		};
	}

	public boolean canMoveTo(OrderStatus target) {
		return next().contains(target);
	}

	public boolean isOpen() {
		return this == NEW || this == BAKING || this == READY;
	}
}
