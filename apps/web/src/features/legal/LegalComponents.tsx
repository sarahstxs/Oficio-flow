import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { authError, authRequest } from '../auth/auth-api'
import './legal.css'

const version = '29/12/2026'
export const legalVersion = '2026-12-29'
const documents = [
  { id: 'privacidade', title: 'Política de Privacidade' },
  { id: 'termos', title: 'Termos de Uso' },
  { id: 'cookies', title: 'Política de Cookies' },
] as const

const company = {
  name: import.meta.env.VITE_LEGAL_COMPANY_NAME?.trim(),
  registration: import.meta.env.VITE_LEGAL_COMPANY_REGISTRATION?.trim(),
  address: import.meta.env.VITE_LEGAL_COMPANY_ADDRESS?.trim(),
  contact: import.meta.env.VITE_LEGAL_CONTACT_EMAIL?.trim(),
}

export function LegalLinks() {
  return <nav className="legal-links" aria-label="Informações legais">
    {documents.map(({ id, title }) => <Link key={id} to={`/legal/${id}`}>{title}</Link>)}
  </nav>
}

export function LegalAcceptanceFields({ termsAccepted, privacyAcknowledged, onTerms, onPrivacy }: {
  termsAccepted: boolean; privacyAcknowledged: boolean
  onTerms: (value: boolean) => void; onPrivacy: (value: boolean) => void
}) {
  return <fieldset className="legal-acceptance">
    <legend>Documentos legais</legend>
    <label><input type="checkbox" checked={termsAccepted} onChange={(e) => onTerms(e.target.checked)} required />
      <span>Li e aceito os <Link to="/legal/termos" target="_blank" rel="noopener">Termos de Uso (abre em nova aba)</Link>.</span></label>
    <label><input type="checkbox" checked={privacyAcknowledged} onChange={(e) => onPrivacy(e.target.checked)} required />
      <span>Li a <Link to="/legal/privacidade" target="_blank" rel="noopener">Política de Privacidade (abre em nova aba)</Link>.</span></label>
  </fieldset>
}

export function LegalAcceptancePage({ onAccepted }: { onAccepted: () => void }) {
  const [termsAccepted, setTerms] = useState(false)
  const [privacyAcknowledged, setPrivacy] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!termsAccepted || !privacyAcknowledged || pending) return
    setPending(true)
    try {
      await authRequest('/legal/accept', 'POST', { termsAccepted, privacyAcknowledged, termsVersion: legalVersion, privacyVersion: legalVersion })
      onAccepted()
    } catch (reason) { setError(authError(reason)) } finally { setPending(false) }
  }
  return <main className="legal-page"><h1>Atualização dos documentos legais</h1>
    <p>Leia os documentos para continuar usando o Ofício.</p>
    <form onSubmit={submit}>
      <LegalAcceptanceFields {...{ termsAccepted, privacyAcknowledged }} onTerms={setTerms} onPrivacy={setPrivacy} />
      {error && <p role="alert">{error}</p>}
      <button className="catalog-primary" disabled={pending}>{pending ? 'Salvando…' : 'Aceitar e continuar'}</button>
    </form>
  </main>
}

function CompanyDetails() {
  return <section><h2>Responsável pelo Ofício</h2>
    <dl><dt>Nome empresarial ou responsável</dt><dd>{company.name || 'A informar antes da publicação'}</dd>
      <dt>CPF ou CNPJ, quando aplicável</dt><dd>{company.registration || 'A informar antes da publicação'}</dd>
      <dt>Endereço de contato</dt><dd>{company.address || 'A informar antes da publicação'}</dd>
      <dt>Contato de privacidade e suporte</dt><dd>{company.contact
        ? <a href={`mailto:${company.contact}`}>{company.contact}</a> : 'A informar antes da publicação'}</dd></dl>
  </section>
}

