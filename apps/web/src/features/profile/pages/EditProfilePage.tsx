import { Link, useLocation } from 'react-router'
import { BusinessField, BusinessForm } from '../../business/components/BusinessForm'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { profileKey, sampleProfile } from '../profile-data'
import './edit-profile-page.css'

export default function EditProfilePage() {
  const { state } = useLocation()

  return (
    <CatalogSubpage title="Editar perfil" back="/profile" backState={state} className="edit-profile-page">
      <BusinessForm storageKey={profileKey} defaults={sampleProfile} action="Atualizar perfil" success="Perfil atualizado.">
        {(profile) => (
          <>
            <BusinessField label="E-mail pessoal" name="email" type="email" autoComplete="email" defaultValue={profile.email} required />
            <BusinessField label="Nome do usuário" name="name" autoComplete="name" defaultValue={profile.name} pattern=".*\S.*" required />
            <section className="edit-profile-password" aria-labelledby="edit-profile-password-title">
              <h2 id="edit-profile-password-title">Senha</h2>
              <div className="edit-profile-password-row">
                <div className="edit-profile-mask" aria-hidden="true">
                  <span>************</span>
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2 0h6V7a3 3 0 0 0-6 0zm3 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" /></svg>
                </div>
                <Link to="/password-recovery/email" state={{ profileEmail: profile.email, profileBackState: state }} className="catalog-primary edit-profile-password-link" aria-label="Alterar senha">
                  Alterar
                </Link>
              </div>
              <p>Para alterar sua senha, lhe enviaremos um código por e-mail</p>
            </section>
          </>
        )}
      </BusinessForm>
    </CatalogSubpage>
  )
}
