package dev.demo.orders.api;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import dev.demo.orders.api.Dtos.ProductRequest;
import dev.demo.orders.api.Dtos.ProductView;
import dev.demo.orders.service.ProductService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/products")
class ProductController {

	private final ProductService products;

	ProductController(ProductService products) {
		this.products = products;
	}

	@GetMapping
	List<ProductView> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
		return products.list(activeOnly);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ProductView create(@Valid @RequestBody ProductRequest request) {
		return products.create(request);
	}

	@PutMapping("/{id}")
	ProductView update(@PathVariable long id, @Valid @RequestBody ProductRequest request) {
		return products.update(id, request);
	}
}
