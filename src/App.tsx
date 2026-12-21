import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/Layout'
import Activity from './pages/Activity'
import AddSubscription from './pages/AddSubscription'
import ChangePlan from './pages/ChangePlan'
import Checkin from './pages/Checkin'
import Components from './pages/Components'
import Dashboard from './pages/Dashboard'
import DealDetail from './pages/DealDetail'
import Deals from './pages/Deals'
import Details from './pages/Details'
import Done from './pages/Done'
import Help from './pages/Help'
import NotFound from './pages/NotFound'
import { BankSignIn, Connect, Reminders as TurnOnReminders, Review, Scanning } from './pages/Onboarding'
import PriceAlert from './pages/PriceAlert'
import Reminders from './pages/Reminders'
import Settings from './pages/Settings'
import { SignIn, SignUp, Welcome } from './pages/Auth'
import Subscriptions from './pages/Subscriptions'
import { useStore } from './store'

function RequireApp({ children }: { children: ReactNode }) {
  const { session } = useStore()
  if (!session.signedIn) return <Navigate to="/welcome" replace />
  if (!session.onboarded) return <Navigate to="/onboarding/connect" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/onboarding/reminders" element={<TurnOnReminders />} />
      <Route path="/onboarding/connect" element={<Connect />} />
      <Route path="/onboarding/bank" element={<BankSignIn />} />
      <Route path="/onboarding/scanning" element={<Scanning />} />
      <Route path="/onboarding/review" element={<Review />} />
      <Route path="/components" element={<Components />} />
      <Route
        element={
          <RequireApp>
            <AppLayout />
          </RequireApp>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="subscriptions/add" element={<AddSubscription />} />
        <Route path="subscriptions/:id" element={<Details />} />
        <Route path="subscriptions/:id/edit" element={<AddSubscription />} />
        <Route path="subscriptions/:id/plan" element={<ChangePlan />} />
        <Route path="subscriptions/:id/help" element={<Help />} />
        <Route path="subscriptions/:id/done/:action" element={<Done />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="alerts/price/:id" element={<PriceAlert />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="activity" element={<Activity />} />
        <Route path="deals" element={<Deals />} />
        <Route path="deals/:id" element={<DealDetail />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
