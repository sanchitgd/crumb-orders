package dev.demo.orders.seed;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import dev.demo.orders.domain.Channel;
import dev.demo.orders.domain.CustomerOrder;
import dev.demo.orders.domain.OrderStatus;
import dev.demo.orders.domain.Product;
import dev.demo.orders.repo.OrderRepository;
import dev.demo.orders.repo.ProductRepository;

/**
 * Fills an empty database with a made-up bakery: 12 products and about 60 days of orders.
 * Uses a fixed random seed, so every run looks the same apart from the dates.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
class DemoDataSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

	private static final String[] FIRST = { "Ava", "Ben", "Chloe", "Daniel", "Ella", "Felix", "Grace", "Harper",
			"Isaac", "Jade", "Leo", "Mia", "Noah", "Olivia", "Priya", "Ravi", "Sofia", "Theo", "Zara", "Omar" };
	private static final String[] LAST = { "Adams", "Brooks", "Carter", "Diaz", "Evans", "Fischer", "Green",
			"Hughes", "Iyer", "Jones", "Khan", "Lopez", "Mehta", "Novak", "Okafor", "Patel", "Reed", "Silva",
			"Turner", "Walsh" };
	private static final String[] NOTES = { "Please slice the loaf", "Birthday message: Happy 30th Sam!",
			"Pick up after 4pm", "No nuts please", "Gift box if possible" };

	private final ProductRepository products;
	private final OrderRepository orders;
	private final Clock clock;
	private final ZoneId zone;

	DemoDataSeeder(ProductRepository products, OrderRepository orders, Clock clock,
			@Value("${app.time-zone:UTC}") String zone) {
		this.products = products;
		this.orders = orders;
		this.clock = clock;
		this.zone = ZoneId.of(zone);
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (products.count() > 0) {
			return;
		}
		List<Product> menu = products.saveAll(List.of(
				product("Sourdough loaf", "Bread", "6.50"), product("Seeded rye", "Bread", "5.80"),
				product("Baguette", "Bread", "3.00"), product("Focaccia", "Bread", "5.40"),
				product("Butter croissant", "Pastry", "3.20"), product("Pain au chocolat", "Pastry", "3.60"),
				product("Cinnamon roll", "Pastry", "3.90"), product("Blueberry muffin", "Pastry", "3.10"),
				product("Lemon tart", "Cakes", "4.50"), product("Carrot cake slice", "Cakes", "4.20"),
				product("Celebration cake (8 inch)", "Cakes", "38.00"), product("Cookie box (12)", "Gifts", "14.00")));

		Random random = new Random(42);
		LocalDate today = LocalDate.now(clock.withZone(zone));
		LocalTime nowTime = LocalTime.now(clock.withZone(zone));
		List<CustomerOrder> created = new ArrayList<>();

		for (int daysAgo = 59; daysAgo >= 0; daysAgo--) {
			LocalDate day = today.minusDays(daysAgo);
			boolean weekend = day.getDayOfWeek() == DayOfWeek.SATURDAY || day.getDayOfWeek() == DayOfWeek.SUNDAY;
			int count = (weekend ? 11 : 6) + random.nextInt(6) + (59 - daysAgo) / 15; // slow, steady growth
			for (int n = 0; n < count; n++) {
				LocalTime time = LocalTime.of(7, 0).plusMinutes(random.nextInt(11 * 60));
				if (daysAgo == 0 && time.isAfter(nowTime)) {
					time = nowTime.minusMinutes(1 + random.nextInt(90));
					if (time.isAfter(nowTime)) {
						time = LocalTime.MIDNIGHT; // just after midnight: keep it today, not in the future
					}
				}
				Instant at = day.atTime(time).atZone(zone).toInstant();
				created.add(order(random, menu, at, daysAgo));
			}
		}
		orders.saveAll(created);
		log.info("Seeded {} products and {} demo orders", menu.size(), created.size());
	}

	private CustomerOrder order(Random random, List<Product> menu, Instant at, int daysAgo) {
		String first = FIRST[random.nextInt(FIRST.length)];
		String last = LAST[random.nextInt(LAST.length)];
		int c = random.nextInt(10);
		Channel channel = c < 5 ? Channel.WEBSITE : c < 8 ? Channel.IN_STORE : Channel.PHONE;
		String note = random.nextInt(8) == 0 ? NOTES[random.nextInt(NOTES.length)] : null;
		CustomerOrder order = new CustomerOrder(first + " " + last,
				(first + "." + last + "@example.com").toLowerCase(), channel, note, at);

		int lines = 1 + random.nextInt(3);
		List<Product> picked = new ArrayList<>(menu);
		for (int i = 0; i < lines; i++) {
			Product p = picked.remove(weightedIndex(random, picked));
			int qty = p.getPrice().compareTo(new BigDecimal("20")) > 0 ? 1 : 1 + random.nextInt(4);
			order.addItem(p, qty);
		}
		order.moveTo(status(random, daysAgo), at.plusSeconds(1800 + random.nextInt(7200)));
		return order;
	}

	/** Bread and pastries sell more often than whole cakes. */
	private static int weightedIndex(Random random, List<Product> options) {
		int total = 0;
		int[] weights = new int[options.size()];
		for (int i = 0; i < options.size(); i++) {
			weights[i] = options.get(i).getPrice().compareTo(new BigDecimal("10")) > 0 ? 1 : 6;
			total += weights[i];
		}
		int r = random.nextInt(total);
		for (int i = 0; i < weights.length; i++) {
			r -= weights[i];
			if (r < 0) {
				return i;
			}
		}
		return weights.length - 1;
	}

	private static OrderStatus status(Random random, int daysAgo) {
		int r = random.nextInt(100);
		if (daysAgo >= 2) {
			return r < 95 ? OrderStatus.COMPLETED : OrderStatus.CANCELLED;
		}
		if (daysAgo == 1) {
			return r < 80 ? OrderStatus.COMPLETED : r < 95 ? OrderStatus.READY : OrderStatus.CANCELLED;
		}
		return r < 35 ? OrderStatus.NEW : r < 60 ? OrderStatus.BAKING : r < 80 ? OrderStatus.READY
				: r < 97 ? OrderStatus.COMPLETED : OrderStatus.CANCELLED;
	}

	private static Product product(String name, String category, String price) {
		return new Product(name, category, new BigDecimal(price));
	}
}
