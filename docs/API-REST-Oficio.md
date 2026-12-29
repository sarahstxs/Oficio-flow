# Contrato REST do Ofício

Proposta v1 para implementar em Spring Boot. Base analisada: front React da branch `feat/navigation-bar` (HEAD `467cf6b`, incluindo o estado local das telas de pedidos) e `SQL/script_oficio_V1.sql`. O escopo de referência é `Escopo_Final_Preco_Certo.pdf`, versão 1.0, de 30/11/2026. O contrato segue os requisitos RF01–RF20 e RN01–RN17, com atualização aprovada para o MVP: preenchimento de endereço por CEP e cálculo de frete com distância obtida automaticamente. Essa decisão atualiza a exclusão de mapas do RN14 para o cálculo de rota. O front usa dados de demonstração e armazenamento no navegador. As chamadas externas existentes consultam CEP e distância. O projeto Spring Boot ainda precisa dos controllers.

## Convenções

- Prefixo `/api/v1`. A coluna Rota omite esse prefixo. Nomes JSON em camelCase e enums em inglês. O front traduz enums para texto de tela.
- IDs são strings decimais no JSON (ex. `"123"`), compatíveis com o PostgreSQL `DECIMAL(19,0)` e sem perda de precisão no JavaScript. Valores monetários em BRL e decimais em strings (ex. `"125.50"`, `"1.250"` kg), calculados em Java com `BigDecimal`. Valores monetários têm duas casas. Arredondar cada subtotal de linha de produto e de extra e cada encargo/desconto para centavos com HALF_UP.
- Datas `YYYY-MM-DD`, horas locais `HH:mm`, instantes ISO 8601 com offset. Pedidos e agenda usam o fuso configurado no negócio.
- Sessão proposta para a PWA com cookie HttpOnly, Secure em produção, encerramento no servidor e proteção CSRF nas escritas autenticadas. Servir front e API na mesma origem por proxy se possível. Nas rotas privadas, obter o negócio pela associação do usuário autenticado e conferir o pertencimento de todos os IDs, inclusive referências do catálogo e endereços. O MVP considera um negócio por conta na interface. Operações de configuração do negócio exigem papel de proprietário ou administrador.
- Listagens paginadas recebem `page=0&size=20` (máximo 100) e retornam `{ items, page, size, totalElements, totalPages }`. A agenda retorna a lista do intervalo solicitado.
- `201` para criação, `200` para leitura/atualização, `204` para operação concluída sem corpo e `202` para solicitação de recuperação aceita. No PATCH, campo omitido mantém valor e `null` limpa campos opcionais. PUT substitui o recurso indicado.
- Erros em `application/problem+json`, com `type, title, status, detail, instance` e extensões `code` e, em validação, `errors: [{ field, message }]`. Usar `400` para campo inválido, `401` sem sessão, `403` para permissão insuficiente, `404` para ID inexistente ou de outro negócio, `409` para duplicidade ou conflito de estado, `429` para limite de requisições e `503` para indisponibilidade de provedor externo.

## Conta, perfil e negócio

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| POST | `/auth/register` | `RegistrationInput` | `201` com `{ user, business }` e sessão |
| POST | `/auth/login` | `{ email, password }` | `200` com `{ user, business }` e sessão |
| POST | `/auth/logout` | — | `204` |
| POST | `/auth/password-reset/requests` | `{ email }` | `202` com resposta genérica, inclusive para e-mail sem cadastro |
| POST | `/auth/password-reset/verify` | `{ email, code }` | `200` com `{ resetToken, expiresAt }` |
| POST | `/auth/password-reset/confirm` | `{ resetToken, newPassword }` | `204` |
| GET | `/me` | — | `200` com `{ user, business, role }` |
| PATCH | `/me` | `{ fullName?, email? }` | `200` com `User` |
| GET | `/me/stats` | — | `200` com `{ quotesCreated }` |
| GET | `/business` | — | `200` com `Business` |
| PATCH | `/business` | `{ businessName?, phone?, contactEmail?, instagramHandle? }` | `200` com `Business` |
| GET | `/business/address` | — | `200` com `Address` |
| PUT | `/business/address` | `Address` | `200` com `Address` |
| GET | `/business/preferences` | — | `200` com `Preferences` |
| PATCH | `/business/preferences` | Campos de `Preferences` | `200` com `Preferences` |
| PUT | `/business/logo` | Multipart com arquivo `file` | `200` com `{ logoUrl }` |

