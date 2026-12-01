import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { Button } from './components/ui';
import { useAuth } from './store/auth';
import Auth from './pages/Auth';
import Classroom from './pages/Classroom';
import CourseDetail from './pages/CourseDetail';
import CourseEditor from './pages/CourseEditor';
import Home from './pages/Home';
import Instructor from './pages/Instructor';
import MyLearning from './pages/MyLearning';
import Verify from './pages/Verify';

function Message({ title, text }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="font-display text-7xl leading-none">{title}</p>
      <p className="mt-4 text-muted">{text}</p>
      <Button as={Link} to="/" className="mt-8">
        Volver al inicio
      </Button>
    </div>
  );
}

function Protected({ staff = false, children }) {
  const user = useAuth((s) => s.user);
  const location = useLocation();
  if (!user) {
    return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (staff && user.role === 'alumno') {
    return <Message title="Acceso restringido" text="Esta sección es solo para instructores. Crea una cuenta de instructor para usarla." />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="cursos/:id" element={<CourseDetail />} />
        <Route path="entrar" element={<Auth mode="login" />} />
        <Route path="registro" element={<Auth mode="register" />} />
        <Route path="verificar" element={<Verify />} />
        <Route path="verificar/:code" element={<Verify />} />

        <Route path="mis-cursos" element={<Protected><MyLearning /></Protected>} />
        <Route path="aula/:courseId" element={<Protected><Classroom /></Protected>} />
        <Route path="instructor" element={<Protected staff><Instructor /></Protected>} />
        <Route path="instructor/cursos/:id" element={<Protected staff><CourseEditor /></Protected>} />

        <Route path="*" element={<Message title="404" text="Esta página no existe." />} />
      </Route>
    </Routes>
  );
}