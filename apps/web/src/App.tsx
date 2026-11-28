import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DeviceStage } from './components/ui/DeviceStage'
import { FlowShell } from './components/ui/FlowShell'
import { Shell } from './components/ui/Shell'
import { BrowserScreen } from './screens/Browser/BrowserScreen'
import { ConfidentialSendScreen } from './screens/ConfidentialSend/ConfidentialSendScreen'
import { DecoyUnlockScreen } from './screens/DecoyUnlock/DecoyUnlockScreen'
import { LandingScreen } from './screens/Landing/LandingScreen'
import { OnboardingScreen } from './screens/Onboarding/OnboardingScreen'
import { ReportScreen } from './screens/Report/ReportScreen'
import { SigningGuardScreen } from './screens/SigningGuard/SigningGuardScreen'
import { WalletHomeScreen } from './screens/WalletHome/WalletHomeScreen'

export default function App() {
  return (
    <BrowserRouter>
      <DeviceStage>
        <Routes>
          <Route index element={<LandingScreen />} />
          <Route element={<FlowShell />}>
            <Route path="/onboarding" element={<OnboardingScreen />} />
            <Route path="/unlock" element={<DecoyUnlockScreen />} />
          </Route>
          <Route element={<Shell />}>
            <Route path="/wallet" element={<WalletHomeScreen />} />
            <Route path="/browser" element={<BrowserScreen />} />
            <Route path="/report" element={<ReportScreen />} />
            <Route path="/signing" element={<SigningGuardScreen />} />
            <Route path="/confidential" element={<ConfidentialSendScreen />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </DeviceStage>
    </BrowserRouter>
  )
}
