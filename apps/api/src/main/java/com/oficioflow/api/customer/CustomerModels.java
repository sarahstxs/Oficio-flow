package com.oficioflow.api.customer;

import com.oficioflow.api.order.FulfillmentType;
import com.oficioflow.api.order.OrderStatus;
import com.oficioflow.api.order.PaymentMethod;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class CustomerModels {
    private CustomerModels() {}

    public record Create(@NotBlank @Size(max = 160) String name,
                         @Size(max = 30) String phone, @Email @Size(max = 254) String email,
                         @Size(max = 4000) String notes, @AssertTrue boolean authorizationConfirmed) {}

    public record Update(@Schema(maxLength = 160) String name,
                         @Schema(maxLength = 30) String phone,
                         @Schema(format = "email", maxLength = 254) String email, Boolean active) {}

    public record Notes(@NotNull @Size(max = 4000) String notes) {}

    public record Summary(String id, String name, String phone, String email, boolean active, long orderCount) {}

    public record Details(String id, String name, String phone, String email, boolean active,
                          long orderCount, String notes) {}

    public record AddressInput(String postalCode, String street, String streetNumber, String addressLine2,
                               String district, String city, String stateCode, String countryCode,
                               String label, Boolean isDefault) {}

    public record Address(String id, String postalCode, String street, String streetNumber, String addressLine2,
                          String district, String city, String stateCode, String countryCode,
                          String label, boolean isDefault) {}

    public record Page<T>(List<T> items, int page, int size, long totalElements, long totalPages) {
        static <T> Page<T> of(List<T> items, int page, int size, long total) {
            return new Page<>(items, page, size, total, (total + size - 1) / size);
        }
    }

    public record OrderCustomer(String id, String name) {}

    public record PaymentSummary(String depositAmount, String receivedAmount, String pendingAmount,
                                 String state, boolean hasFirstPayment) {}

    public record HistoryItem(String id, String name, String variant, String description,
                              String quantity, String unit, String unitPrice, String subtotal) {}

    public record Destination(String street, String streetNumber, String addressLine2, String district,
                              String city, String stateCode, String postalCode) {}

    public record OrderDetails(OrderSummary summary, List<HistoryItem> items, Destination destination,
                               String subtotal, String discount, String deliveryFee,
                               PaymentMethod preferredPaymentMethod, String customerNotes) {}

    public record OrderSummary(String id, String orderNumber, OrderCustomer customer, OrderStatus status,
                               PaymentSummary paymentSummary, FulfillmentType fulfillmentType, LocalDate deliveryDate,
                               String deliveryTime, String totalAmount, long itemCount, Instant createdAt) {}
}
