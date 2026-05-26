export {
  authActions,
  registerUser,
  loginUser,
  loadFavorites,
  toggleFavorite,
  removeFavorite,
  default as authReducer,
} from './model/authSlice'
export type { User, FavoriteItem } from './model/authSlice'
