package dev.demo.orders.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.demo.orders.api.ApiExceptions.ConflictException;
import dev.demo.orders.api.ApiExceptions.NotFoundException;
import dev.demo.orders.api.Dtos.ProductRequest;
import dev.demo.orders.api.Dtos.ProductView;
import dev.demo.orders.domain.Product;
import dev.demo.orders.repo.ProductRepository;

@Service
@Transactional
public class ProductService {

	private final ProductRepository products;

	public ProductService(ProductRepository products) {
		this.products = products;
	}

	@Transactional(readOnly = true)
	public List<ProductView> list(boolean activeOnly) {
		return products.findAllByOrderByCategoryAscNameAsc().stream()
				.filter(p -> !activeOnly || p.isActive())
				.map(OrderMapper::product)
				.toList();
	}

	public ProductView create(ProductRequest request) {
		String name = request.name().trim();
		if (products.existsByNameIgnoreCase(name)) {
			throw new ConflictException("A product called " + name + " already exists.");
		}
		Product product = new Product(name, request.category().trim(), request.price());
		if (request.active() != null) {
			product.setActive(request.active());
		}
		return OrderMapper.product(products.save(product));
	}

	public ProductView update(long id, ProductRequest request) {
		Product product = products.findById(id)
				.orElseThrow(() -> new NotFoundException("Product " + id + " doesn't exist."));
		String name = request.name().trim();
		if (products.existsByNameIgnoreCaseAndIdNot(name, id)) {
			throw new ConflictException("A product called " + name + " already exists.");
		}
		product.setName(name);
		product.setCategory(request.category().trim());
		product.setPrice(request.price());
		if (request.active() != null) {
			product.setActive(request.active());
		}
		return OrderMapper.product(product);
	}
}
