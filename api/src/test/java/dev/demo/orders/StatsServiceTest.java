package dev.demo.orders;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import dev.demo.orders.api.Dtos.DailyPoint;
import dev.demo.orders.api.Dtos.StatsResponse;
import dev.demo.orders.api.Dtos.StatusCount;
import dev.demo.orders.domain.Channel;
import dev.demo.orders.domain.CustomerOrder;
import dev.demo.orders.domain.OrderStatus;
import dev.demo.orders.domain.Product;
import dev.demo.orders.repo.OrderRepository;
import dev.demo.orders.repo.ProductRepository;
import dev.demo.orders.service.StatsService;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class StatsServiceTest {

	@Autowired
	OrderRepository orders;

	@Autowired
	ProductRepository products;

	private void order(Product p, int qty, String when, OrderStatus status) {
		Instant at = Instant.parse(when);
		CustomerOrder o = new CustomerOrder("Test", "t@example.com", Channel.WEBSITE, null, at);
		o.addItem(p, qty);
		o.moveTo(status, at);
		orders.save(o);
	}

	@Test
	void summarisesTheLastSevenDaysAgainstTheSevenBefore() {
		Product bun = products.save(new Product("Bun", "Pastry", new BigDecimal("5.00")));
		Product pie = products.save(new Product("Pie", "Cakes", new BigDecimal("20.00")));
		order(bun, 2, "2026-03-10T09:00:00Z", OrderStatus.COMPLETED); // today: 10
		order(pie, 1, "2026-03-08T15:00:00Z", OrderStatus.NEW); // 20, still open
		order(pie, 3, "2026-03-09T10:00:00Z", OrderStatus.CANCELLED); // 60, doesn't count
		order(bun, 3, "2026-03-01T10:00:00Z", OrderStatus.COMPLETED); // previous week: 15
		order(bun, 9, "2026-02-01T10:00:00Z", OrderStatus.COMPLETED); // too old for either window

		Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
		StatsResponse s = new StatsService(orders, clock, "UTC").summary(7);

		assertThat(s.revenue()).isEqualByComparingTo("30.00");
		assertThat(s.orders()).isEqualTo(2);
		assertThat(s.averageOrderValue()).isEqualByComparingTo("15.00");
		assertThat(s.revenueChangePct()).isEqualTo(100.0);
		assertThat(s.ordersChangePct()).isEqualTo(100.0);
		assertThat(s.cancelledOrders()).isEqualTo(1);
		assertThat(s.openOrders()).isEqualTo(1);

		assertThat(s.daily()).hasSize(7);
		assertThat(s.daily().getFirst().date()).isEqualTo(LocalDate.parse("2026-03-04"));
		assertThat(s.daily()).filteredOn(d -> d.date().equals(LocalDate.parse("2026-03-10")))
				.extracting(DailyPoint::revenue).singleElement().satisfies(r -> assertThat(r).isEqualByComparingTo("10"));
		assertThat(s.daily()).filteredOn(d -> d.date().equals(LocalDate.parse("2026-03-09")))
				.extracting(DailyPoint::orders).containsExactly(0L);

		assertThat(s.byStatus()).extracting(StatusCount::status).containsExactly(OrderStatus.values());
		assertThat(s.byStatus()).filteredOn(c -> c.status() == OrderStatus.CANCELLED)
				.extracting(StatusCount::count).containsExactly(1L);

		assertThat(s.topProducts()).extracting(t -> t.name()).containsExactly("Pie", "Bun");
		assertThat(s.topProducts().getFirst().revenue()).isEqualByComparingTo("20.00");
	}

	@Test
	void noEarlierSalesMeansNoPercentageChange() {
		Product bun = products.save(new Product("Lonely bun", "Pastry", new BigDecimal("2.00")));
		order(bun, 1, "2026-03-10T09:00:00Z", OrderStatus.COMPLETED);
		Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);

		StatsResponse s = new StatsService(orders, clock, "UTC").summary(7);

		assertThat(s.revenueChangePct()).isNull();
		assertThat(s.ordersChangePct()).isNull();
	}
}
