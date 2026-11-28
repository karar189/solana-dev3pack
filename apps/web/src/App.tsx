import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from './components/ui/Shell'
import { BrowserScreen } from './screens/Browser/BrowserScreen'
import { ConfidentialSendScreen } from './screens/ConfidentialSend/ConfidentialSendScreen'
import { DecoyUnlockScreen } from './screens/DecoyUnlock/DecoyUnlockScreen'
import { OnboardingScreen } from './screens/Onboarding/OnboardingScreen'
import { ReportScreen } from './screens/Report/ReportScreen'
import { SigningGuardScreen } from './screens/SigningGuard/SigningGuardScreen'
import { WalletHomeScreen } from './screens/WalletHome/WalletHomeScreen'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Navigate to="/onboarding" replace />} />
          <Route path="/onboarding" element={<OnboardingScreen />} />
          <Route path="/wallet" element={<WalletHomeScreen />} />
          <Route path="/browser" element={<BrowserScreen />} />
          <Route path="/report" element={<ReportScreen />} />
          <Route path="/signing" element={<SigningGuardScreen />} />
          <Route path="/confidential" element={<ConfidentialSendScreen />} />
          <Route path="/unlock" element={<DecoyUnlockScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