- `RegistrationInput` agrupa `account: { fullName, email, password }`, `business: { businessName, phone?, contactEmail?, instagramHandle? }`, `address: Address` e `preferences?: Preferences`. O React mantém as etapas do cadastro e envia uma única requisição. Criar conta, negócio, associação owner, endereço e preferências na mesma transação. Enviar a logo após o cadastro. Confirmar a senha na interface.
- `User`: `{ id, fullName, email }`. `Business`: `{ id, businessName, phone, contactEmail, instagramHandle, logoUrl }`. Exigir nova confirmação de identidade para troca de e-mail, com verificação do novo endereço antes de efetivar a troca.
- `Address`: `{ postalCode, street, streetNumber, addressLine2?, district, city, stateCode, countryCode? }`. Normalizar o CEP para oito dígitos. `countryCode` padrão `BR`.
- `Preferences`: `{ defaultDepositPercent?, deliveryPricePerKm?, timeZone?, reminderDays? }` com defaults `"50.00"`, `"0.00"` (SQL), `America/Sao_Paulo` e 1 dia. Persistir `reminderDays` nas regras padrão `in_app` e `email`. Mudanças recalculam os lembretes pendentes. O front mostra R$ 2,50 como referência de frete. Se esse valor virar padrão, alinhar cadastro e banco.
- Cadastro, login e recuperação são públicos. Na recuperação, limitar envios e tentativas por conta/IP, expirar códigos, invalidar o anterior em reenvios e usar token de redefinição de uso único. Completar o fluxo da tela com formulário de nova senha, invalidando sessões após a troca. `quotesCreated` conta registros publicados, inclusive os que avançaram para pedido.

## Clientes

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| GET | `/customers` | `q?`, `active?`, paginação | `200` com página de `CustomerSummary` |
| POST | `/customers` | `{ name, phone?, email? }` | `201` com `Customer` |
| GET | `/customers/{customerId}` | — | `200` com `Customer` |
| PATCH | `/customers/{customerId}` | `{ name?, phone?, email?, active? }` | `200` com `Customer` |
| PUT | `/customers/{customerId}/notes` | `{ notes }` (aceita vazio para limpar) | `200` com `{ notes }` |
| GET | `/customers/{customerId}/addresses` | — | `200` com lista de `CustomerAddress` |
| POST | `/customers/{customerId}/addresses` | `Address` + `{ label?, isDefault? }` | `201` com `CustomerAddress` |
| PATCH | `/customers/{customerId}/addresses/{addressId}` | Campos editáveis de `CustomerAddress` | `200` com `CustomerAddress` |
| GET | `/customers/{customerId}/orders` | `status?`, paginação | `200` com página de `OrderSummary` |

`CustomerSummary`: `{ id, name, phone, email, active, orderCount }`. `Customer` adiciona `notes`. `CustomerAddress` adiciona `id, label, isDefault` ao endereço. Endereços reutilizáveis dão suporte à entrega. Ao definir um endereço padrão, limpar o anterior na mesma transação. Alterações de endereço do cliente não afetam pedidos já salvos.

