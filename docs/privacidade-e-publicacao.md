# Privacidade, segurança e publicação

## Antes de publicar

1. Confirme a identidade do responsável legal, o endereço e o canal de atendimento de privacidade. Configure os argumentos públicos de build `VITE_LEGAL_COMPANY_NAME`, `VITE_LEGAL_COMPANY_REGISTRATION`, `VITE_LEGAL_COMPANY_ADDRESS` e `VITE_LEGAL_CONTACT_EMAIL`. Informe CPF ou CNPJ conforme a situação jurídica. Esses valores são públicos e entram no JavaScript. Não inclua segredos. No Docker, passe os argumentos de build correspondentes e reconstrua a imagem.
2. Execute `apps/api/sql/011_legal_acceptance.sql` no PostgreSQL usado pela API antes de iniciar esta versão. A migração acrescenta colunas opcionais e preserva contas existentes. Na próxima sessão, essas contas deverão aceitar os documentos.
3. Use HTTPS em todo o domínio. A imagem Docker ativa cookies seguros por padrão. Em desenvolvimento local por HTTP, a configuração padrão da API permanece desativada para cookies seguros. Não desative essa proteção em produção. Confira os cabeçalhos e o certificado no domínio publicado.
4. Revise os documentos com assessoria jurídica e confirme bases legais, prazos de retenção, exclusão, atendimento a titulares e responsabilidades entre Ofício e negócios. A política publicada deve refletir a operação real. Os campos “A informar antes da publicação” impedem considerar a documentação pronta para uso comercial.
5. Configure e revise os contratos de fornecedores, regiões de processamento e transferências internacionais. A API pode usar BrasilAPI, AwesomeAPI, o provedor OSRM configurado, Cloudinary, SMTP e serviços de push. Logos hospedados podem ser carregados pelo navegador. Confira quais serviços estão habilitados no ambiente real.

## Cookies e rastreamento

O código revisado não contém SDK de analytics, publicidade ou iframe de terceiros. As fontes externas foram removidas. A aplicação utiliza cookies de sessão e CSRF, e um cookie de sessão lembrada quando a pessoa escolhe essa opção. Há armazenamento local para e-mail lembrado e preferências, armazenamento de sessão para rascunhos e cache da PWA. Notificações exigem permissão do navegador.

Para esse conjunto de funções necessárias, a política fica acessível sem um banner de consentimento de cookies. Verifique também as configurações da hospedagem, CDN, proxy e ferramentas instaladas fora do repositório. Se adicionar analytics ou publicidade que dependam de consentimento, bloqueie-os antes da escolha e ofereça aceitar, rejeitar e revogar com facilidade.

## Dados e segurança

Senhas de contas são armazenadas com BCrypt e salt individual. Novos hashes usam custo 12. Hashes antigos com custo menor são atualizados após login válido. Senhas não são salvas no armazenamento do navegador pelo aplicativo. Use HTTPS e gerenciadores de senha. Avisos do Chrome também podem depender de credenciais comprometidas ou configurações do navegador, e não podem ser desativados pelo site.

Revise a retenção de rascunhos, logs, backups e imagens, a exclusão de contas e o atendimento a solicitações. Defina um procedimento de incidentes e verifique as regras de comunicação à ANPD. A autorização no cadastro de clientes é uma confirmação da pessoa operadora e não substitui a base legal aplicável ou a informação ao titular.

## Imagens e acessibilidade

Os arquivos locais `oficio-logo.png`, `signup-avatar.png`, `welcome-cake.png`, `welcome-creativity.png` e `welcome-ideas.png` estão no repositório. O histórico consultado não comprova licenças ou cessões. Confirme autoria e autorização comercial de cada arquivo e registre a evidência antes da publicação. Para logos enviados por usuários, confirme as condições de uso e mantenha um canal para denúncias.

Os ajustes incluem links identificáveis, foco visível, atalho para o conteúdo, rótulos de campos e texto alternativo para imagens informativas. Imagens decorativas são ignoradas por leitores de tela. Faça testes manuais com teclado, leitor de tela, zoom e dispositivos móveis em todos os fluxos. A revisão de código não certifica conformidade WCAG.

## Referências brasileiras

- [LGPD, Lei 13.709/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm), especialmente artigos 6, 7, 9, 18, 33 e 46.
- [Guia de cookies da ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/processo-guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf).
- [Lei Brasileira de Inclusão](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm), artigo 63.
- [Marco Civil da Internet](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm), inclusive guarda de registros de acesso quando aplicável.
- [Código de Defesa do Consumidor](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm) e [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm), quando houver contratação eletrônica sujeita a essas normas.
- [Lei de Direitos Autorais](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).

Antes de cobrar assinaturas, revise preços, renovação, cancelamento, reembolso, atendimento e identificação do fornecedor. Confirme também obrigações fiscais e municipais conforme a atividade e o município.
