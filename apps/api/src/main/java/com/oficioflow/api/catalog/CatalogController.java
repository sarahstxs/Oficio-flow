package com.oficioflow.api.catalog;

import static com.oficioflow.api.catalog.CatalogModels.*;

import com.oficioflow.api.auth.AccountPrincipal;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import java.math.BigInteger;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/catalog")
@Tag(name = "Catálogo", description = "Produtos, categorias, unidades, variações e adicionais do negócio.")
class CatalogController {
    private final CatalogService catalog;

    CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/categories")
    @Operation(summary = "Listar categorias")
    Page<Category> listCategorias(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return catalog.listCategory(account.userId(), active, page, size);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar categoria")
    Category createCategory(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @Valid @RequestBody CategoryInput input) {
        return catalog.createCategory(account.userId(), input);
    }

    @PatchMapping("/categories/{categoryId}")
    @Operation(summary = "Editar categoria")
    Category updateCategory(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger categoryId,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(schema = @Schema(implementation = CategoryPatch.class)))
            @RequestBody Map<String, Object> input) {
        return catalog.updateCategory(account.userId(), categoryId, input);
    }

    @GetMapping("/units")
    @Operation(summary = "Listar unidades")
    Page<UnitView> listUnidades(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return catalog.listUnitView(account.userId(), active, page, size);
    }

    @PostMapping("/units")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar unidade")
    UnitView createUnitView(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @Valid @RequestBody UnitViewInput input) {
        return catalog.createUnitView(account.userId(), input);
    }

    @PatchMapping("/units/{unitId}")
    @Operation(summary = "Editar unidade")
    UnitView updateUnitView(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger unitId,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(schema = @Schema(implementation = UnitViewPatch.class)))
            @RequestBody Map<String, Object> input) {
        return catalog.updateUnitView(account.userId(), unitId, input);
    }

    @GetMapping("/products")
    @Operation(summary = "Listar produtos")
    Page<ProductView> listProdutos(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(defaultValue = "") @jakarta.validation.constraints.Size(max = 160) String q,
            @RequestParam(required = false) @Positive BigInteger categoryId) {
        return catalog.listProductView(account.userId(), active, page, size, q, categoryId);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar produto")
    ProductView createProductView(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @Valid @RequestBody ProductViewInput input) {
        return catalog.createProductView(account.userId(), input);
    }

    @PatchMapping("/products/{productId}")
    @Operation(summary = "Editar produto")
    ProductView updateProductView(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger productId,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(schema = @Schema(implementation = ProductViewPatch.class)))
            @RequestBody Map<String, Object> input) {
        return catalog.updateProductView(account.userId(), productId, input);
    }

    @PostMapping("/products/{productId}/variants")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar variação")
    Variant createVariant(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger productId,
            @Valid @RequestBody VariantInput input) {
        return catalog.createVariant(account.userId(), productId, input);
    }

    @PatchMapping("/products/{productId}/variants/{variantId}")
    @Operation(summary = "Editar variação")
    Variant updateVariant(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger productId,
            @PathVariable @Positive BigInteger variantId,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(schema = @Schema(implementation = VariantPatch.class)))
            @RequestBody Map<String, Object> input) {
        return catalog.updateVariant(account.userId(), productId, variantId, input);
    }

    @PostMapping("/products/{productId}/add-ons")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar adicional")
    Extra createExtra(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger productId,
            @Valid @RequestBody ExtraInput input) {
        return catalog.createExtra(account.userId(), productId, input);
    }

    @PatchMapping("/products/{productId}/add-ons/{addOnId}")
    @Operation(summary = "Editar adicional")
    Extra updateExtra(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger productId,
            @PathVariable @Positive BigInteger addOnId,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(schema = @Schema(implementation = ExtraPatch.class)))
            @RequestBody Map<String, Object> input) {
        return catalog.updateExtra(account.userId(), productId, addOnId, input);
    }

    @GetMapping("/products/{productId}")
    @Operation(summary = "Consultar produto e suas opções")
    ProductView product(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
            @PathVariable @Positive BigInteger productId) {
        return catalog.getProduct(account.userId(), productId);
    }
}
