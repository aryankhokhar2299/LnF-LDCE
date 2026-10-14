import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ItemsProvider } from './context/ItemsContext';
import { NotificationProvider } from './context/NotificationContext';
import AppLayout from './layouts/AppLayout';
import ErrorBoundary from './components/ui/ErrorBoundary';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FeedPage from './pages/FeedPage';
import NewLostItemPage from './pages/NewLostItemPage';
import NewFoundItemPage from './pages/NewFoundItemPage';
import ItemDetailPage from './pages/ItemDetailPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import MyPostsPage from './pages/MyPostsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import NotFoundPage from './pages/NotFoundPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ItemsProvider>
          <NotificationProvider>
            <BrowserRouter>
              <ErrorBoundary>
                <Routes>
                <Route path="/" element={<AppLayout />}>
                  <Route index element={<HomePage />} />
                  <Route path="login" element={<LoginPage />} />
                  <Route path="register" element={<RegisterPage />} />
                  <Route path="feed" element={<FeedPage />} />
                  <Route path="lost/new" element={<NewLostItemPage />} />
                  <Route path="found/new" element={<NewFoundItemPage />} />
                  <Route path="item/:id" element={<ItemDetailPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="my-posts" element={<MyPostsPage />} />
                  <Route path="leaderboard" element={<LeaderboardPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </ErrorBoundary>
          </BrowserRouter>
        </NotificationProvider>
      </ItemsProvider>
    </AuthProvider>
  </ToastProvider>
);
}

export default App;
