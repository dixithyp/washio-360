import { Link } from 'react-router-dom'
import { ArrowRight, QrCode, Store } from 'lucide-react'
import Logo from '../components/ui/Logo'
import YentroxLink from '../components/ui/YentroxLink'

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-navy-900">
      <div className="absolute -top-40 -right-40 h-[32rem] w-[32rem] rounded-full bg-brand-600/20 blur-3xl" />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
        <Logo dark />
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-blue-200">
            <QrCode className="h-4 w-4" /> QR-based car wash management
          </span>
          <h1 className="mt-6 text-[clamp(2rem,8vw,3.75rem)] leading-tight font-extrabold tracking-tight text-white">
            Scan. Wash. <span className="text-brand-500">Shine.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-blue-200">
            Customers scan your shop's QR code and register in seconds. No app, no account.
          </p>
          <div className="mt-10 w-full max-w-sm">
            <Link to="/login" className="group card flex items-center gap-4 p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
              <Store className="h-8 w-8 text-brand-600" />
              <div className="flex-1">
                <p className="font-semibold text-navy-900">Login</p>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
        <p className="pb-2 text-center text-xs text-blue-200/60"><YentroxLink className="hover:text-white" /></p>
      </div>
    </div>
  )
}
