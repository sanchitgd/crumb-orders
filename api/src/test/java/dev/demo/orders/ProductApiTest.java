package dev.demo.orders;

import static dev.demo.orders.ApiTestSupport.admin;
import static dev.demo.orders.ApiTestSupport.staff;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ProductApiTest {

	private static final String SCONE = """
			{"name": "Cheese scone", "category": "Pastry", "price": 2.80}
			""";

	@Autowired
	MockMvc mvc;

	@Test
	void staffCanReadButNotChangeProducts() throws Exception {
		mvc.perform(get("/api/products").with(staff())).andExpect(status().isOk());
		mvc.perform(post("/api/products").with(staff()).contentType(MediaType.APPLICATION_JSON).content(SCONE))
				.andExpect(status().isForbidden());
	}

	@Test
	void adminCreatesUpdatesAndRetiresProducts() throws Exception {
		String body = mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content(SCONE))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.active").value(true))
				.andReturn().getResponse().getContentAsString();
		int id = JsonPath.read(body, "$.id");

		mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON)
				.content(SCONE.replace("Cheese", "CHEESE")))
				.andExpect(status().isConflict());

		mvc.perform(put("/api/products/" + id).with(admin()).contentType(MediaType.APPLICATION_JSON).content("""
				{"name": "Cheese scone", "category": "Pastry", "price": 3.00, "active": false}
				"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.price").value(3.00))
				.andExpect(jsonPath("$.active").value(false));

		mvc.perform(get("/api/products").with(staff()).param("activeOnly", "true"))
				.andExpect(jsonPath("$[?(@.name == 'Cheese scone')]").isEmpty());
	}

	@Test
	void pricesAreValidated() throws Exception {
		mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content("""
				{"name": "Air", "category": "Nothing", "price": 0}
				"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.price").value("Price must be at least 0.01"));
		mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content("""
				{"name": "Air", "category": "Nothing", "price": 1.999}
				"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.price").value("Use a price like 4.50"));
	}
}
