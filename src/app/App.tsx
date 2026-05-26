import { RouterProvider } from 'react-router-dom'
import { StoreProvider } from './providers/StoreProvider'
import { AuthModal } from '@/widgets/auth-modal'
import { router } from './router/router'
import './styles/global.css'

function AppContent() {
  return (
    <>
      <RouterProvider router={router} />
      <AuthModal />
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  )
}