function Privacy() {
  return <>
    <p>Esta política explica como o Ofício trata dados de quem utiliza a plataforma e de clientes cadastrados pelos negócios.</p>
    <h2>Dados e finalidades</h2>
    <p>Coletamos nome e e-mail da conta, senha protegida por hash, dados do negócio e endereço para autenticar, configurar o serviço e calcular entregas. Telefone, e-mail comercial e logo são opcionais. O negócio pode cadastrar nome, contato, endereço de entrega, itens, valores e informações de pagamento dos seus clientes para organizar encomendas. Evite inserir dados sensíveis nas anotações.</p>
    <h2>Responsabilidades e bases legais</h2>
    <p>O Ofício administra os dados de acesso e segurança da plataforma. O negócio decide quais dados de seus clientes cadastrar e deve informar seus clientes e definir a base legal adequada. O tratamento pode ser necessário para executar contratos, cumprir obrigações legais ou proteger a segurança, conforme a finalidade e a legislação aplicável.</p>
    <h2>Serviços externos</h2>
    <p>O envio de logos utiliza Cloudinary quando habilitado. A BrasilAPI recebe CEPs para consultar endereços. Para calcular fretes, o servidor pode consultar AwesomeAPI ou BrasilAPI e enviar coordenadas ao serviço de rotas configurado. O envio de e-mails e notificações depende dos serviços configurados pelo operador. Os provedores podem tratar dados no exterior, conforme os contratos e as salvaguardas aplicáveis.</p>
    <h2>Guarda e segurança</h2>
    <p>Os dados são mantidos enquanto necessários à prestação do serviço e às obrigações legais aplicáveis. Senhas são armazenadas como hash e o acesso utiliza sessões protegidas. Ao encerrar a conta, solicite informações sobre exclusão e retenção pelo canal abaixo.</p>
    <h2>Seus direitos</h2>
    <p>Você pode solicitar confirmação, acesso, correção, informações sobre compartilhamento e, quando cabível, exclusão, portabilidade, oposição ou revogação de consentimento. Para dados de clientes de um negócio, procure também o próprio negócio. Podemos solicitar verificação proporcional da identidade.</p>
    <p>Consulte a <Link to="/legal/cookies">Política de Cookies</Link> para conhecer o armazenamento no navegador.</p>
  </>
}

function Terms() {
  return <>
    <p>Estes termos regulam o uso do Ofício para organizar clientes, catálogo, orçamentos e encomendas.</p>
    <h2>Conta e uso</h2>
    <p>Informe dados corretos, proteja seu acesso e utilize a plataforma de forma lícita. Você deve ter autorização para cadastrar dados de clientes e enviar imagens. Não compartilhe credenciais nem tente acessar dados de outros negócios.</p>
    <h2>Orçamentos e pagamentos</h2>
    <p>O negócio é responsável por conferir preços, prazos, entregas e informações antes de compartilhar um orçamento. O registro de pagamento no Ofício não comprova por si só a liquidação financeira.</p>
    <h2>Conteúdo e disponibilidade</h2>
    <p>Os direitos sobre as marcas e imagens permanecem com seus titulares. A plataforma pode sofrer interrupções por manutenção ou falhas externas. Informe problemas pelo canal de suporte.</p>
    <h2>Alterações e direitos</h2>
    <p>Novas versões dos termos serão apresentadas para aceite quando aplicável. Estes termos preservam os direitos assegurados pela legislação brasileira, inclusive os direitos do consumidor quando aplicáveis.</p>
  </>
}

function Cookies() {
  return <>
    <p>O Ofício utiliza cookies e armazenamento local para funções necessárias ao funcionamento do aplicativo.</p>
    <h2>O que é utilizado</h2>
    <p>Cookies de sessão e de proteção contra requisições indevidas permitem autenticar e proteger operações. Ao escolher manter a sessão, um cookie adicional permite restaurá-la. O navegador pode guardar o e-mail lembrado, rascunhos temporários e preferências do tutorial. O aplicativo instalável também mantém arquivos em cache para funcionar.</p>
    <h2>Escolhas</h2>
    <p>Você pode desmarcar a opção de manter sessão no login e apagar dados do site nas configurações do navegador. Isso pode encerrar sua sessão e apagar rascunhos locais. Notificações dependem de permissão do navegador e podem ser desativadas nas configurações.</p>
    <h2>Analytics e publicidade</h2>
    <p>Esta versão não inclui ferramentas de analytics ou cookies de publicidade no código do aplicativo. Se forem adicionadas tecnologias opcionais, esta política e as opções de escolha deverão ser atualizadas antes da ativação.</p>
  </>
}

export function LegalDocument() {
  const { document } = useParams()
  const entry = documents.find(({ id }) => id === document)
  if (!entry) return <main className="legal-page"><h1>Documento não encontrado</h1><Link to="/">Voltar ao início</Link></main>
  return <main className="legal-page">
    <Link to="/welcome/1">Voltar ao início</Link>
    <h1>{entry.title}</h1><p>Versão de {version}</p>
    {entry.id === 'privacidade' ? <Privacy /> : entry.id === 'termos' ? <Terms /> : <Cookies />}
    <CompanyDetails /><LegalLinks />
  </main>
}
