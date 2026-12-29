package com.oficioflow.api.order;

import static com.oficioflow.api.order.OrderModels.*;

import com.oficioflow.api.auth.AccountPrincipal;
import com.oficioflow.api.customer.CustomerModels.OrderSummary;
import com.oficioflow.api.customer.CustomerModels.Page;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigInteger;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Pedidos", description = "Consulta de pedidos, mudanças de status e recebimentos.")
class OrdersController {
    private final OrdersService orders;

    private final QuotesService quotes;
    private final DraftsService drafts;
    private final OrderItemChanges itemChanges;

    OrdersController(OrdersService orders, QuotesService quotes, DraftsService drafts, OrderItemChanges itemChanges) {
        this.itemChanges = itemChanges;
        this.drafts = drafts;
        this.quotes = quotes;
        this.orders = orders;
    }

    @PostMapping("/preview")
    @Operation(summary = "Calcular prévia do orçamento")
    QuotesService.Preview preview(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                  @Valid @RequestBody QuoteInput input) {
        return quotes.preview(account.userId(), input);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Publicar orçamento")
    Details create(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                   @RequestHeader("Idempotency-Key") @Size(min = 1, max = 128)
                   @jakarta.validation.constraints.NotBlank String key,
                   @Valid @RequestBody QuoteInput input) {
        return quotes.create(account.userId(), key, input);
    }

    @GetMapping
    @Operation(summary = "Listar pedidos")
    Page<OrderSummary> list(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                            @RequestParam(defaultValue = "") @Size(max = 160) String q,
                            @RequestParam(required = false) OrderStatus status,
                            @RequestParam(required = false) @Positive BigInteger customerId,
                            @RequestParam(required = false) String paymentState,
                            @RequestParam(required = false) Boolean active,
                            @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
                            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return orders.list(account.userId(), q, status, customerId, paymentState, active, page, size);
    }

    @GetMapping("/{orderId}")
    @Operation(summary = "Consultar detalhes de um pedido")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Pedido ou rascunho",
            content = @io.swagger.v3.oas.annotations.media.Content(schema = @io.swagger.v3.oas.annotations.media.Schema(
                    oneOf = {Details.class, DraftsService.Draft.class})))
    Object details(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                   @PathVariable @Positive BigInteger orderId) {
        Details detail = orders.get(account.userId(), orderId);
        return detail.status() == OrderStatus.draft ? drafts.get(account.userId(), orderId) : detail;
    }

    @GetMapping("/{orderId}/items")
    @Operation(summary = "Listar itens do pedido")
    List<Item> items(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                     @PathVariable @Positive BigInteger orderId) {
        return orders.items(account.userId(), orderId);
    }

    @GetMapping("/{orderId}/items/{itemId}")
    @Operation(summary = "Consultar um item")
    Item item(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
              @PathVariable @Positive BigInteger orderId, @PathVariable @Positive BigInteger itemId) {
        return orders.item(account.userId(), orderId, itemId);
    }

    @PostMapping("/{orderId}/items")
    @Operation(summary = "Adicionar item e gerar uma nova versão do orçamento")
    OrderItemChanges.Revision addItem(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                     @PathVariable @Positive BigInteger orderId,
                                     @Valid @RequestBody OrderItemChanges.Change input) {
        return itemChanges.change(account.userId(), orderId, null, input);
    }

    @PutMapping("/{orderId}/items/{itemId}")
    @Operation(summary = "Editar item e gerar uma nova versão do orçamento")
    OrderItemChanges.Revision editItem(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                      @PathVariable @Positive BigInteger orderId, @PathVariable @Positive BigInteger itemId,
                                      @Valid @RequestBody OrderItemChanges.Change input) {
        return itemChanges.change(account.userId(), orderId, itemId, input);
    }

    @PatchMapping("/{orderId}/status")
    @Operation(summary = "Avançar ou encerrar o pedido")
    Details status(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                   @PathVariable @Positive BigInteger orderId, @Valid @RequestBody StatusInput input) {
        return orders.status(account.userId(), orderId, input);
    }

    @GetMapping("/{orderId}/payments")
    @Operation(summary = "Consultar recebimentos e saldo")
    Payments payments(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                      @PathVariable @Positive BigInteger orderId) {
        return orders.payments(account.userId(), orderId);
    }

    @PostMapping("/{orderId}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registrar um recebimento")
    Receipt receive(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                    @PathVariable @Positive BigInteger orderId,
                    @RequestHeader("Idempotency-Key") @Size(min = 1, max = 128)
                    @jakarta.validation.constraints.NotBlank String key,
                    @Valid @RequestBody PaymentInput input) {
        return orders.receive(account.userId(), orderId, key, input);
    }
}
