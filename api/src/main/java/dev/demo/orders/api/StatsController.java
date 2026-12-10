package dev.demo.orders.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import dev.demo.orders.api.ApiExceptions.BadRequestException;
import dev.demo.orders.api.Dtos.StatsResponse;
import dev.demo.orders.service.StatsService;

@RestController
@RequestMapping("/api/stats")
class StatsController {

	private final StatsService stats;

	StatsController(StatsService stats) {
		this.stats = stats;
	}

	@GetMapping
	StatsResponse summary(@RequestParam(defaultValue = "14") int days) {
		if (days < 1 || days > 90) {
			throw new BadRequestException("days must be between 1 and 90.");
		}
		return stats.summary(days);
	}
}
