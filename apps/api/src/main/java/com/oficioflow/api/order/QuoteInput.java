package com.oficioflow.api.order;

import com.oficioflow.api.order.OrderModels.Address;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

record QuoteInput(@NotBlank String customerId, @NotNull @Size(min = 1, max = 100) List<@NotNull @Valid Line> items,
                  @NotNull FulfillmentType fulfillmentType, @NotNull LocalDate deliveryDate, @NotNull LocalTime deliveryTime,
                  Address deliveryAddress, String customerAddressId, String deliveryDistanceOneWayKm,
                  String deliveryDistanceRoundTripKm,
                  String deliveryPricePerKmOverride, String deliveryFeeOverride, String totalAmountOverride,
                  @NotNull PaymentMethod preferredPaymentMethod, @Valid Discount discount, String depositPercent,
                  @Size(max = 10000) String customerNotes, @Size(max = 10000) String internalNotes,
                  LocalDate quoteValidUntil, String pricingToken) {
    record Line(String productId, String variantId, String name, String unitId, String unitPrice, @NotBlank String quantity,
                @Size(max = 4000) String description, @Size(max = 50) List<@NotNull @Valid Extra> addOns) {}
    record Extra(@NotBlank String addOnId, @NotBlank String quantity) {}
    record Discount(@NotNull DiscountType kind, @NotBlank String value) {}
}
