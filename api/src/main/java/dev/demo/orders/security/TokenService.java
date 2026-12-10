package dev.demo.orders.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import dev.demo.orders.api.Dtos.LoginResponse;
import dev.demo.orders.api.Dtos.UserView;

@Service
public class TokenService {

	private final JwtEncoder encoder;
	private final DemoAccounts accounts;
	private final Clock clock;
	private final Duration ttl;

	public TokenService(JwtEncoder encoder, DemoAccounts accounts, Clock clock,
			@Value("${app.jwt.ttl:PT8H}") Duration ttl) {
		this.encoder = encoder;
		this.accounts = accounts;
		this.clock = clock;
		this.ttl = ttl;
	}

	public LoginResponse issue(Authentication auth) {
		Instant now = clock.instant();
		Instant expires = now.plus(ttl);
		List<String> roles = auth.getAuthorities().stream()
				.map(GrantedAuthority::getAuthority)
				.filter(a -> a.startsWith("ROLE_")) // Spring Security 7 also adds factor authorities such as FACTOR_PASSWORD
				.map(a -> a.substring("ROLE_".length()))
				.sorted()
				.toList();
		String name = accounts.nameOf(auth.getName());
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer("crumb-orders-api")
				.subject(auth.getName())
				.issuedAt(now)
				.expiresAt(expires)
				.claim("name", name)
				.claim("roles", roles)
				.build();
		String token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
				.getTokenValue();
		return new LoginResponse(token, expires, new UserView(auth.getName(), name, roles));
	}

	public UserView describe(Jwt jwt) {
		List<String> roles = jwt.getClaimAsStringList("roles");
		return new UserView(jwt.getSubject(), jwt.getClaimAsString("name"), roles == null ? List.of() : roles);
	}
}
