package dev.demo.orders.repo;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import dev.demo.orders.domain.CustomerOrder;
import dev.demo.orders.domain.OrderStatus;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long>, JpaSpecificationExecutor<CustomerOrder> {

	/** Orders in [from, to) with their items and products, in one query (no N+1). */
	@Query("""
			select distinct o from CustomerOrder o
			left join fetch o.items i
			left join fetch i.product
			where o.createdAt >= :from and o.createdAt < :to
			""")
	List<CustomerOrder> findWithItemsCreatedBetween(@Param("from") Instant from, @Param("to") Instant to);

	@Query("""
			select o from CustomerOrder o
			left join fetch o.items i
			left join fetch i.product
			where o.id = :id
			""")
	Optional<CustomerOrder> findWithItemsById(@Param("id") Long id);

	long countByStatusIn(Collection<OrderStatus> statuses);
}
