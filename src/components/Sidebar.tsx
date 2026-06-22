import {
  LayoutDashboard,
  PackagePlus,
  Wrench,
  Trash2,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onChangeTab: (tab: string) => void;
}

export function Sidebar({ activeTab, onChangeTab }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: '查询与统计', icon: LayoutDashboard },
    { id: 'inbound', label: '物料登记 (入库)', icon: PackagePlus },
    { id: 'process', label: '物料出库 (处理)', icon: Wrench },
    { id: 'scrap', label: '物料报废登记', icon: Trash2 },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full border-r border-slate-800">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white tracking-tight">
          不良仓处理系统
        </h1>
        <p className="text-xs text-slate-500 mt-1">Defective Material Mgmt</p>
      </div>
      <nav className="flex-1 py-4">
        <ul className="space-y-1 px-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => onChangeTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all active:scale-95 ${
                    isActive
                      ? 'bg-blue-600/10 text-blue-400'
                      : 'hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-blue-400' : 'text-slate-400'} />
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
        纯前端本地化存储版本
      </div>
    </aside>
  );
}
