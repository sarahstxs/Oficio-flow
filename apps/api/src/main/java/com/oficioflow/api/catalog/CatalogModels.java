package com.oficioflow.api.catalog;

import java.util.List;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

final class CatalogModels {
    private CatalogModels() {}

    record Page<T>(List<T> items, int page, int size, long totalElements, long totalPages) {}
    record Category(String id, String name, boolean active) {}
    record UnitView(String id, String name, String abbreviation, boolean allowsFraction, boolean active) {}
    record ProductView(String id, String categoryId, UnitView unit, String name, String unitPrice,
                       boolean active, String description, int precision, String maximumQuantity,
                       List<Variant> variants, List<Extra> addOns) {}
    record Variant(String id, String name, String priceOverride, String description, boolean active) {}
    record Extra(String id, String name, String description, String unitPrice, String unitId, boolean active) {}

    record CategoryInput(@NotBlank @Size(max = 100) String name,
        Boolean active) {}
    record CategoryPatch(@Size(max = 100) String name,
        Boolean active) {}

    record UnitViewInput(@NotBlank @Size(max = 60) String name,
        @NotBlank @Size(max = 20) String abbreviation,
        @NotNull Boolean allowsFraction,
        Boolean active) {}
    record UnitViewPatch(@Size(max = 60) String name,
        @Size(max = 20) String abbreviation,
        Boolean allowsFraction,
        Boolean active) {}

    record ProductViewInput(@NotBlank @Size(max = 160) String name,
        @NotBlank @Size(max = 19) String unitId,
        @Size(max = 19) String categoryId,
        @NotBlank String unitPrice,
        @Size(max = 4000) String description,
        Integer precision,
        String maximumQuantity,
        Boolean active) {}
    record ProductViewPatch(@Size(max = 160) String name,
        @Size(max = 19) String unitId,
        @Size(max = 19) String categoryId,
        String unitPrice,
        @Size(max = 4000) String description,
        Integer precision,
        String maximumQuantity,
        Boolean active) {}

    record VariantInput(@NotBlank @Size(max = 120) String name,
        String priceOverride,
        @Size(max = 4000) String description,
        Boolean active) {}
    record VariantPatch(@Size(max = 120) String name,
        String priceOverride,
        @Size(max = 4000) String description,
        Boolean active) {}

    record ExtraInput(@NotBlank @Size(max = 160) String name,
        @Size(max = 4000) String description,
        @NotBlank String unitPrice,
        @Size(max = 19) String unitId,
        Boolean active) {}
    record ExtraPatch(@Size(max = 160) String name,
        @Size(max = 4000) String description,
        String unitPrice,
        @Size(max = 19) String unitId,
        Boolean active) {}
}