## Catálogo interno

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| GET | `/catalog/categories` | `active?`, paginação | `200` com página de `Category` |
| POST | `/catalog/categories` | `{ name }` | `201` com `Category` |
| PATCH | `/catalog/categories/{categoryId}` | `{ name?, active? }` | `200` com `Category` |
| GET | `/catalog/units` | `active?`, paginação | `200` com página de `Unit` |
| POST | `/catalog/units` | `{ name, abbreviation, allowsFraction }` | `201` com `Unit` |
| PATCH | `/catalog/units/{unitId}` | `{ name?, abbreviation?, allowsFraction?, active? }` | `200` com `Unit` |
| GET | `/catalog/products` | `q?`, `categoryId?`, `active?`, paginação | `200` com página de `ProductSummary` |
| POST | `/catalog/products` | `{ name, unitId, unitPrice, categoryId?, description?, precision?, maximumQuantity?, active? }` | `201` com `Product` |
| GET | `/catalog/products/{productId}` | — | `200` com `Product` |
| PATCH | `/catalog/products/{productId}` | `{ categoryId?, unitId?, name?, description?, unitPrice?, precision?, maximumQuantity?, active? }` | `200` com `Product` |
| POST | `/catalog/products/{productId}/variants` | `{ name, priceOverride?, description? }` | `201` com `Variant` |
| PATCH | `/catalog/products/{productId}/variants/{variantId}` | `{ name?, priceOverride?, description?, active? }` | `200` com `Variant` |
| POST | `/catalog/products/{productId}/add-ons` | `{ name, description?, unitPrice, unitId? }` | `201` com `AddOn` |
| PATCH | `/catalog/products/{productId}/add-ons/{addOnId}` | `{ name?, description?, unitPrice?, unitId?, active? }` | `200` com `AddOn` |

- `Category`: `{ id, name, active }`. `Unit`: `{ id, name, abbreviation, allowsFraction, active }`. `ProductSummary`: `{ id, categoryId, unit, name, unitPrice, active }`. `Product` adiciona `description, precision, maximumQuantity, variants, addOns`.
- `Variant`: `{ id, name, priceOverride, description, active }`. `priceOverride` substitui o preço base quando informado. `AddOn`: `{ id, name, description, unitPrice, unitId, active }`. No protótipo, cada extra é editado dentro de um produto. Criar extra e vínculo juntos. Evitar que editar um extra compartilhado altere o catálogo de outro produto sem intenção.
- O front atual exibe produtos predefinidos. O MVP exige cadastro livre de produtos, categorias, unidades, variações e adicionais. Acrescentar essas ações à interface. Unidades comuns podem vir pré-cadastradas. O adicional pode ser criado na tela do produto, com vínculo transacional, conforme o fluxo atual. Quilograma, grama, unidade e cento são bases de preço distintas. Exemplo: preço por cento multiplicado por `"1.500"` centos representa 150 unidades. Validar precisão inteira de 0 a 3 e quantidade máxima positiva quando configurada.

## Orçamentos, pedidos e pagamentos

O orçamento salvo e o pedido usam o mesmo ID e a tabela `orders`. As etapas do editor mantêm o estado local. O RF13 exige acompanhar também rascunhos. A ação **Salvar rascunho** grava um registro retomável, enquanto **Salvar orçamento** publica o registro internamente em `awaiting_response`. A simulação reaproveita a lógica de cálculo da gravação.

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| POST | `/orders/preview` | `OrderInput` | `200` com itens precificados e `Totals` |
| POST | `/orders` | `OrderInput` e header `Idempotency-Key` | `201` com `Order` em `awaiting_response` |
| POST | `/orders/drafts` | `DraftInput`, campos parciais do `OrderInput`, e `Idempotency-Key` | `201` com rascunho e `version` |
| PUT | `/orders/{orderId}/draft` | `DraftInput` e `version` esperada | `200` com rascunho atualizado |
| POST | `/orders/{orderId}/publish` | `OrderInput`, `version` esperada e `Idempotency-Key` | `200` com `Order` em `awaiting_response` |
| GET | `/orders` | `q?`, `status?`, `customerId?`, `paymentState?`, `active?`, `page`, `size` | `200` com página de `OrderSummary` |
| GET | `/orders/{orderId}` | — | `200` com `Order` |
| GET | `/orders/{orderId}/items` | — | `200` com lista de `OrderItem` |
| GET | `/orders/{orderId}/items/{itemId}` | — | `200` com `OrderItem` |
| PATCH | `/orders/{orderId}/status` | `{ status, expectedStatus }` | `200` com `Order` atualizado |
| GET | `/orders/{orderId}/payments` | — | `200` com `{ payments, paymentSummary }` |
| POST | `/orders/{orderId}/payments` | `{ amount, method, receivedAt?, referenceNote? }` e header `Idempotency-Key` | `201` com `{ payment, paymentSummary, status }` |
| POST | `/orders/{orderId}/quote-images` | Multipart `file` PNG gerado pelo front | `201` com `{ id, version, downloadUrl, generatedAt }` |
| GET | `/orders/{orderId}/quote-images/latest` | — | `200` com metadados e URL temporária de download, ou `404` |

