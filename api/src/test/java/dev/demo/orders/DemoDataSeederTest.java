package dev.demo.orders;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import dev.demo.orders.api.Dtos.StatsResponse;
import dev.demo.orders.repo.OrderRepository;
import dev.demo.orders.repo.ProductRepository;
import dev.demo.orders.service.StatsService;

@SpringBootTest(properties = "app.seed.enabled=true")
@ActiveProfiles("test")
class DemoDataSeederTest {

	@Autowired
	ProductRepository products;

	@Autowired
	OrderRepository orders;

	@Autowired
	StatsService stats;

	@Test
	void seedsABelievableBakery() {
		assertThat(products.count()).isEqualTo(12);
		assertThat(orders.count()).isBetween(450L, 900L);

		StatsResponse s = stats.summary(14);
		assertThat(s.revenue()).isPositive();
		assertThat(s.daily()).hasSize(14).allSatisfy(d -> assertThat(d.orders()).isPositive());
		assertThat(s.openOrders()).isPositive();
		assertThat(s.topProducts()).hasSize(5);
	}
}
