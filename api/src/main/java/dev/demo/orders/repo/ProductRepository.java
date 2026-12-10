package dev.demo.orders.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import dev.demo.orders.domain.Product;

public interface ProductRepository extends JpaRepository<Product, Long> {

	List<Product> findAllByOrderByCategoryAscNameAsc();

	boolean existsByNameIgnoreCase(String name);

	boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
