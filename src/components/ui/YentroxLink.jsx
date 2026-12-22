// Footer credit linking to the Yentrox website. The WHOLE text is the link,
// e.g. "Powered by Yentrox Technologies" or "© 2026 Yentrox Technologies".
export const YENTROX_URL = 'https://yentrox.com/'

export default function YentroxLink({ prefix = 'Powered by', className = '' }) {
  return (
    <a
      href={YENTROX_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`underline-offset-2 transition hover:underline ${className}`}
    >
      {prefix ? `${prefix} ` : ''}
      <span className="font-medium">Yentrox Technologies</span>
    </a>
  )
}
