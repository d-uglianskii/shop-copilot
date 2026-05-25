import { createBrowserRouter } from 'react-router-dom'
import { HomePage } from '@/pages/home'
import { ResultsPage } from '@/pages/results'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/results',
    element: <ResultsPage />,
  },
])
