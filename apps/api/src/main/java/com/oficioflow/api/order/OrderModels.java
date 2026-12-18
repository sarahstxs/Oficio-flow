package com.oficioflow.api.order;

import com.oficioflow.api.customer.CustomerModels.OrderCustomer;
import com.oficioflow.api.customer.CustomerModels.PaymentSummary;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

final class OrderModels {
    private OrderModels() {}

    record UnitSnapshot(String name, String abbreviation) {}
    record Extra(String id, String addOnId, String name, String quantity, String unitPrice, String lineSubtotal) {}
    record Item(String id, String productId, String variantId, String name, String variantName, UnitSnapshot unit,
                String quantity, String unitPrice, String description, int position, String lineSubtotal,
                List<Extra> addOns) {}
    record Address(String street, String streetNumber, String addressLine2, String district, String city,
                   String stateCode, String postalCode, String countryCode) {}
    record Freight(String roundTripKm, String pricePerKm, String finalFee) {}
    record Totals(String subtotalAmount, String extrasAmount, String discountAmount, String deliveryFee,
                  String totalAmount, String depositPercent, String depositAmount) {}
    record Details(String id, String orderNumber, OrderCustomer customer, OrderStatus status,
                   PaymentSummary paymentSummary, FulfillmentType fulfillmentType, LocalDate deliveryDate,
                   String deliveryTime, String totalAmount, long itemCount, Instant createdAt, List<Item> items,
                   Address deliveryAddress, Freight freight, Totals totals, PaymentMethod preferredPaymentMethod,
                   String customerNotes, String internalNotes, LocalDate quoteValidUntil, Instant updatedAt) {}

    record StatusInput(@NotNull OrderStatus status, @NotNull OrderStatus expectedStatus) {}
    record PaymentInput(@NotNull @Pattern(regexp = "[0-9]{1,10}(\\.[0-9]{1,2})?") String amount,
                        @NotNull PaymentMethod method, Instant receivedAt, @Size(max = 160) String referenceNote) {}
    record PaymentView(String id, String amount, PaymentMethod method, Instant receivedAt, String referenceNote) {}
    record Payments(List<PaymentView> payments, PaymentSummary paymentSummary) {}
    record Receipt(PaymentView payment, PaymentSummary paymentSummary, OrderStatus status) {}
}
