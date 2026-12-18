import './oficio-theme.css'
import { SignupScope } from './features/auth/signup-draft'
import RequireSession from './features/auth/RequireSession'
import React from 'react'
import ReactDOM from 'react-dom/client'
import ClientsPage from './features/clients/pages/ClientsPage'
import CreateClientPage from './features/clients/pages/CreateClientPage'
import ClientNotesPage from './features/clients/pages/ClientNotesPage'
import ClientOrdersPage from './features/clients/pages/ClientOrdersPage'
import DashboardPage from './features/dashboard/pages/DashboardPage'
import CalendarPage from './features/calendar/pages/CalendarPage'
import ProfilePage from './features/profile/pages/ProfilePage'
import EditProfilePage from './features/profile/pages/EditProfilePage'
import CatalogPage from './features/catalog/pages/CatalogPage'
import ProductsPage from './features/catalog/pages/ProductsPage'
import EditProductPage from './features/catalog/pages/EditProductPage'
import BusinessInformationPage from './features/business/pages/BusinessInformationPage'
import BusinessAddressPage from './features/business/pages/BusinessAddressPage'
import OrderStatusPage from './features/orders/pages/OrderStatusPage'
import OrderItemDetailsPage from './features/orders/pages/OrderItemDetailsPage'
import OrderItemsPage from './features/orders/pages/OrderItemsPage'
import OrderDetailsPage from './features/orders/pages/OrderDetailsPage'
import OrdersPage from './features/orders/pages/OrdersPage'
import { QuoteDraftLayout } from './features/quotes/quote-draft'
import QuoteBuilderPage from './features/quotes/pages/QuoteBuilderPage'
import FinalizeQuotePage from './features/quotes/pages/FinalizeQuotePage'
import QuoteAddressPage from './features/quotes/pages/QuoteAddressPage'
import QuoteDetailsPage from './features/quotes/pages/QuoteDetailsPage'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import LoginPage from './features/auth/pages/LoginPage'
import ClientAddressesPage from './features/clients/pages/ClientAddressesPage'
import PasswordRecoveryCodePage from './features/auth/pages/PasswordRecoveryCodePage'
import PasswordRecoveryEmailPage from './features/auth/pages/PasswordRecoveryEmailPage'
import SignUpAccountPage from './features/auth/pages/SignUpAccountPage'
import SignUpBusinessAddressPage from './features/auth/pages/SignUpBusinessAddressPage'
import SignUpBusinessPage from './features/auth/pages/SignUpBusinessPage'
import SignUpCompletePage from './features/auth/pages/SignUpCompletePage'
import SignUpPreferencesPage from './features/auth/pages/SignUpPreferencesPage'
import WelcomePage1 from './features/auth/pages/WelcomePage1'
import WelcomePage2 from './features/auth/pages/WelcomePage2'
import WelcomePage3 from './features/auth/pages/WelcomePage3'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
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
        <Route path="*" element={<Navigate to="/welcome/1" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
