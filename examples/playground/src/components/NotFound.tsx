import { Link } from '@tanstack/react-router'

export function NotFound() {
  return (
    <div style={{ padding: 20 }}>
      <h1>404 - Not Found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to="/">Go Home</Link>
    </div>
  )
}
