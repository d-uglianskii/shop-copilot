import { createBrowserRouter } from 'react-router-dom'
import { HomePage }      from '@/pages/home'
import { ResultsPage }   from '@/pages/results'
import { ProfilePage }   from '@/pages/profile'
import { TrendingPage }  from '@/pages/trending'
import { RecurringPage } from '@/pages/recurring'
import { CartPage }      from '@/pages/cart'

export const router = createBrowserRouter([
  { path: '/',          element: <HomePage /> },
  { path: '/results',   element: <ResultsPage /> },
  { path: '/profile',   element: <ProfilePage /> },
  { path: '/trending',  element: <TrendingPage /> },
  { path: '/recurring', element: <RecurringPage /> },
  { path: '/cart',      element: <CartPage /> },
])
