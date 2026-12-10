package dev.demo.orders.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "orders", indexes = {
		@Index(name = "idx_orders_created_at", columnList = "createdAt"),
		@Index(name = "idx_orders_status", columnList = "status") })
public class CustomerOrder {

	/** Order numbers shown to people start at CR-1001. */
	public static final long REFERENCE_OFFSET = 1000;

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 80)
	private String customerName;

	@Column(nullable = false, length = 120)
	private String customerEmail;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private OrderStatus status = OrderStatus.NEW;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Channel channel;

	@Column(length = 500)
	private String notes;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal total = BigDecimal.ZERO;

	@Column(nullable = false)
	private Instant createdAt;

	@Column(nullable = false)
	private Instant updatedAt;

	@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("id")
	private List<OrderItem> items = new ArrayList<>();

	@Version
	private Long version;

	protected CustomerOrder() {
	}

	public CustomerOrder(String customerName, String customerEmail, Channel channel, String notes, Instant createdAt) {
		this.customerName = customerName;
		this.customerEmail = customerEmail;
		this.channel = channel;
		this.notes = notes;
		this.createdAt = createdAt;
		this.updatedAt = createdAt;
	}

	public void addItem(Product product, int quantity) {
		items.add(new OrderItem(this, product, quantity));
		total = items.stream().map(OrderItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
	}

	/** Moves the order on. Callers check {@link OrderStatus#canMoveTo} first. */
	public void moveTo(OrderStatus target, Instant when) {
		this.status = target;
		this.updatedAt = when;
	}

	public String getReference() {
		return id == null ? null : "CR-" + (id + REFERENCE_OFFSET);
	}

	public int getItemCount() {
		return items.stream().mapToInt(OrderItem::getQuantity).sum();
	}

	public Long getId() { return id; }
	public String getCustomerName() { return customerName; }
	public String getCustomerEmail() { return customerEmail; }
	public OrderStatus getStatus() { return status; }
	public Channel getChannel() { return channel; }
	public String getNotes() { return notes; }
	public BigDecimal getTotal() { return total; }
	public Instant getCreatedAt() { return createdAt; }
	public Instant getUpdatedAt() { return updatedAt; }
	public List<OrderItem> getItems() { return items; }
}
