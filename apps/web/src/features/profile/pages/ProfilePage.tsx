import { Link, useLocation } from 'react-router'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { readCatalogValue } from '../../catalog/components/catalog-storage'
import { readCreatedClients, sampleClients } from '../../clients/pages/client-directory'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { demoOrders } from '../../orders/pages/order-demo'
import { countSavedQuotes, profileBackPath, readProfile } from '../profile-data'
import './profile-page.css'

const demoBusiness = { name: 'Ofício Atêlie', phone: '(11) 96788-3677', email: 'Ofício.top@gmail.com.br', instagram: '@OfícioOficial' }
const demoAddress = 'Rua das Flores, 120 - Vila Jaguara, São Paulo - SP, 05116-000'

export default function ProfilePage() {
  const { state } = useLocation()
  const profile = readProfile()
  const business = readCatalogValue('oficio:business:information', demoBusiness)
  const address = readCatalogValue<{ street: string; number: string; district: string; city: string; state: string; zip: string } | null>('oficio:business:address', null)
  const totals = [
    { label: 'Orçamentos', total: countSavedQuotes() },
    { label: 'Pedidos', total: demoOrders.length },
    { label: 'Clientes', total: sampleClients.length + readCreatedClients().length },
  ]
  const info = [
    ['Nome do negócio:', business.name],
    ['Telefone do negócio:', business.phone],
    ['E-mail comercial:', business.email],
    ['Instagram:', business.instagram],
    ['Endereço:', address ? `${address.street}, ${address.number} - ${address.district}, ${address.city} - ${address.state}, ${address.zip}` : demoAddress],
  ]

  return (
    <CatalogSubpage title="Perfil" back={profileBackPath(state?.from)} className="profile-page">
      <section className="profile-identity" aria-label="Identificação do usuário">
        <div className="profile-avatar"><InitialIcon name="profile" /></div>
        <h2>{profile.name}</h2>
        <p>{profile.email}</p>
      </section>
      <dl className="profile-totals">
        {totals.map(({ label, total }) => (
          <div key={label}><dt>{label}</dt><dd>{total}</dd></div>
        ))}
      </dl>
      <section className="profile-business" aria-labelledby="profile-business-title">
        <h2 id="profile-business-title">Informações gerais</h2>
        <dl>
          {info.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
        </dl>
      </section>
      <div className="profile-footer">
        <Link to="/profile/edit" state={state} className="catalog-primary profile-edit-link">Editar perfil</Link>
      </div>
    </CatalogSubpage>
  )
}
