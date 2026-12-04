import React from 'react';
import { 
  LayoutDashboard, 
  FileSpreadsheet, 
  BookTemplate, 
  Globe, 
  Sparkles, 
  Layers,
  PenSquare
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, stats }) {
  const navItems = [
    {
      id: 'queue',
      name: 'Dashboard & Queue',
      icon: LayoutDashboard,
      badge: stats?.ready_to_schedule ? `${stats.ready_to_schedule} ready` : null
    },
    {
      id: 'manual',
      name: 'Manual Blog Creator',
      icon: PenSquare
    },
    {
      id: 'importer',
      name: 'Bulk Keyword Importer',
      icon: FileSpreadsheet
    },
    {
      id: 'templates',
      name: 'Blog Structure Templates',
      icon: BookTemplate
    },
    {
      id: 'wordpress',
      name: 'WordPress Sites & API Keys',
      icon: Globe
    }
  ];

  return (
    <aside className="w-72 bg-white border-r border-slate-200/80 flex flex-col shrink-0 h-screen sticky top-0 select-none">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#008080] to-teal-700 flex items-center justify-center text-white shadow-sm shrink-0">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-slate-900 tracking-tight text-base leading-none">wp-autoflow</h1>
            <span className="text-[10px] uppercase font-extrabold tracking-wider px-1.5 py-0.5 rounded-md bg-teal-50 text-[#008080] border border-teal-200/80 leading-none">
              PRO
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-1 truncate">WordPress AI SEO Engine</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3.5 flex-1 space-y-1 overflow-y-auto">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 pt-1 pb-2">
          Main Menu
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#008080]/10 text-[#006666] font-semibold border border-[#008080]/20 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#008080]' : 'text-slate-400'}`} />
                <span className="truncate whitespace-nowrap">{item.name}</span>
              </div>
              {item.badge && (
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#008080] text-white shadow-xs'
                    : 'bg-teal-100 text-[#006666]'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer System Status */}
      <div className="p-3.5 border-t border-slate-100 bg-slate-50/60">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-bold text-slate-800">AI Engine Active</span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/70">
              Online
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Automated SEO content generation &amp; WordPress REST scheduler active.
          </p>
        </div>
      </div>
    </aside>
  );
}
