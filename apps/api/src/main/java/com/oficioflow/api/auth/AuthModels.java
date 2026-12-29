package com.oficioflow.api.auth;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.business.BusinessMemberRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;

public final class AuthModels {
    private AuthModels() {
    }

    public record Registration(
            @NotNull @Valid Account account,
            @NotNull @Valid BusinessInput business,
            @NotNull @Valid Address address,
            @Valid Preferences preferences,
            @NotNull @Valid LegalAcceptance legal) {
    }

    public record LegalAcceptance(@AssertTrue boolean termsAccepted, @AssertTrue boolean privacyAcknowledged,
                                  @NotBlank String termsVersion, @NotBlank String privacyVersion) { }

    public record Account(
            @NotBlank @Size(max = 160) String fullName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72) String password) {
    }

    public record BusinessInput(
            @NotBlank @Size(max = 160) String businessName,
            @Size(max = 30) String phone,
            @Email @Size(max = 254) String contactEmail,
            @Size(max = 80) String instagramHandle) {
    }

    public record Address(
            @NotBlank @Pattern(regexp = "[0-9]{5}-?[0-9]{3}") String postalCode,
            @NotBlank @Size(max = 160) String street,
            @NotBlank @Size(max = 30) String streetNumber,
            @Size(max = 120) String addressLine2,
            @NotBlank @Size(max = 100) String district,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Pattern(regexp = "[A-Za-z]{2}") String stateCode,
            @Pattern(regexp = "[A-Za-z]{2}") String countryCode) {
    }

    public record BusinessAddressInput(
            @NotBlank @Pattern(regexp = "[0-9]{5}-?[0-9]{3}") String postalCode,
            @NotBlank @Size(max = 160) String street,
            @NotBlank @Size(max = 30) String streetNumber,
            @NotBlank @Size(max = 100) String district,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Pattern(regexp = "[A-Za-z]{2}") String stateCode) {
    }

    public record Preferences(
            @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2)
            BigDecimal defaultDepositPercent,
            @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal deliveryPricePerKm,
            @Size(max = 64) String timeZone,
            @Min(0) @Max(99999) Integer reminderDays) {
    }

    public record Login(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 72) String password, boolean rememberDevice) {
    }

    public record ResetRequest(@NotBlank @Email @Size(max = 254) String email) {
    }

    public record ResetVerification(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Pattern(regexp = "[0-9]{4}") String code) {
    }

    public record ResetConfirmation(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{43}") String resetToken,
            @NotBlank @Size(min = 8, max = 72) String newPassword) {
    }

    public record ProfilePatch(
            @Size(max = 160) String fullName,
            @Email @Size(max = 254) String email,
            @Size(max = 72) String currentPassword) {
    }

    public record EmailConfirmation(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{43}") String token) {
    }

    public record UserView(String id, String fullName, String email) {
        static UserView from(User user) {
            return new UserView(user.getId().toString(), user.getFullName(), user.getEmail());
        }
    }

    public record BusinessView(String id, String businessName, String phone, String contactEmail,
                               String instagramHandle, String logoUrl) {
        static BusinessView from(Business business) {
            return new BusinessView(business.getId().toString(), business.getBusinessName(),
                    business.getPhone(), business.getContactEmail(), business.getInstagramHandle(),
                    business.getLogoUrl());
        }
    }

    public record BusinessSettings(BusinessView business, BigDecimal defaultDepositPercent,
                                   BigDecimal deliveryPricePerKm, int reminderDays) {
    }

    public record BusinessSettingsInput(
            @NotNull @Valid BusinessInput business,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2)
            BigDecimal defaultDepositPercent,
            @NotNull @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal deliveryPricePerKm,
            @NotNull @Min(0) @Max(99999) Integer reminderDays,
            @Size(max = 64) String timeZone) {
    }

    public record SessionView(UserView user, BusinessView business) {
    }

    public record ProfileView(UserView user, BusinessView business, BusinessMemberRole role, boolean legalAccepted) {
    }

    public record Stats(long quotesCreated, long confirmedOrders) {
    }

    public record ResetToken(String resetToken, Instant expiresAt) {
    }

    public record Message(String message) {
    }
}
