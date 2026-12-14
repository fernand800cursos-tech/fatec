import { Navigate, Route, Routes } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";
import WriterLayout from "./layouts/WriterLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import SetPassword from "./pages/SetPassword";
import MyAccount from "./pages/MyAccount";

import PublicArticles from "./pages/public/Articles";
import ArticleDetail from "./pages/public/ArticleDetail";
import PublicCourses from "./pages/public/Courses";
import PublicEvents from "./pages/public/Events";
import PublicGallery from "./pages/public/Gallery";
import { About, Contact } from "./pages/public/Institution";

import Dashboard from "./pages/admin/Dashboard";
import Categories from "./pages/admin/Categories";
import Writers from "./pages/admin/Writers";
import AdminArticles from "./pages/admin/Articles";
import AdminCourses from "./pages/admin/Courses";
import Registrations from "./pages/admin/Registrations";
import AttendanceReport from "./pages/admin/AttendanceReport";
import AdminEvents from "./pages/admin/Events";
import AdminGallery from "./pages/admin/Gallery";
import OrganizationSettings from "./pages/admin/OrganizationSettings";

import Profile from "./pages/writer/Profile";
import WriterArticles from "./pages/writer/Articles";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/galeria" element={<PublicGallery />} />
        <Route path="/articulos" element={<PublicArticles />} />
        <Route path="/articulos/:id" element={<ArticleDetail />} />
        <Route path="/cursos" element={<PublicCourses />} />
        <Route path="/eventos" element={<PublicEvents />} />
        <Route path="/acerca-de" element={<About />} />
        <Route path="/contacto" element={<Contact />} />

        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Navigate to="/login" replace />} />
        <Route path="/establecer-contrasena" element={<SetPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/mi-cuenta" element={<MyAccount />} />
        </Route>

        <Route element={<ProtectedRoute roles={["escritor"]} />}>
          <Route path="/escritor" element={<WriterLayout />}>
            <Route index element={<Navigate to="perfil" replace />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="articulos" element={<WriterArticles />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<ProtectedRoute roles={["administrador"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="categorias" element={<Categories />} />
          <Route path="escritores" element={<Writers />} />
          <Route path="articulos" element={<AdminArticles />} />
          <Route path="cursos" element={<AdminCourses />} />
          <Route path="inscripciones" element={<Registrations />} />
          <Route path="asistencia" element={<AttendanceReport />} />
          <Route path="eventos" element={<AdminEvents />} />
          <Route path="galeria" element={<AdminGallery />} />
          <Route path="informacion" element={<OrganizationSettings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}