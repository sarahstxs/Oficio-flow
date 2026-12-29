package com.oficioflow.api.contract;

import org.junit.jupiter.api.Test;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.web.server.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.support.GenericApplicationContext;
import tools.jackson.databind.ObjectMapper;

@SpringBootConfiguration
@EnableAutoConfiguration(excludeName = {
    "org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration",
    "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
    "org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration"
})
class ApiContractTest {
    @Test
    void generatesTheDocumentedRoutes() throws Exception {
        System.setProperty("spring.devtools.restart.enabled", "false");
        var app = new SpringApplication(ApiContractTest.class);
        app.setDefaultProperties(Map.of("server.port", 0, "server.address", "127.0.0.1", "spring.main.banner-mode", "off", "logging.level.root", "WARN"));
        app.addInitializers(context -> {
            var registry = (GenericApplicationContext) context;
            for (String controller : new String[]{
                "auth.AuthController", "auth.BusinessController", "auth.PostalCodeController",
                "customer.CustomerController", "catalog.CatalogController", "order.AgendaController",
                "order.OrdersController", "order.DeliveryController", "order.DraftController", "order.QuoteImagesController"
            }) {
                try {
                    var type = Class.forName("com.oficioflow.api." + controller);
                    var constructor = type.getDeclaredConstructors()[0];
                    constructor.setAccessible(true);
                    Object[] arguments = new Object[constructor.getParameterCount()];
                    for (int index = 0; index < arguments.length; index++) {
                        if (constructor.getParameterTypes()[index] == String.class) arguments[index] = "";
                    }
                    Object bean = constructor.newInstance(arguments);
                    registry.registerBean(controller, Object.class, () -> bean, definition -> {
                        ((org.springframework.beans.factory.support.AbstractBeanDefinition) definition).setBeanClass(type);
                    });
                } catch (Exception error) {
                    throw new IllegalStateException(controller, error);
                }
            }
        });
        try (var context = app.run("--spring.config.name=swagger-smoke-test")) {
            int port = ((ServletWebServerApplicationContext) context).getWebServer().getPort();
            var result = HttpClient.newHttpClient().send(
                HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/v3/api-docs")).build(),
                HttpResponse.BodyHandlers.ofString());
            if (result.statusCode() != 200) throw new AssertionError("OpenAPI HTTP " + result.statusCode());
            var paths = new ObjectMapper().readTree(result.body()).path("paths");
            String[] checks = {
                "post /auth/register", "post /auth/login", "post /auth/logout", "post /auth/password-reset/requests",
                "post /auth/password-reset/verify", "post /auth/password-reset/confirm", "get /me", "patch /me",
                "get /me/stats", "get /business", "patch /business", "get /business/address", "put /business/address",
                "get /business/preferences", "patch /business/preferences", "put /business/logo",
                "get /customers", "post /customers", "get /customers/{customerId}", "patch /customers/{customerId}",
                "put /customers/{customerId}/notes", "get /customers/{customerId}/addresses",
                "post /customers/{customerId}/addresses", "patch /customers/{customerId}/addresses/{addressId}",
                "get /customers/{customerId}/orders", "get /catalog/categories", "post /catalog/categories",
                "patch /catalog/categories/{categoryId}", "get /catalog/units", "post /catalog/units",
                "patch /catalog/units/{unitId}", "get /catalog/products", "post /catalog/products",
                "get /catalog/products/{productId}", "patch /catalog/products/{productId}",
                "post /catalog/products/{productId}/variants", "patch /catalog/products/{productId}/variants/{variantId}",
                "post /catalog/products/{productId}/add-ons", "patch /catalog/products/{productId}/add-ons/{addOnId}",
                "post /orders/preview", "post /orders", "post /orders/drafts", "put /orders/{orderId}/draft",
                "post /orders/{orderId}/publish", "get /orders", "get /orders/{orderId}", "get /orders/{orderId}/items",
                "get /orders/{orderId}/items/{itemId}", "patch /orders/{orderId}/status", "get /orders/{orderId}/payments",
                "post /orders/{orderId}/payments", "post /orders/{orderId}/quote-images",
                "get /orders/{orderId}/quote-images/latest", "get /postal-codes/{postalCode}",
                "get /delivery/estimates", "post /delivery/estimates", "get /dashboard", "get /calendar/events", "get /reminders"
            };
            for (String check : checks) {
                String[] parts = check.split(" ", 2);
                if (paths.path("/api/v1" + parts[1]).path(parts[0]).isMissingNode()) {
                    throw new AssertionError("Missing operation: " + check);
                }
            }
            System.out.println("Verified " + checks.length + " operations in OpenAPI");
        }
    }
}
