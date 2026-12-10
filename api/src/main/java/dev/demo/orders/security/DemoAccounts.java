package dev.demo.orders.security;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * The two sign-ins of the demo. A real build would keep users in the database
 * (or use an identity provider); the token flow stays the same.
 */
@Component
public class DemoAccounts {

	public record Account(String email, String password, String name, List<String> roles) {
	}

	private final Map<String, Account> byEmail;

	public DemoAccounts(@Value("${app.demo.password}") String password) {
		this.byEmail = List.of(
				new Account("owner@crumbandco.test", password, "Maya Owner", List.of("ADMIN", "STAFF")),
				new Account("staff@crumbandco.test", password, "Sam Staff", List.of("STAFF")))
				.stream().collect(Collectors.toMap(Account::email, Function.identity()));
	}

	public List<UserDetails> asUsers(PasswordEncoder encoder) {
		return byEmail.values().stream()
				.map(a -> User.withUsername(a.email())
						.password(encoder.encode(a.password()))
						.roles(a.roles().toArray(String[]::new))
						.build())
				.toList();
	}

	public String nameOf(String email) {
		Account a = byEmail.get(email);
		return a == null ? email : a.name();
	}
}