### Exemplo de OrderInput

```json
{
  "customerId": "101",
  "items": [
    {
      "productId": "209",
      "variantId": "233",
      "quantity": "2.500",
      "description": "Escrever parabéns no bolo",
      "addOns": [{ "addOnId": "245", "quantity": "1.000" }]
    },
    {
      "name": "Vela personalizada",
      "unitId": "12",
      "unitPrice": "15.00",
      "quantity": "1.000"
    }
  ],
  "fulfillmentType": "delivery",
  "deliveryDate": "2027-03-12",
  "deliveryTime": "17:00",
  "deliveryAddress": {
    "postalCode": "18035000",
    "street": "Rua das Flores",
    "streetNumber": "120",
    "district": "Centro",
    "city": "Sorocaba",
    "stateCode": "SP"
  },
  "deliveryDistanceOneWayKm": "4.700",
  "deliveryPricePerKmOverride": "2.80",
  "deliveryFeeOverride": null,
  "totalAmountOverride": null,
  "preferredPaymentMethod": "pix",
  "discount": { "kind": "fixed_amount", "value": "10.00" },
  "depositPercent": "50.00",
  "customerNotes": "Entregar na recepção"
}
```

- `OrderInput` exige cliente, pelo menos um item, tipo de atendimento, data, hora e método preferencial. Para entrega informar `deliveryAddress` ou `customerAddressId`, A API calcula a distância de ida pelos endereços quando `deliveryDistanceOneWayKm` estiver ausente. Quando informado, o campo substitui a distância automática. Com frete fixo em `deliveryFeeOverride`, a distância pode ser omitida. Em retirada, usar o endereço do negócio como referência e congelá-lo no pedido. Cada item usa um `productId` do catálogo ou, se avulso, `name`, `unitId` e `unitPrice`, com quantidade obrigatória em ambos. A API calcula os itens do catálogo pelos preços vigentes e valida o vínculo de variantes e extras. `variantId`, `description`, `addOns`, `discount`, `internalNotes`, `customerNotes`, `quoteValidUntil`, `deliveryFeeOverride`, `deliveryPricePerKmOverride`, `totalAmountOverride` e `depositPercent` são opcionais. Para retirada, frete zero e endereço de entrega ausente. Métodos: `pix, cash, bank_transfer, debit_card, credit_card, other`. O método preferido independe dos métodos de recebimento efetivos.
- `OrderSummary`: `{ id, orderNumber, customer: { id, name }, status, paymentSummary, fulfillmentType, deliveryDate, deliveryTime, totalAmount, itemCount, createdAt }`. `Order` adiciona `items, deliveryAddress, freight, totals, preferredPaymentMethod, customerNotes, internalNotes, quoteValidUntil, updatedAt`.
- `OrderItem`: `{ id, productId, variantId, name, variantName, unit, quantity, unitPrice, description, position, lineSubtotal, addOns }`. Cada extra retorna `{ id, addOnId, name, quantity, unitPrice, lineSubtotal }`. Usar nomes, unidades e preços capturados no momento da gravação.
- `Totals`: `{ subtotalAmount, extrasAmount, discountAmount, deliveryFee, totalAmount, depositPercent, depositAmount }`. Aqui `subtotalAmount` é a soma das linhas de produto e `extrasAmount` soma as linhas de extras. Total = subtotal + extras − desconto + frete. Aplicar desconto sobre itens e extras antes do frete. Limitar o desconto ao valor dessa base. Se `totalAmountOverride` for informado, ele define o total final. Guardar o total calculado, o total final e a diferença como ajuste explícito. Calcular a entrada sobre o total final. Na prévia sem pagamentos, o saldo é igual ao total final. No SQL, documentar `orders.subtotal_amount` com a mesma definição e obter extras das linhas. A API valida os preços vigentes ao salvar. Se o resultado divergir da prévia usada na tela, devolver `409` com uma nova prévia para confirmação. Proposta de implementação: a prévia retorna `pricingToken` assinado com hash dos dados e preços aplicados. A criação/publicação inclui esse token. Itens de rascunho podem ficar em um payload parcial próprio até a publicação, que congela itens, contato da cliente, identidade exibida do negócio, endereço e valores em transação. A leitura do rascunho retorna seus campos parciais e `version`. Atualizar ou publicar um rascunho com versão antiga retorna `409`.
- `Payment`: `{ id, amount, method, receivedAt, referenceNote }`. `paymentSummary`: `{ depositAmount, receivedAmount, pendingAmount, state, hasFirstPayment }`. Estado financeiro `awaiting`, `partial` ou `paid`, derivado dos recebimentos. Para total zero, considerar `paid` e `hasFirstPayment: false`. Ajustar a view atual para o caso zero. Bloquear recebimentos acima do saldo e em rascunhos, pedidos recusados, cancelados ou ainda aguardando resposta. Um pedido concluído pode receber o saldo pendente. Gravar recebimento e eventual avanço de status na mesma transação, com bloqueio do pedido para impedir duplicidade e sobrepagamento concorrente.
- A chave de idempotência é por negócio e operação. A mesma chave e conteúdo retornam o resultado original. Reutilizar a chave com outro conteúdo retorna `409`. O React deve reutilizá-la ao repetir a mesma tentativa.
- Gerar o PNG com a identidade e o contato do negócio, itens, valores, entrega ou retirada, forma de pagamento, entrada, saldo e observações da cliente. Na tela de conferência, usar a prévia da API. Para baixar novamente um orçamento salvo, usar o retrato histórico. Oferecer download e compartilhamento pelo dispositivo quando disponível. O upload de imagem é necessário apenas se o app for guardar a imagem para baixar depois. Validar tipo e tamanho do arquivo no servidor, versionar a cada envio e manter o armazenamento privado. A imagem fica baixável no navegador mesmo quando o produto optar por geração apenas local.

