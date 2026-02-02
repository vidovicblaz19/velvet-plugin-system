import { Link } from '@tanstack/react-router'

export default function Header() {
  return (
    <header style={{ padding: '12px 20px', borderBottom: '1px solid #e0e0e0', background: '#fff' }}>
      <Link to="/" style={{ textDecoration: 'none', color: '#333', fontWeight: 600 }}>
        Headless Workbench
      </Link>
    </header>
  )
}
