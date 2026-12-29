import { practiceDate } from './tutorial-mode'

export type TutorialStep = {
  title: string
  instruction: string
  selector?: string
  text?: string | RegExp
  waitFor?: string
  route?: string
  clickWithin?: string
  result?: string
  status?: string
  continue?: boolean
  skipWhenPaid?: boolean
}

const practiceDay = practiceDate().split('-').reverse().join('/')
const dock = (path: string) => `.initial-dock a[href="${path}"]`
const catalogPanel = (position: number) => `.catalog-management > details:nth-of-type(${position})`

export const tutorialSteps: TutorialStep[] = [
  { title: 'Vamos cadastrar uma cliente', instruction: 'Toque em Clientes na tela inicial.', selector: '.initial-overview a[href="/clients"]' },
  { title: 'Abra o cadastro', instruction: 'Toque em Novo cliente, ao lado da busca.', selector: '.initial-client-add' },
  { title: 'Salve uma cliente de exemplo', instruction: 'Digite um nome fictício, confirme a autorização para a prática e toque em Cadastrar cliente. Telefone, e-mail e anotações são opcionais.', selector: '.client-create-form', waitFor: '/customers' },
  { title: 'Abra o catálogo', instruction: 'Toque em Catálogo no menu inferior.', selector: dock('/catalog') },
  { title: 'Encontre seus produtos', instruction: 'Toque no cartão Produtos.', selector: '.catalog-tiles a[href="/catalog/products"]' },
  { title: 'Crie uma categoria', instruction: 'Abra Categorias. Ela será usada como filtro no orçamento.', selector: catalogPanel(3) + ' > summary' },
  { title: 'Salve a categoria', instruction: 'Digite um nome como Bolos e toque em Salvar categoria.', selector: catalogPanel(3) + ' form', waitFor: '/catalog/categories' },
  { title: 'Cadastre uma unidade', instruction: 'Abra Unidades de medida.', selector: catalogPanel(2) + ' > summary' },
  { title: 'Salve a unidade', instruction: 'Use Quilograma com a abreviação kg ou Unidade com un. A opção Aceita frações serve para quantidades como 1,5 kg.', selector: catalogPanel(2) + ' form', waitFor: '/catalog/units' },
  { title: 'Abra o cadastro de produto', instruction: 'Toque em Novo produto.', selector: catalogPanel(1) + ' > summary' },
  { title: 'Crie seu produto', instruction: 'Preencha o nome e um preço positivo, selecione a unidade e a categoria que cadastrou e toque em Criar produto.', selector: catalogPanel(1) + ' form', waitFor: '/catalog/products' },
  { title: 'Conheça a edição do produto', instruction: 'Nesta tela você pode ajustar preços, disponibilidade, limites e descrição. Também é onde ficam os tipos, como sabores, e os extras.', selector: '.catalog-edit-fields', continue: true },
  { title: 'Volte para Produtos', instruction: 'Toque na seta Voltar.', selector: '.catalog-subpage-heading a' },
  { title: 'Volte ao Catálogo', instruction: 'Toque novamente na seta Voltar para encontrar o botão de orçamento.', selector: '.catalog-products .catalog-subpage-heading a' },
  { title: 'Vamos criar seu primeiro orçamento', instruction: 'Toque no botão + no centro da barra inferior.', selector: dock('/quotes/new') },
  { title: 'Escolha o produto', instruction: 'Toque no produto que você acabou de cadastrar. Na sua loja, você pode usar a busca e os filtros por categoria.', selector: '.quote-product-card' },
  { title: 'Defina a quantidade', instruction: 'Use os botões de mais e menos. Escolha uma quantidade e toque em Adicionar item.', selector: '.quote-product-sheet .catalog-sheet-content', clickWithin: '.quote-sheet-footer .catalog-primary' },
  { title: 'Salve um rascunho', instruction: 'Toque em Salvar rascunho. Você pode sair e voltar mais tarde pelo menu Pedidos.', selector: '.quote-save-draft', text: 'Salvar rascunho', waitFor: '/orders/drafts' },
  { title: 'Retome o orçamento', instruction: 'Em Pedidos, toque em Retomar no cartão do rascunho.', selector: '.order-card a', text: 'Retomar' },
  { title: 'Confira os itens', instruction: 'Toque em Revisar itens ao lado do total para abrir o resumo.', selector: '.quote-total-bar button:not(:disabled)' },
  { title: 'Avance para a finalização', instruction: 'Confira os itens e toque em Finalizar orçamento.', selector: '.quote-summary-sheet .catalog-primary', text: 'Finalizar orçamento' },
  { title: 'Selecione a cliente', instruction: 'Toque no campo Cliente.', selector: '.quote-client-select' },
  { title: 'Vincule ao cadastro', instruction: 'Escolha a cliente que você cadastrou no início.', selector: '.quote-client-card' },
  { title: 'Combine pagamento e data', instruction: `Escolha a forma de pagamento e mantenha Entrega para praticar o frete. Use ${practiceDay}, escolha um horário e toque em Finalizar orçamento. Em Ajustes, você também pode definir validade, entrada e desconto.`, selector: '.quote-finalize-form', route: '/quotes/address' },
  { title: 'Calcule o frete', instruction: 'Use o CEP de exemplo 18015-000. Depois que o endereço preencher, informe um número e confira o frete. Toque em Finalizar orçamento.', selector: '.quote-address-form', route: '/quotes/details' },
  { title: 'Gere a imagem do orçamento', instruction: 'Confira os valores e toque em Gerar orçamento. Essa imagem é o que você pode compartilhar com a cliente fora do tutorial.', selector: '.quote-details-actions button', text: 'Gerar orçamento', result: 'Imagem do orçamento gerada.' },
  { title: 'Salve o orçamento', instruction: 'Toque em Salvar orçamento. Ele ficará aguardando a resposta da cliente.', selector: '.quote-save', waitFor: '/orders/1/publish' },
  { title: 'Encontre os orçamentos enviados', instruction: 'De volta ao Início, toque em Pedidos no menu inferior.', selector: dock('/orders') },
  { title: 'Abra o pedido', instruction: 'Toque em Ver detalhes. No pedido, você pode baixar o PNG e abrir Itens para editar um produto e gerar uma nova versão.', selector: '.order-card .order-link', text: 'Ver detalhes' },
  { title: 'Registre o aceite da cliente', instruction: 'Toque em Aceitar orçamento. O pedido vai aguardar a entrada combinada.', selector: '.order-details-actions button', text: 'Aceitar orçamento', waitFor: '/orders/1/status', status: 'awaiting_deposit' },
  { title: 'Confirme com o primeiro pagamento', instruction: 'Informe o valor da Entrada combinada, escolha a forma de pagamento e toque em Registrar recebimento. Isso confirma o pedido e coloca a entrega na agenda.', selector: '.order-payment-form', waitFor: '/orders/1/payments' },
  { title: 'Volte à lista de pedidos', instruction: 'Use a seta Voltar.', selector: '.order-page-header a' },
  { title: 'Veja a agenda', instruction: 'Toque em Agenda no menu inferior.', selector: dock('/calendar') },
  { title: 'Confira o pedido confirmado', instruction: 'Veja como a agenda mostra as entregas e retiradas da data selecionada. As setas ao lado do mês navegam pelas outras datas.', selector: '.agenda-calendar', continue: true },
  { title: 'Abra os detalhes pela agenda', instruction: 'Toque em Ver detalhes no pedido do dia.', selector: '.initial-details' },
  { title: 'Acompanhe a produção', instruction: 'Toque em Iniciar produção quando começar a fazer o pedido.', selector: '.order-details-actions button', text: 'Iniciar produção', waitFor: '/orders/1/status', status: 'in_production' },
  { title: 'Avise que ficou pronto', instruction: 'Toque em Marcar como pronto para atualizar a situação.', selector: '.order-details-actions button', text: 'Marcar como pronto', waitFor: '/orders/1/status', status: 'ready_for_delivery' },
  { title: 'Registre o saldo', instruction: 'Veja o valor em Saldo a receber, informe o restante e toque em Registrar recebimento.', selector: '.order-payment-form', skipWhenPaid: true, waitFor: '/orders/1/payments' },
  { title: 'Encerre o pedido', instruction: 'Toque em Concluir pedido depois da entrega ou retirada.', selector: '.order-details-actions button', text: 'Concluir pedido', waitFor: '/orders/1/status', status: 'completed' },
  { title: 'Volte à agenda', instruction: 'Use a seta Voltar.', selector: '.order-page-header a' },
  { title: 'Conheça as configurações', instruction: 'Toque em Catálogo para localizar os dados da sua loja.', selector: dock('/catalog') },
  { title: 'Abra os dados do negócio', instruction: 'Toque em Negócio.', selector: '.catalog-tiles a[href="/catalog/business"]' },
  { title: 'Personalize a loja', instruction: 'Aqui ficam a logo, os contatos, a entrada padrão, a tarifa de frete e a antecedência do lembrete. Você poderá configurar seus dados reais depois.', selector: '.business-fields', continue: true },
  { title: 'Volte ao Catálogo', instruction: 'Use a seta Voltar.', selector: '.catalog-subpage-heading a' },
  { title: 'Abra o perfil', instruction: 'Toque no ícone de perfil no canto superior direito.', selector: '.initial-profile' },
  { title: 'Ative os lembretes no seu dispositivo', instruction: 'No app, a seção Notificações de entrega permite ativar os avisos de entregas e retiradas. A permissão é dada em cada dispositivo.', selector: '[aria-labelledby="profile-push-title"]', continue: true },
  { title: 'Tutorial concluído', instruction: 'Você praticou o fluxo completo, do cadastro da cliente à conclusão do pedido. Ao finalizar, todos os dados da prática serão descartados.', continue: true },
]
