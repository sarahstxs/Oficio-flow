import './oficio-theme.css'
import './oficio-accessibility.css'
import { isTutorial } from './features/tutorial/tutorial-mode'
import { SignupScope } from './features/auth/signup-draft'
import RequireSession from './features/auth/RequireSession'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { QuoteDraftLayout } from './features/quotes/quote-draft'
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router'
import LoginPage from './features/auth/pages/LoginPage'
import SignUpPreferencesPage from './features/auth/pages/SignUpPreferencesPage'
import SignUpCompletePage from './features/auth/pages/SignUpCompletePage'
import SignUpBusinessPage from './features/auth/pages/SignUpBusinessPage'
import SignUpBusinessAddressPage from './features/auth/pages/SignUpBusinessAddressPage'
import SignUpAccountPage from './features/auth/pages/SignUpAccountPage'
import ClientAddressesPage from './features/clients/pages/ClientAddressesPage'
import { rememberedEmail } from './features/auth/remembered-email'
import WelcomePage1 from './features/auth/pages/WelcomePage1'
import { LegalDocument } from './features/legal/LegalComponents'
import { SkipToContent } from './features/legal/SkipToContent'

const ClientsPage = React.lazy(() => import('./features/clients/pages/ClientsPage'))
const CreateClientPage = React.lazy(() => import('./features/clients/pages/CreateClientPage'))
const ClientNotesPage = React.lazy(() => import('./features/clients/pages/ClientNotesPage'))
const ClientOrdersPage = React.lazy(() => import('./features/clients/pages/ClientOrdersPage'))
const DashboardPage = React.lazy(() => import('./features/dashboard/pages/DashboardPage'))
const CalendarPage = React.lazy(() => import('./features/calendar/pages/CalendarPage'))
const ProfilePage = React.lazy(() => import('./features/profile/pages/ProfilePage'))
const EditProfilePage = React.lazy(() => import('./features/profile/pages/EditProfilePage'))
const CatalogPage = React.lazy(() => import('./features/catalog/pages/CatalogPage'))
const ProductsPage = React.lazy(() => import('./features/catalog/pages/ProductsPage'))
const EditProductPage = React.lazy(() => import('./features/catalog/pages/EditProductPage'))
const BusinessInformationPage = React.lazy(() => import('./features/business/pages/BusinessInformationPage'))
const BusinessAddressPage = React.lazy(() => import('./features/business/pages/BusinessAddressPage'))
const OrderStatusPage = React.lazy(() => import('./features/orders/pages/OrderStatusPage'))
const OrderItemDetailsPage = React.lazy(() => import('./features/orders/pages/OrderItemDetailsPage'))
const OrderItemsPage = React.lazy(() => import('./features/orders/pages/OrderItemsPage'))
const OrderDetailsPage = React.lazy(() => import('./features/orders/pages/OrderDetailsPage'))
const OrdersPage = React.lazy(() => import('./features/orders/pages/OrdersPage'))
const QuoteBuilderPage = React.lazy(() => import('./features/quotes/pages/QuoteBuilderPage'))
const FinalizeQuotePage = React.lazy(() => import('./features/quotes/pages/FinalizeQuotePage'))
const QuoteAddressPage = React.lazy(() => import('./features/quotes/pages/QuoteAddressPage'))
const QuoteDetailsPage = React.lazy(() => import('./features/quotes/pages/QuoteDetailsPage'))
const PasswordRecoveryCodePage = React.lazy(() => import('./features/auth/pages/PasswordRecoveryCodePage'))
const PasswordRecoveryEmailPage = React.lazy(() => import('./features/auth/pages/PasswordRecoveryEmailPage'))
const WelcomePage2 = React.lazy(() => import('./features/auth/pages/WelcomePage2'))
const WelcomePage3 = React.lazy(() => import('./features/auth/pages/WelcomePage3'))

const TutorialGuide = React.lazy(() => import('./features/tutorial/TutorialGuide'))

function appRoutes() {
  return (
      <>
      <SkipToContent />
      <React.Suspense fallback={<p role="status">Carregando página...</p>}>
      <Routes>
        <Route path="/legal/:document" element={<LegalDocument />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/password-recovery/email" element={<PasswordRecoveryEmailPage />} />
        <Route path="/password-recovery/code" element={<PasswordRecoveryCodePage />} />
        <Route path="/signup" element={<Navigate to="/signup/business" replace />} />
        <Route element={<SignupScope />}>
        <Route path="/signup/business" element={<SignUpBusinessPage />} />
        <Route path="/signup/account" element={<SignUpAccountPage />} />
        <Route path="/signup/preferences" element={<SignUpPreferencesPage />} />
        <Route path="/signup/business-address" element={<SignUpBusinessAddressPage />} />
        <Route path="/signup/complete" element={<SignUpCompletePage />} />
        </Route>
        <Route path="/welcome/1" element={<WelcomePage1 />} />
        <Route path="/welcome/2" element={<WelcomePage2 />} />
        <Route path="/welcome/3" element={<WelcomePage3 />} />
        <Route element={<RequireSession />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/edit" element={<EditProfilePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/catalog/products" element={<ProductsPage />} />
        <Route path="/catalog/products/:productId" element={<EditProductPage />} />
        <Route path="/catalog/business" element={<BusinessInformationPage />} />
        <Route path="/catalog/address" element={<BusinessAddressPage />} />
        <Route path="/clients" element={<ClientsPage />}>
          <Route path="new" element={<CreateClientPage />} />
          <Route path=":clientId/notes" element={<ClientNotesPage />} />
          <Route path=":clientId/orders" element={<ClientOrdersPage />} />
          <Route path=":clientId/edit" element={<CreateClientPage />} />
          <Route path=":clientId/addresses" element={<ClientAddressesPage />} />
        </Route>
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
        <Route path="/orders/:orderId/items" element={<OrderItemsPage />} />
        <Route path="/orders/:orderId/items/:itemId" element={<OrderItemDetailsPage />} />
        <Route path="/orders/:orderId/status" element={<OrderStatusPage />} />
        <Route path="/quotes" element={<QuoteDraftLayout />}>
          <Route path="new" element={<QuoteBuilderPage />} />
          <Route path="finalize" element={<FinalizeQuotePage />} />
          <Route path="address" element={<QuoteAddressPage />} />
          <Route path="details" element={<QuoteDetailsPage />} />
        </Route>
        </Route>
        <Route path="/" element={<Navigate to={rememberedEmail() ? '/dashboard' : '/welcome/1'} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </React.Suspense>
      </>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isTutorial ? (
      <MemoryRouter initialEntries={['/dashboard']}>
        <React.Suspense fallback={<p role="status">Carregando tutorial...</p>}>
          {appRoutes()}
          <TutorialGuide />
        </React.Suspense>
      </MemoryRouter>
    ) : <BrowserRouter>{appRoutes()}</BrowserRouter>}
  </React.StrictMode>,
)
