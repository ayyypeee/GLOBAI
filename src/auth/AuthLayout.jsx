const svgProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function UserIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </svg>
  )
}

export function MailIcon() {
  return (
    <svg {...svgProps}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

export function LockIcon() {
  return (
    <svg {...svgProps}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

export function EyeIcon({ open }) {
  return (
    <svg {...svgProps}>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M3 3l18 18" />}
    </svg>
  )
}

export function AlertIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16.5v.01" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 2.8 2.8L16 9.5" />
    </svg>
  )
}

// Uses the existing logo from public/LOGO.png (also shared with Student/Teacher portals)
export function BrandMark({ size = 40 }) {
  return (
    <span className="au-logo" style={{ width: size, height: size }}>
      <img
        src="/LOGO.png"
        alt="Academiko"
        width={size * 0.64}
        height={size * 0.64}
        style={{ objectFit: 'contain' }}
      />
    </span>
  )
}

const DEFAULT_ROLES = ['Student', 'Teacher']

function StudentIcon() {
  return (
    <svg {...svgProps} width={16} height={16}>
      <path d="M22 10 12 5 2 10l10 5 10-5z" />
      <path d="M6 12v5c3 2 9 2 12 0v-5" />
    </svg>
  )
}

function TeacherIcon() {
  return (
    <svg {...svgProps} width={16} height={16}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  )
}

const ROLE_ICONS = {
  Student: <StudentIcon />,
  Teacher: <TeacherIcon />,
}

export function RoleToggle({ role, onChange, roles = DEFAULT_ROLES }) {
  return (
    <div
      className="au-roles"
      role="tablist"
      style={{ gridTemplateColumns: `repeat(${roles.length}, 1fr)` }}
    >
      {roles.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={role === item}
          className={role === item ? 'au-role active' : 'au-role'}
          onClick={() => onChange(item)}
        >
          <span className="au-role-icon">{ROLE_ICONS[item]}</span>
          <span>{item}</span>
        </button>
      ))}
    </div>
  )
}

export function AuthField({
  label,
  icon,
  type,
  value,
  placeholder,
  onChange,
  trailing,
  autoComplete,
}) {
  return (
    <div className="au-field">
      <label className="au-label">{label}</label>
      <div className="au-input-wrap">
        <span className="au-input-icon">{icon}</span>
        <input
          className="au-input"
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
        />
        {trailing && (
          <span className="au-input-trailing">{trailing}</span>
        )}
      </div>
    </div>
  )
}

const FEATURE_CARDS = [
  {
    title: 'Track grades with clarity',
    desc: 'Partial grades and trends, updated in real time.',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 7h8M8 11h8M8 15h5" />
      </svg>
    ),
  },
  {
    title: 'Stay on top of attendance',
    desc: 'Presence, late records, and rates at a glance.',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M8 2v4M16 2v4M3 10h18M9 15l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: 'Never miss a quiz',
    desc: 'Upcoming quizzes and reminders, organized.',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6M9 13h6M9 17h4" />
      </svg>
    ),
  },
]

function AuthLayout({ children }) {
  return (
    <div className="auth-portal au-shell">
      {/* Clean Minimalist White Backdrop with Royal Blue Corner Waves */}
      <div className="au-backdrop" aria-hidden="true">
        <svg className="au-wave au-wave-tr" viewBox="0 0 600 420" fill="none" preserveAspectRatio="none">
          <path
            d="M210 -20 C 310 130, 480 95, 620 270 L 620 -20 Z"
            fill="url(#au-wave-grad-tr)"
          />
          <path
            d="M150 -20 C 260 165, 450 120, 620 330"
            stroke="#93c5fd"
            strokeWidth="2"
            fill="none"
          />
          <defs>
            <linearGradient id="au-wave-grad-tr" x1="210" y1="0" x2="600" y2="270" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
        </svg>

        <svg className="au-wave au-wave-bl" viewBox="0 0 600 420" fill="none" preserveAspectRatio="none">
          <path
            d="M-20 150 C 120 325, 290 290, 390 440 L -20 440 Z"
            fill="url(#au-wave-grad-bl)"
          />
          <path
            d="M-20 90 C 150 300, 340 255, 450 440"
            stroke="#93c5fd"
            strokeWidth="2"
            fill="none"
          />
          <defs>
            <linearGradient id="au-wave-grad-bl" x1="0" y1="150" x2="390" y2="420" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Top-Left Brand Header */}
      <header className="au-topbar">
        <div className="au-brand">
          <BrandMark size={36} />
          <span>Academiko</span>
        </div>
      </header>

      {/* Centered Clean White Auth Card */}
      <main className="au-center">
        {children}
      </main>

      {/* Bottom 3-Column Feature Strip */}
      <section className="au-features" aria-label="Platform highlights">
        {FEATURE_CARDS.map((item) => (
          <div key={item.title} className="au-feat-card">
            <span className="au-feat-icon">{item.icon}</span>
            <div className="au-feat-copy">
              <strong>{item.title}</strong>
              <span>{item.desc}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Bottom-left copyright */}
      <footer className="au-copy">© Academiko · GLOBAI</footer>
    </div>
  )
}

export default AuthLayout