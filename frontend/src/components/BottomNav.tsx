import { DollarSign, Gamepad2, Trophy } from 'lucide-react'
import Link from 'next/link'

const tabs = [
    {
        label: 'Game',
        href: '/',
        icon: Gamepad2,
    },
    {
        label: 'Earnings',
        href: '/earnings',
        icon: DollarSign,
    },
    {
        label: 'Leaders',
        href: '/leaders',
        icon: Trophy,
    },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-gray-200 z-50 shadow-lg">
      <div className="flex justify-around items-center py-2">
        {tabs.map((tab) => (
          <Link key={tab.href} href={tab.href} className="flex flex-col items-center gap-1">
            <tab.icon className="w-5 h-5" />
            <span className="text-xs font-medium">{tab.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
