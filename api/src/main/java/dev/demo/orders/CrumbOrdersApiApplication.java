package dev.demo.orders;

import java.time.Clock;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class CrumbOrdersApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(CrumbOrdersApiApplication.class, args);
	}

	/** One clock for the whole app, so tests can pin "now". */
	@Bean
	Clock clock() {
		return Clock.systemUTC();
	}
}
