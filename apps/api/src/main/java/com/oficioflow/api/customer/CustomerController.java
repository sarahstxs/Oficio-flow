package com.oficioflow.api.customer;

import static com.oficioflow.api.customer.CustomerModels.*;

import com.oficioflow.api.auth.AccountPrincipal;
import com.oficioflow.api.order.OrderStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigInteger;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/customers")
@Tag(name = "Clientes", description = "Cadastro, anotações, endereços e pedidos do negócio da sessão.")
@ApiResponse(responseCode = "400", description = "Entrada inválida", content = @Content)
@ApiResponse(responseCode = "401", description = "Sessão ausente ou expirada", content = @Content)
@ApiResponse(responseCode = "403", description = "Acesso negado ou token CSRF inválido", content = @Content)
class CustomerController {
    private final CustomerService customers;

    CustomerController(CustomerService customers) {
        this.customers = customers;
    }

    @ApiResponse(responseCode = "200", description = "Consulta concluída", useReturnTypeSchema = true)
    @GetMapping
    @Operation(summary = "Listar clientes", description = "Busca por nome, telefone ou e-mail e aceita filtro por situação.")
    Page<Summary> list(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                       @RequestParam(defaultValue = "") @Size(max = 254) String q,
                       @RequestParam(required = false) Boolean active,
                       @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
                       @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return customers.list(account.userId(), q, active, page, size);
    }

    @ApiResponse(responseCode = "201", description = "Cadastro concluído", useReturnTypeSchema = true)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar cliente")
    Details create(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @Valid @RequestBody Create input) {
        return customers.create(account.userId(), input);
    }

    @ApiResponse(responseCode = "200", description = "Consulta concluída", useReturnTypeSchema = true)
    @GetMapping("/{customerId}")
    @Operation(summary = "Consultar cliente")
    @ApiResponse(responseCode = "404", description = "Cliente não encontrado", content = @Content)
    Details get(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId) {
        return customers.get(account.userId(), customerId);
    }

    @ApiResponse(responseCode = "200", description = "Atualização concluída", useReturnTypeSchema = true)
    @PatchMapping("/{customerId}")
    @Operation(summary = "Editar cliente ou mudar sua situação", description = "Campos omitidos são preservados. Use null para limpar telefone ou e-mail.")
    @ApiResponse(responseCode = "404", description = "Cliente não encontrado", content = @Content)
    Details update(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId,
                   @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(schema = @Schema(implementation = Update.class)))
                   @RequestBody Map<String, Object> input) {
        return customers.update(account.userId(), customerId, input);
    }

    @ApiResponse(responseCode = "200", description = "Anotações atualizadas", useReturnTypeSchema = true)
    @PutMapping("/{customerId}/notes")
    @Operation(summary = "Substituir anotações", description = "Envie uma string vazia para limpar as anotações.")
    @ApiResponse(responseCode = "404", description = "Cliente não encontrado", content = @Content)
    Notes notes(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId,
                @Valid @RequestBody Notes input) {
        return customers.notes(account.userId(), customerId, input);
    }

    @ApiResponse(responseCode = "200", description = "Consulta concluída", useReturnTypeSchema = true)
    @GetMapping("/{customerId}/addresses")
    @Operation(summary = "Listar endereços", description = "O endereço padrão aparece primeiro.")
    @ApiResponse(responseCode = "404", description = "Cliente não encontrado", content = @Content)
    List<Address> addresses(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId) {
        return customers.addresses(account.userId(), customerId);
    }

    @ApiResponse(responseCode = "201", description = "Cadastro concluído", useReturnTypeSchema = true)
    @PostMapping("/{customerId}/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar endereço", description = "Informe CEP, rua, número, bairro, cidade e estado. O país padrão é BR.")
    @ApiResponse(responseCode = "404", description = "Cliente não encontrado", content = @Content)
    Address createAddress(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId,
                          @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(schema = @Schema(implementation = AddressInput.class)))
                          @RequestBody Map<String, Object> input) {
        return customers.createAddress(account.userId(), customerId, input);
    }

    @ApiResponse(responseCode = "200", description = "Atualização concluída", useReturnTypeSchema = true)
    @PatchMapping("/{customerId}/addresses/{addressId}")
    @Operation(summary = "Editar endereço", description = "Campos omitidos são preservados. Definir como padrão substitui o padrão anterior.")
    @ApiResponse(responseCode = "404", description = "Cliente ou endereço não encontrado", content = @Content)
    Address updateAddress(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId,
                          @PathVariable @Positive BigInteger addressId,
                          @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(schema = @Schema(implementation = AddressInput.class)))
                          @RequestBody Map<String, Object> input) {
        return customers.updateAddress(account.userId(), customerId, addressId, input);
    }

    @ApiResponse(responseCode = "200", description = "Consulta concluída", useReturnTypeSchema = true)
    @GetMapping("/{customerId}/orders")
    @Operation(summary = "Listar histórico de pedidos")
    @ApiResponse(responseCode = "404", description = "Cliente não encontrado", content = @Content)
    Page<OrderSummary> orders(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId,
                              @RequestParam(required = false) OrderStatus status,
                              @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
                              @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return customers.orders(account.userId(), customerId, status, page, size);
    }

    @ApiResponse(responseCode = "200", description = "Consulta concluída", useReturnTypeSchema = true)
    @GetMapping("/{customerId}/orders/{orderId}")
    @Operation(summary = "Consultar pedido do histórico")
    @ApiResponse(responseCode = "404", description = "Cliente ou pedido não encontrado", content = @Content)
    OrderDetails order(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account, @PathVariable @Positive BigInteger customerId,
                       @PathVariable @Positive BigInteger orderId) {
        return customers.orderDetails(account.userId(), customerId, orderId);
    }
}
