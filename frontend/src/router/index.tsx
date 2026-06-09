import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import Ask from '../pages/Ask';
import Home from '../pages/Home';
import Login from '../pages/Login';
import Profile from '../pages/Profile';
import QuestionDetail from '../pages/QuestionDetail';
import Register from '../pages/Register';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'question/:id', element: <QuestionDetail /> },
      {
        path: 'ask',
        element: (
          <ProtectedRoute>
            <Ask />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        ),
      },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
