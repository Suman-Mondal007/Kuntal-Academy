import { Route } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import StudentSignupPage from '../pages/StudentSignupPage';
import NotFoundPage from '../pages/NotFoundPage';

export const publicRoutes = (
  <>
    <Route path="/" element={<LandingPage />} />
    <Route path="/signup" element={<StudentSignupPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </>
);
