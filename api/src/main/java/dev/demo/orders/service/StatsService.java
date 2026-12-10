package dev.demo.orders.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.demo.orders.api.Dtos.DailyPoint;
import dev.demo.orders.api.Dtos.StatsResponse;
import dev.demo.orders.api.Dtos.StatusCount;
import dev.demo.orders.api.Dtos.TopProduct;
import dev.demo.orders.domain.CustomerOrder;
import dev.demo.orders.domain.OrderItem;
import dev.demo.orders.domain.OrderStatus;
import dev.demo.orders.repo.OrderRepository;

/** Dashboard numbers for the last N days, compared with the N days before that. */
@Service
@Transactional(readOnly = true)
public class StatsService {

	private static final Predicate<CustomerOrder> COUNTS = o -> o.getStatus() != OrderStatus.CANCELLED;

	private final OrderRepository orders;
	private final Clock clock;
	private final ZoneId zone;

	public StatsService(OrderRepository orders, Clock clock, @Value("${app.time-zone:UTC}") String zone) {
		this.orders = orders;
		this.clock = clock;
		this.zone = ZoneId.of(zone);
	}

	public StatsResponse summary(int days) {
		LocalDate today = LocalDate.now(clock.withZone(zone));
		LocalDate first = today.minusDays(days - 1L);
		Instant from = first.atStartOfDay(zone).toInstant();
		Instant to = today.plusDays(1).atStartOfDay(zone).toInstant();
		Instant previousFrom = first.minusDays(days).atStartOfDay(zone).toInstant();

		List<CustomerOrder> current = orders.findWithItemsCreatedBetween(from, to);
		List<CustomerOrder> previous = orders.findWithItemsCreatedBetween(previousFrom, from);

		BigDecimal revenue = revenue(current);
		long count = current.stream().filter(COUNTS).count();
		BigDecimal average = count == 0 ? BigDecimal.ZERO
				: revenue.divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP);

		return new StatsResponse(days, revenue, count, average,
				change(revenue, revenue(previous)),
				change(BigDecimal.valueOf(count), BigDecimal.valueOf(previous.stream().filter(COUNTS).count())),
				orders.countByStatusIn(List.of(OrderStatus.NEW, OrderStatus.BAKING, OrderStatus.READY)),
				current.size() - count,
				daily(current, first, today), byStatus(current), topProducts(current));
	}

	private static BigDecimal revenue(List<CustomerOrder> list) {
		return list.stream().filter(COUNTS).map(CustomerOrder::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
	}

	/** Percentage change, or null when there is nothing to compare with. */
	private static Double change(BigDecimal now, BigDecimal before) {
		if (before.signum() == 0) {
			return null;
		}
		return now.subtract(before).multiply(BigDecimal.valueOf(100))
				.divide(before, 1, RoundingMode.HALF_UP).doubleValue();
	}

	private List<DailyPoint> daily(List<CustomerOrder> list, LocalDate first, LocalDate last) {
		Map<LocalDate, BigDecimal> revenue = new LinkedHashMap<>();
		Map<LocalDate, Long> count = new LinkedHashMap<>();
		for (LocalDate d = first; !d.isAfter(last); d = d.plusDays(1)) {
			revenue.put(d, BigDecimal.ZERO);
			count.put(d, 0L);
		}
		list.stream().filter(COUNTS).forEach(o -> {
			LocalDate day = LocalDate.ofInstant(o.getCreatedAt(), zone);
			revenue.merge(day, o.getTotal(), BigDecimal::add);
			count.merge(day, 1L, Long::sum);
		});
		List<DailyPoint> points = new ArrayList<>();
		revenue.forEach((day, amount) -> points.add(new DailyPoint(day, amount, count.get(day))));
		return points;
	}

	private static List<StatusCount> byStatus(List<CustomerOrder> list) {
		Map<OrderStatus, Long> counts = new EnumMap<>(OrderStatus.class);
		for (OrderStatus s : OrderStatus.values()) {
			counts.put(s, 0L);
		}
		list.forEach(o -> counts.merge(o.getStatus(), 1L, Long::sum));
		return counts.entrySet().stream().map(e -> new StatusCount(e.getKey(), e.getValue())).toList();
	}

	private static List<TopProduct> topProducts(List<CustomerOrder> list) {
		record Tally(Long id, String name, long quantity, BigDecimal revenue) {
			Tally add(OrderItem i) {
				return new Tally(id, name, quantity + i.getQuantity(), revenue.add(i.getLineTotal()));
			}
		}
		Map<Long, Tally> tallies = new LinkedHashMap<>();
		list.stream().filter(COUNTS).flatMap(o -> o.getItems().stream()).forEach(i -> tallies.merge(
				i.getProduct().getId(),
				new Tally(i.getProduct().getId(), i.getProduct().getName(), i.getQuantity(), i.getLineTotal()),
				(a, b) -> a.add(i)));
		return tallies.values().stream()
				.sorted(Comparator.comparing(Tally::revenue).reversed().thenComparing(Tally::name))
				.limit(5)
				.map(t -> new TopProduct(t.id(), t.name(), t.quantity(), t.revenue()))
				.toList();
	}
}
