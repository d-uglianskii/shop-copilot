import { RouterProvider } from 'react-router-dom'
import { StoreProvider } from './providers/StoreProvider'
import { router } from './router/router'
import './styles/global.css'

export default function App() {
  return (
    <StoreProvider>
      <RouterProvider router={router} />
    </StoreProvider>
  )
}
