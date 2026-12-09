import { NavLink } from "react-router-dom";

export function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand-link">
          <span className="brand-badge">
            <i className="fa-solid fa-tag" />
          </span>
          <span>TrazaTex</span>
        </NavLink>

        <nav className="nav-links" aria-label="Navegación principal">
          <NavLink
            to="/operaciones"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            Operaciones
          </NavLink>
          <NavLink
            to="/historial"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            Historial
          </NavLink>
          <NavLink
            to="/clientes-prendas"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            Clientes y prendas
          </NavLink>
          <NavLink
            to="/reportes"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            Reportes
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
