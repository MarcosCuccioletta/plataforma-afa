import type { CSSProperties } from 'react'
import { NavLink } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'

const navLinks = [
  { to: '/', label: 'Selección Mayor', exact: true },
  { to: '/analisis-colectivo', label: 'Análisis colectivo' },
  { to: '/juveniles', label: 'Juveniles' },
  { to: '/seguimiento', label: 'Seguimiento' },
  { to: '/estadisticas', label: 'Mundial 2026' },
  { to: '/comparacion', label: 'Comparaciones' },
  { to: '/formacion', label: 'Armado de equipos' },
]

// SVG fallback resembling the AFA logo (3 gold stars + AFA letters)
// Shown when /afa-logo.png is not yet in the public folder
function AFALogoSVG({ className, style }: { className?: string; style?: CSSProperties }) {
  const gold = '#C9A84C'
  return (
    <svg className={className} style={style} viewBox="0 0 60 72" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* 3 stars */}
      <text x="8"  y="14" fontSize="10" fill={gold} textAnchor="middle">★</text>
      <text x="30" y="10" fontSize="14" fill={gold} textAnchor="middle">★</text>
      <text x="52" y="14" fontSize="10" fill={gold} textAnchor="middle">★</text>
      {/* AFA text */}
      <text x="30" y="52" fontSize="26" fontWeight="bold" fontFamily="Georgia, serif" fill={gold} textAnchor="middle" letterSpacing="-1">AFA</text>
    </svg>
  )
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/80 dark:bg-apple-gray-900/80 backdrop-blur-apple border-b border-apple-gray-200/50 dark:border-apple-gray-800/50">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
            <img
              src="/afa-logo.png"
              alt="AFA"
              className="w-11 h-11 object-contain transition-opacity duration-200"
              onError={(e) => {
                const img = e.target as HTMLImageElement
                img.style.display = 'none'
                const svg = img.nextElementSibling as SVGElement | null
                if (svg) svg.style.display = 'block'
              }}
            />
            {/* SVG fallback — hidden by default via inline style, shown if PNG fails */}
            <AFALogoSVG className="w-11 h-11 absolute inset-0" style={{ display: 'none' }} />
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="font-bold text-apple-gray-800 dark:text-white text-base tracking-tight leading-none">
              AFA - Asociación del Fútbol Argentino
            </span>
            <span className="text-xs text-apple-gray-400 dark:text-apple-gray-500 leading-none mt-0.5">
              Plataforma de Scouting
            </span>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-apple-gray-100/50 dark:bg-apple-gray-800/50 rounded-lg p-1">
          {navLinks.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.exact}
              className={({ isActive }) =>
                `nav-link-apple ${isActive ? 'nav-link-apple-active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Mobile nav */}
        <nav className="md:hidden flex items-center gap-1 overflow-x-auto scrollbar-thin py-1 -mx-2 px-2">
          {navLinks.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.exact}
              className={({ isActive }) =>
                `whitespace-nowrap px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-brand-blue text-white'
                    : 'text-apple-gray-500 dark:text-apple-gray-400 hover:text-apple-gray-800 dark:hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Theme toggle */}
        <ThemeToggle />
      </div>
    </header>
  )
}