### Estados e agenda

| Estado da API | Ação ou evento que leva ao estado | Rótulo sugerido |
|---|---|---|
| `awaiting_response` | Salvar o orçamento | Aguardando resposta |
| `awaiting_deposit` | Aceitar orçamento com entrada maior que zero | Aguardando entrada |
| `confirmed` | Registrar o primeiro recebimento de um orçamento aceito. Para total zero, a proposta é confirmar no aceite | Confirmado |
| `in_production` | Iniciar produção de pedido confirmado | Em preparação |
| `ready_for_delivery` | Marcar produção pronta | Pronto para entrega ou retirada |
| `completed` | Confirmar entrega ou retirada | Concluído |
| `declined` | Registrar recusa enquanto aguarda resposta | Recusado |
| `cancelled` | Cancelar pedido em estado ativo | Cancelado |

`draft` é o estado editável. A publicação leva a `awaiting_response`. O aceite de um pedido com valor a receber leva a `awaiting_deposit`. O primeiro recebimento positivo confirma e libera a agenda mesmo abaixo do sinal configurado, conforme RF16 e RN12. O sinal continua visível como valor combinado. “Pago” vem de `paymentSummary.state`. A API compara `expectedStatus` nas mudanças e rejeita transições incompatíveis com `409`. A agenda de próximos pedidos inclui confirmados, em produção e prontos. Encerrar a entrega mantém o registro disponível no histórico de pedidos e deixa eventual saldo em aberto. O PDF não especifica pedidos com entrada ou total zero. Para entrada zero e total positivo, aplicar a regra geral do primeiro recebimento. Para total zero, a proposta é liberar a agenda no aceite, pois não há saldo a receber. Validar essa exceção antes de implementar.

