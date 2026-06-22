import React, { useState, useMemo } from 'react';
import { Download, Search, Package, CheckCircle2, Clock, Trash2, ArrowUpDown } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { exportToExcel } from '../utils/export';

export function Dashboard() {
  const { materials, transactions } = useInventory();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [reasonFilter, setReasonFilter] = useState('');
  const [reworkFilter, setReworkFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  const stats = useMemo(() => {
    let totalInventory = 0;
    let unprocessedQty = 0;
    let scrappedQty = 0;

    materials.forEach(m => {
      totalInventory += m.quantity;
      unprocessedQty += m.remainingQty;
    });

    transactions.forEach(t => {
      if (t.type === 'SCRAP' || t.method === '报废') {
        scrappedQty += t.quantity;
      }
    });

    return {
      totalInventory,
      unprocessedQty,
      processedQty: totalInventory - unprocessedQty,
      scrappedQty,
    };
  }, [materials, transactions]);

  // Compute Rework Meeting status per material
  const materialReworkStatus = useMemo(() => {
    const map = new Map<string, boolean>();
    transactions.forEach(t => {
      if (t.type === 'PROCESS' && t.isReworkMeetingDone) {
        map.set(t.materialId, true);
      }
    });
    return map;
  }, [transactions]);

  // Data for Pie Chart (Processing Methods)
  const methodData = useMemo(() => {
    let rework = 0;
    let scrap = 0;
    let ret = 0;
    transactions.forEach(t => {
      if (t.type === 'PROCESS') {
        if (t.method === '返工') rework += t.quantity;
        else if (t.method === '报废') scrap += t.quantity;
        else if (t.method === '退货') ret += t.quantity;
      } else if (t.type === 'SCRAP') {
        scrap += t.quantity;
      }
    });
    
    return [
      { name: '返工', value: rework, color: '#3b82f6' },
      { name: '报废', value: scrap, color: '#ef4444' },
      { name: '退货', value: ret, color: '#f59e0b' }
    ].filter(d => d.value > 0);
  }, [transactions]);

  // Data for Bar Chart: Last 7 days inbound trend
  const trendData = useMemo(() => {
    const dataMap: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dataMap[dateStr] = 0;
    }

    materials.forEach(m => {
      if (dataMap[m.inboundDate] !== undefined) {
        dataMap[m.inboundDate] += m.quantity;
      }
    });

    return Object.entries(dataMap).map(([date, qty]) => ({ date, qty }));
  }, [materials]);

  const filteredMaterials = useMemo(() => {
    let filtered = materials.filter(m => {
      const matchSearch = m.materialNo.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          m.materialName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchReason = reasonFilter ? m.defectReason.toLowerCase().includes(reasonFilter.toLowerCase()) : true;
      const matchStart = startDate ? m.inboundDate >= startDate : true;
      const matchEnd = endDate ? m.inboundDate <= endDate : true;
      
      let matchRework = true;
      if (reworkFilter) {
        const hasMeeting = materialReworkStatus.get(m.id) || false;
        if (reworkFilter === 'true') matchRework = hasMeeting;
        if (reworkFilter === 'false') matchRework = !hasMeeting;
      }

      return matchSearch && matchReason && matchStart && matchEnd && matchRework;
    });

    if (sortConfig !== null) {
      filtered.sort((a: any, b: any) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    } else {
      // default sort descending over created timestamp
      filtered.sort((a, b) => b.createdAt - a.createdAt);
    }
    
    return filtered;
  }, [materials, searchTerm, reasonFilter, startDate, endDate, sortConfig]);

  const uniqueReasons = Array.from(new Set(materials.map(m => m.defectReason)));

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleExportExcel = () => {
    if (filteredMaterials.length === 0) return;
    
    const headers = ['物料编号', '物料名称', '物料属性', '来料厂商', '不良原因', '入库日期', '总入库数', '待处理数', '重工会议', '责任人'];
    const rows = filteredMaterials.map(m => [
      m.materialNo,
      m.materialName,
      m.attribute || '-',
      m.vendor || '-',
      m.defectReason,
      m.inboundDate,
      m.quantity,
      m.remainingQty,
      materialReworkStatus.get(m.id) ? '是' : '否',
      m.responsiblePerson
    ]);
    
    exportToExcel(rows, headers, `不良仓物料统计_${new Date().toISOString().split('T')[0]}`);
  };

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard icon={Package} label="总入库量" value={stats.totalInventory} color="text-blue-600" bg="bg-blue-50" />
        <StatCard icon={Clock} label="待处理量" value={stats.unprocessedQty} color="text-amber-600" bg="bg-amber-50" />
        <StatCard icon={CheckCircle2} label="已处理量" value={stats.processedQty} color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={Trash2} label="报废总量" value={stats.scrappedQty} color="text-red-600" bg="bg-red-50" />
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Processing Method Pie Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-800 mb-4">处理方式比例</h3>
          <div className="h-64">
            {methodData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={methodData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {methodData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">暂无处理数据</div>
            )}
          </div>
        </div>

        {/* Last 7 Days Inbound Bar Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-800 mb-4">近7天入库趋势</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{fontSize: 12, fill: '#64748B'}} tickLine={false} axisLine={false} />
                <YAxis tick={{fontSize: 12, fill: '#64748B'}} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{fill: '#F8FAFC'}} contentStyle={{borderRadius: '8px', border: '1px solid #E2E8F0'}} />
                <Bar dataKey="qty" fill="#6366f1" radius={[4, 4, 0, 0]} name="入库数量" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        
        {/* Filters Top Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap gap-4 items-end justify-between bg-slate-50 rounded-t-xl">
          <div className="flex gap-4 flex-wrap">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">搜索 (编号/名称)</label>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="搜索物料..."
                  className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-48"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">不良原因</label>
              <select
                value={reasonFilter}
                onChange={e => setReasonFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-40"
              >
                <option value="">全部原因</option>
                {uniqueReasons.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">重工会议</label>
              <select
                value={reworkFilter}
                onChange={e => setReworkFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-32"
              >
                <option value="">全部</option>
                <option value="true">已开会</option>
                <option value="false">未开会</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">日期范围</label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-36"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-36"
                />
              </div>
            </div>
          </div>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 active:scale-95 transition-all"
          >
            <Download size={16} />
            导出Excel
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-medium">物料编号</th>
                <th className="px-6 py-4 font-medium">物料名称</th>
                <th className="px-6 py-4 font-medium">物料属性/厂商</th>
                <th className="px-6 py-4 font-medium">不良原因</th>
                <th className="px-6 py-4 font-medium cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('inboundDate')}>
                  <div className="flex items-center gap-2">
                    入库日期
                    <ArrowUpDown size={14} className="text-slate-400" />
                  </div>
                </th>
                <th className="px-6 py-4 font-medium cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('quantity')}>
                  <div className="flex items-center gap-2">
                    总入库数
                    <ArrowUpDown size={14} className="text-slate-400" />
                  </div>
                </th>
                <th className="px-6 py-4 font-medium cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('remainingQty')}>
                  <div className="flex items-center gap-2">
                    待处理数
                    <ArrowUpDown size={14} className="text-slate-400" />
                  </div>
                </th>
                <th className="px-6 py-4 font-medium">重工会议</th>
                <th className="px-6 py-4 font-medium">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMaterials.map(m => (
                <tr key={m.id} className="hover:bg-slate-50 transition-colors bg-white text-sm text-slate-700">
                  <td className="px-6 py-4 font-medium text-slate-900">{m.materialNo}</td>
                  <td className="px-6 py-4">{m.materialName}</td>
                  <td className="px-6 py-4">
                    <div className="text-xs font-semibold text-slate-700">{m.attribute || '-'}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{m.vendor || '-'}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{m.defectReason}</td>
                  <td className="px-6 py-4 text-slate-500">{m.inboundDate}</td>
                  <td className="px-6 py-4">{m.quantity}</td>
                  <td className="px-6 py-4 font-medium text-amber-600">{m.remainingQty}</td>
                  <td className="px-6 py-4">
                    {materialReworkStatus.get(m.id) ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                        已开会
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-500">
                        未开会
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {m.remainingQty === 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
                        已完成
                      </span>
                    ) : m.remainingQty < m.quantity ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        处理中
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-800">
                        待处理
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              
              {filteredMaterials.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-500">
                    没有找到符合条件的记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, bg }: { icon: any, label: string, value: number, color: string, bg: string }) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${bg} ${color}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
      </div>
    </div>
  );
}
