package dev.demo.orders;

import org.apache.coyote.http11.Http11Nio2Protocol;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Optional: some locked-down Windows machines block the local Unix-domain socket that Java's
 * NIO selector opens at startup ("Unable to establish loopback connection"). Starting with
 * {@code --app.server.nio2=true} switches Tomcat to its NIO2 connector, which uses Windows
 * I/O completion ports instead. Off by default.
 */
@Configuration
@ConditionalOnProperty(name = "app.server.nio2", havingValue = "true")
class Nio2ConnectorConfig {

	@Bean
	WebServerFactoryCustomizer<TomcatServletWebServerFactory> nio2Connector() {
		return factory -> factory.setProtocol(Http11Nio2Protocol.class.getName());
	}
}