## Frete, painel e lembretes

| Método | Rota | Entrada | Saída |
|---|---|---|---|
| GET | `/postal-codes/{postalCode}` | CEP com oito dígitos | `200` com logradouro, bairro, cidade e UF disponíveis |
| POST | `/delivery/estimates` | `{ deliveryAddress }` ou `{ customerAddressId }`, com `oneWayKmOverride?`, `pricePerKmOverride?` e `feeOverride?` | `200` com `{ oneWayKm, roundTripKm, pricePerKm, estimatedFee, finalFee, distanceSource }` |
| GET | `/dashboard` | `date?` (hoje no fuso do negócio por padrão) | `200` com `{ date, deliveries, totalToday }` |
| GET | `/calendar/events` | `from`, `to` inclusivos, até 92 dias | `200` com lista de `CalendarEvent` |
| GET | `/reminders` | `from?`, `to?`, `status?`, paginação | `200` com página de `Reminder` |

- A consulta de CEP preenche rua, bairro, cidade e UF conforme os dados retornados. A usuária informa o número e complementa ou corrige os campos. Se o CEP estiver indisponível ou incompleto, permitir preenchimento manual.
- Para calcular o frete, a API usa o endereço do negócio e o da entrega para obter a distância de ida pelas ruas. Aplicar `ida × 2 × tarifa por km`, conforme RN13. Permitir substituir a distância, a tarifa ou o valor final. Se o serviço de rota falhar ou os endereços não puderem ser localizados, permitir distância de ida ou valor final manual. Em retirada, o frete é zero. A estimativa e a prévia usam a mesma regra. Persistir distância de ida e volta em `delivery_distance_km`, tarifa, valor final e origem da distância (`route` ou `manual`, com `null` para frete fixo sem distância).
- `deliveries` usa `OrderSummary` filtrado pela data diária, com `fulfillmentType=delivery` e estados elegíveis à agenda. `totalToday` é a contagem de entregas da resposta. `CalendarEvent`: `{ orderId, orderNumber, customerName, date, time, status, fulfillmentType }`. Ambos usam o mesmo ID para abrir os detalhes.
- `Reminder`: `{ id, orderId, channel, status, scheduledAt, sentAt }`. Criar quando o pedido ficar elegível à agenda, deduplicar por pedido/regra, cancelar pendentes quando a operação for cancelada e recalcular agendamentos pendentes quando o prazo ou regra mudar. Um job no Spring Boot processa os lembretes. O canal `in_app` alimenta o painel e `email` envia à confeiteira, ambos com a antecedência configurada. Os lembretes cobrem próximas entregas e retiradas e podem indicar saldo pendente no pedido. O dashboard pode reutilizar `GET /reminders` para destacar avisos.

## Cobertura por tela

