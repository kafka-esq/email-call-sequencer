import React from 'react'
import { NavLink } from 'react-router-dom'
import { ListChecks, GitBranch, Users, Tag, Settings } from 'lucide-react'

const NAV = [
  { to: '/tasks',        label: 'Tasks',        Icon: ListChecks },
  { to: '/sequences',    label: 'Sequences',    Icon: GitBranch },
  { to: '/contacts',     label: 'Contacts',     Icon: Users },
  { to: '/placeholders', label: 'Placeholders', Icon: Tag },
  { to: '/settings',     label: 'Settings',     Icon: Settings },
]

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-gray-800 bg-gray-950/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-6 h-14">
          <span className="text-brand-400 font-bold tracking-tight text-lg select-none">
            Sequencer
          </span>
          <nav className="flex items-center gap-1">
            {NAV.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-900/50 text-brand-300'
                      : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'
                  }`
                }
              >
                <Icon size={15} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-gray-700 hidden md:block">
              All data stored locally in your browser
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}
