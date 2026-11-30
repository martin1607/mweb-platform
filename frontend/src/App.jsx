import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Button, Eyebrow } from './components/ui';
import Auth from './pages/Auth';
import CourseDetail from './pages/CourseDetail';
import Home from './pages/Home';

function Soon({ title }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <Eyebrow>Próxima entrega</Eyebrow>
      <p className="mt-5 font-display text-6xl leading-none">{title}</p>
      <p className="mt-4 text-muted">Esta sección llega en la entrega 2 del frontend.</p>
      <Button as={Link} to="/" className="mt-8">
        Volver al inicio
      </Button>
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="font-display text-8xl leading-none">404</p>
      <p className="mt-4 text-muted">Esta página no existe.</p>
      <Button as={Link} to="/" className="mt-8">
        Volver al inicio
      </Button>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="cursos/:id" element={<CourseDetail />} />
        <Route path="entrar" element={<Auth mode="login" />} />
        <Route path="registro" element={<Auth mode="register" />} />
        <Route path="mis-cursos" element={<Soon title="Mi aprendizaje" />} />
        <Route path="verificar" element={<Soon title="Verificar certificado" />} />
        <Route path="instructor" element={<Soon title="Panel del instructor" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}