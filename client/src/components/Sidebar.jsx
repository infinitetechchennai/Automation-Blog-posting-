import React from 'react';
import { 
  LayoutDashboard, 
  FileSpreadsheet, 
  BookTemplate, 
  Globe, 
  Sparkles, 
  Layers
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
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 h-screen sticky top-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shadow-sm">
          <Layers className="w-5 h-5 text-teal-600" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="font-bold text-slate-900 tracking-tight text-lg">wp-autoflow</h1>
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">
              PRO
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">WordPress AI SEO Engine</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-4 flex-1 space-y-1.5 overflow-y-auto">
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
          Main Menu
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-600 text-white shadow-xs">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer System Status */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-slate-800">Gemini 2.5 Flash</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Automated SEO content generation & WordPress REST scheduler active.
          </p>
        </div>
      </div>
    </aside>
  );
}
