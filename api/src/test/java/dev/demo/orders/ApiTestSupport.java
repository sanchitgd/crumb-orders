package dev.demo.orders;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

final class ApiTestSupport {

	private ApiTestSupport() {
	}

	static RequestPostProcessor staff() {
		return jwt().jwt(j -> j.subject("staff@crumbandco.test")).authorities(new SimpleGrantedAuthority("ROLE_STAFF"));
	}

	static RequestPostProcessor admin() {
		return jwt().jwt(j -> j.subject("owner@crumbandco.test")).authorities(
				new SimpleGrantedAuthority("ROLE_ADMIN"), new SimpleGrantedAuthority("ROLE_STAFF"));
	}
}
