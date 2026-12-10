package dev.demo.orders;

import static dev.demo.orders.ApiTestSupport.staff;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import dev.demo.orders.domain.Product;
import dev.demo.orders.repo.ProductRepository;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class OrderApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	ProductRepository products;

	Product loaf;
	Product cake;
	Product retired;

	@BeforeEach
	void menu() {
		loaf = products.save(new Product("Test loaf", "Bread", new BigDecimal("6.50")));
		cake = products.save(new Product("Test cake", "Cakes", new BigDecimal("38.00")));
		Product old = new Product("Old bun", "Pastry", new BigDecimal("1.00"));
		old.setActive(false);
		retired = products.save(old);
	}

	private ResultActions createOrder(String name, String email, long productId, int qty) throws Exception {
		return mvc.perform(post("/api/orders").with(staff()).contentType(MediaType.APPLICATION_JSON).content("""
				{"customerName": "%s", "customerEmail": "%s", "channel": "WEBSITE",
				 "items": [{"productId": %d, "quantity": %d}]}
				""".formatted(name, email, productId, qty)));
	}

	private long idOf(ResultActions result) throws Exception {
		return ((Number) JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id")).longValue();
	}

	private ResultActions move(long id, String status) throws Exception {
		return mvc.perform(patch("/api/orders/" + id + "/status").with(staff())
				.contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"" + status + "\"}"));
	}

	@Test
	void totalsComeFromServerPricesNotTheClient() throws Exception {
		mvc.perform(post("/api/orders").with(staff()).contentType(MediaType.APPLICATION_JSON).content("""
				{"customerName": " Ada Lovelace ", "customerEmail": "ADA@example.com", "channel": "PHONE",
				 "notes": "  ", "total": 0.01, "items": [
				   {"productId": %d, "quantity": 3, "unitPrice": 0.01},
				   {"productId": %d, "quantity": 1}]}
				""".formatted(loaf.getId(), cake.getId())))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.reference").value(org.hamcrest.Matchers.startsWith("CR-")))
				.andExpect(jsonPath("$.customerName").value("Ada Lovelace"))
				.andExpect(jsonPath("$.customerEmail").value("ada@example.com"))
				.andExpect(jsonPath("$.notes").doesNotExist())
				.andExpect(jsonPath("$.status").value("NEW"))
				.andExpect(jsonPath("$.items[0].lineTotal").value(19.50))
				.andExpect(jsonPath("$.total").value(57.50))
				.andExpect(jsonPath("$.nextStatuses[0]").value("BAKING"))
				.andExpect(jsonPath("$.nextStatuses[1]").value("CANCELLED"));
	}

	@Test
	void invalidOrdersExplainEachField() throws Exception {
		mvc.perform(post("/api/orders").with(staff()).contentType(MediaType.APPLICATION_JSON).content("""
				{"customerName": "", "customerEmail": "not-an-email", "items": []}
				"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.title").value("Validation failed"))
				.andExpect(jsonPath("$.errors.customerName").value("Enter the customer's name"))
				.andExpect(jsonPath("$.errors.customerEmail").value("Enter a valid email"))
				.andExpect(jsonPath("$.errors.channel").value("Pick a channel"))
				.andExpect(jsonPath("$.errors.items").value("Add at least one item"));

		createOrder("Bo", "bo@example.com", loaf.getId(), 0)
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors['items[0].quantity']").value("Quantity must be at least 1"));
	}

	@Test
	void unknownOrRetiredProductsAreRejected() throws Exception {
		createOrder("Bo", "bo@example.com", 999_999, 1)
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Product 999999 doesn't exist."));
		createOrder("Bo", "bo@example.com", retired.getId(), 1)
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Old bun isn't on sale right now."));
	}

	@Test
	void statusFollowsTheBakeryFlow() throws Exception {
		long id = idOf(createOrder("Cy", "cy@example.com", loaf.getId(), 1).andExpect(status().isCreated()));

		move(id, "COMPLETED").andExpect(status().isConflict())
				.andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("is NEW and can't move to COMPLETED")));
		move(id, "BAKING").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("BAKING"));
		move(id, "READY").andExpect(status().isOk());
		move(id, "COMPLETED").andExpect(status().isOk()).andExpect(jsonPath("$.nextStatuses").isEmpty());
		move(id, "CANCELLED").andExpect(status().isConflict());
		move(id, "SHIPPED").andExpect(status().isBadRequest());
	}

	@Test
	void searchFiltersAndPages() throws Exception {
		long first = idOf(createOrder("Dana Smith", "dana@example.com", loaf.getId(), 1));
		createOrder("Eli Smithers", "eli@example.com", loaf.getId(), 2);
		createOrder("Fay Jones", "fay@example.com", cake.getId(), 1);
		move(first, "BAKING");

		mvc.perform(get("/api/orders").with(staff()).param("q", "smith"))
				.andExpect(jsonPath("$.totalElements").value(2));
		mvc.perform(get("/api/orders").with(staff()).param("q", "smith").param("status", "BAKING"))
				.andExpect(jsonPath("$.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].customerName").value("Dana Smith"));
		mvc.perform(get("/api/orders").with(staff()).param("q", "cr-" + (first + 1000)))
				.andExpect(jsonPath("$.content[0].id").value(first));
		mvc.perform(get("/api/orders").with(staff()).param("size", "2").param("sort", "total,desc"))
				.andExpect(jsonPath("$.content.length()").value(2))
				.andExpect(jsonPath("$.totalPages").value(2))
				.andExpect(jsonPath("$.content[0].customerName").value("Fay Jones"));
		mvc.perform(get("/api/orders").with(staff()).param("sort", "password,asc"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void missingOrderIs404() throws Exception {
		mvc.perform(get("/api/orders/424242").with(staff()))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.detail").value("Order 424242 doesn't exist."));
	}
}
