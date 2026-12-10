package dev.demo.orders.api;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.demo.orders.api.Dtos.LoginRequest;
import dev.demo.orders.api.Dtos.LoginResponse;
import dev.demo.orders.api.Dtos.UserView;
import dev.demo.orders.security.TokenService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
class AuthController {

	private final AuthenticationManager authentication;
	private final TokenService tokens;

	AuthController(AuthenticationManager authentication, TokenService tokens) {
		this.authentication = authentication;
		this.tokens = tokens;
	}

	@PostMapping("/login")
	LoginResponse login(@Valid @RequestBody LoginRequest request) {
		return tokens.issue(authentication.authenticate(
				UsernamePasswordAuthenticationToken.unauthenticated(request.email().trim().toLowerCase(), request.password())));
	}

	@GetMapping("/me")
	UserView me(@AuthenticationPrincipal Jwt jwt) {
		return tokens.describe(jwt);
	}
}
