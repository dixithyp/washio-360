import { AlertCircle } from 'lucide-react'

// Red message shown right under a form field. `id` lets the field point to it (aria-describedby).
export default function FieldError({ id, children }) {
  if (!children) return null
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm text-red-600" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}
