import { NavLink } from "react-router-dom";

type SidebarProps = {
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
};

const navItems = [
  { to: "/operaciones", label: "Operaciones", icon: "fa-solid fa-clipboard-list" },
  { to: "/historial", label: "Historial", icon: "fa-solid fa-clock-rotate-left" },
  {
    to: "/clientes-prendas",
    label: "Clientes y prendas",
    icon: "fa-solid fa-shirt",
  },
  { to: "/reportes", label: "Reportes", icon: "fa-solid fa-chart-column" },
];

export function Sidebar({ open, onToggle, onNavigate }: SidebarProps) {
  return (
    <aside className={`sidebar ${open ? "is-open" : "is-collapsed"}`}>
      <div className="sidebar-top">
        <NavLink to="/" className="brand-link" title="TrazaTex">
          <span className="brand-badge">
            <i className="fa-solid fa-tag" />
          </span>
          {open && <span className="brand-text">TrazaTex</span>}
        </NavLink>

        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggle}
          aria-label={open ? "Cerrar menú lateral" : "Abrir menú lateral"}
          aria-expanded={open}
          title={open ? "Cerrar menú" : "Abrir menú"}
        >
          <i className={`fa-solid ${open ? "fa-angles-left" : "fa-bars"}`} />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Navegación principal">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={item.label}
            onClick={onNavigate}
            className={({ isActive }) =>
              `sidebar-item ${isActive ? "active" : ""}`
            }
          >
            <span className="sidebar-icon">
              <i className={item.icon} aria-hidden="true" />
            </span>
            {open && <span className="sidebar-label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        {open && <span className="sidebar-foot-text">Trazabilidad RFID</span>}
      </div>
    </aside>
  );
}