| Tela ou fluxo no React | Integração e diferenças |
|---|---|
| Boas-vindas (`/welcome/1…3`) | Navegação local. |
| Login e recuperação | Autenticação, solicitação e verificação do código, com etapa de nova senha a completar. |
| Cadastro do negócio, conta, preferências, endereço e logo | Registro em uma requisição ao final e envio opcional da logo após autenticação. |
| Perfil e edição | `/me`, contagem de orçamentos, atualização de nome/e-mail e recuperação de senha. |
| Catálogo, produtos, edição de produto, tipos e extras | Listar por categoria e disponibilidade. Adicionar cadastro livre de produtos e gestão de categorias e unidades ao protótipo. Tipos e extras usam as rotas do produto. |
| Dados e endereço do negócio | `/business`, `/business/preferences` e `/business/address`. |
| Clientes, modal de detalhes, novo cliente, anotações e histórico | Listar/filtrar, criar e consultar cliente, persistir notas, reutilizar endereços e abrir pedidos pelo ID do histórico. Acrescentar a edição e seleção de endereços. |
| Montagem e resumo do orçamento | Catálogo + prévia. Manter seleção, alterações de quantidade e descrição no editor até salvar. Acrescentar item avulso e salvar/retomar rascunho. |
| Finalização e seleção de cliente | Consultar cliente/endereço e informar pagamento, data, horário e observações. Acrescentar validade, percentual de entrada e ajustes de desconto e total. |
| Endereço de entrega e conferência | Preenchimento de endereço pelo CEP, distância de ida automática e cálculo de frete com ajustes manuais. Conferência com valores da prévia, geração de PNG e salvamento. |
| Pedidos, modal de resumo, detalhes, itens, detalhe do item e mudança de status | Listagem com filtros, detalhe por ID, itens históricos e transições. Acrescentar aceite/recusa e registro de múltiplos recebimentos. |
| Painel, entregas do dia e calendário | Painel do dia selecionado, eventos por intervalo e confirmação com o primeiro recebimento. Mostrar lembretes no painel e apontar cards para o mesmo detalhe de pedido. |

## Ajustes do modelo para fechar o escopo

- Permitir rascunho com cliente, modalidade e data ainda ausentes. Uma opção é deixar cliente e modalidade nulos somente no estado `draft` e guardar a edição parcial em JSONB até a publicação.
- Usar o `product_id` opcional de `order_items` para item avulso. Acrescentar ao pedido a referência de total calculado e o ajuste manual e registrar a origem da tarifa e do frete. O schema já guarda retratos de itens e entrega. Ampliar o retrato para cliente e negócio apresentados no PNG.
- Manter um negócio com uma proprietária no MVP. Equipe futura pode reutilizar `business_members`. O cliente recebe o PNG e conversa por seus canais habituais.

## Pontos de implementação antes de ligar o React

| Área | Ajuste |
|---|---|
| Cadastro e recuperação | Acumular os dados das etapas, registrar na última etapa e chamar upload da logo. Criar a etapa de nova senha e ligar o reenvio à mesma rota de solicitação. |
| Clientes | O protótipo usa cliente ativo/inativo. Adicionar `customers.is_active` se esse filtro for mantido. Anotações usam a coluna `customers.notes`. |
| Catálogo | Adicionar precisão e quantidade máxima por produto e descrição de variante. O controle de casas decimais no front deve aceitar inteiros. Unificar “tipo” no catálogo e “sabor” no orçamento via `variantId`, e trocar nomes de extras por IDs. |
| Pedidos e pagamentos | Trocar os pedidos de exemplo e o status local pela API. Ligar “Pagamento confirmado” ao formulário de recebimento. Exibir entrada combinada, recebido e saldo, e permitir recebimentos também no detalhe de pedidos concluídos com saldo. Persistir chaves de idempotência por operação. Exibir uma ação de aceite do orçamento para abrir a etapa de entrada. |
| Agenda e histórico | Reutilizar o mesmo ID em lista, detalhes, entregas do dia, calendário e histórico do cliente. |
| Arquivos | Logo em `businesses.logo_url`. Se houver histórico de PNG, usar `order_documents` com chave do arquivo no storage e metadados por versão. |
| Recuperação e segurança | Representar ciclo código → token → redefinição no armazenamento de recuperação. Implementar sessão, controle de papéis, isolamento por negócio e validação dos DTOs. |

Ordem de implementação sugerida: conta e negócio → clientes e catálogo → simulação e gravação do orçamento → pagamentos e status → painel, agenda e lembretes → armazenamento da imagem, se adotado. Os caminhos acima podem virar `@RestController` por módulo e os modelos de entrada/saída podem virar DTOs com validação. As páginas de boas-vindas e as navegações entre etapas permanecem rotas do React.
