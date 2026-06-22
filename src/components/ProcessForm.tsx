import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Download } from 'lucide-react';
import { exportToExcel } from '../utils/export';

export function ProcessForm() {
  const { materials, addTransaction, showToast, transactions } = useInventory();
  
  // Only show materials that have remaining quantity to process
  const pendingMaterials = materials.filter(m => m.remainingQty > 0);

  const [formData, setFormData] = useState<{
    materialId: string;
    date: string;
    method: '返工' | '报废' | '退货';
    quantity: string;
    isReworkMeetingDone: boolean;
    isReworkMeetingRecordDone: boolean;
    responsibleVendor: string;
    isAbnormalHoursReported: boolean;
  }>({
    materialId: '',
    date: new Date().toISOString().split('T')[0],
    method: '返工',
    quantity: '',
    isReworkMeetingDone: false,
    isReworkMeetingRecordDone: false,
    responsibleVendor: '',
    isAbnormalHoursReported: false,
  });

  const selectedMaterial = materials.find(m => m.id === formData.materialId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial) return;

    const qty = parseInt(formData.quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      showToast('数量必须大于0', 'error');
      return;
    }

    if (qty > selectedMaterial.remainingQty) {
      showToast(`处理数量不能超过可用库存 (${selectedMaterial.remainingQty})`, 'error');
      return;
    }

    addTransaction({
      materialId: formData.materialId,
      type: 'PROCESS',
      date: formData.date,
      quantity: qty,
      method: formData.method,
      isReworkMeetingDone: formData.isReworkMeetingDone,
      isReworkMeetingRecordDone: formData.isReworkMeetingDone ? formData.isReworkMeetingRecordDone : false,
      responsibleVendor: formData.isReworkMeetingDone ? formData.responsibleVendor : '',
      isAbnormalHoursReported: formData.isAbnormalHoursReported,
    }, formData.materialId, qty);
    
    setFormData(prev => ({
      ...prev,
      materialId: '',
      quantity: '',
      isReworkMeetingDone: false,
      isReworkMeetingRecordDone: false,
      responsibleVendor: '',
      isAbnormalHoursReported: false,
    }));
  };

  const handleExport = () => {
    const processData = transactions.filter(t => t.type === 'PROCESS').map(t => {
      const m = materials.find(mat => mat.id === t.materialId);
      return [
        m?.materialNo || '-',
        m?.materialName || '-',
        t.date,
        t.method || '-',
        t.quantity,
        t.isReworkMeetingDone ? '是' : '否',
        t.isReworkMeetingDone ? (t.isReworkMeetingRecordDone ? '是' : '否') : '-',
        t.isReworkMeetingDone ? (t.responsibleVendor || '-') : '-',
        t.isAbnormalHoursReported ? '是' : '否',
      ];
    });

    if (processData.length === 0) {
      showToast('没有出库(处理)数据可导出', 'error');
      return;
    }

    exportToExcel(
      processData,
      ['物料编号', '物料名称', '出库日期', '处理方式', '处理数量', '是否重工会议', '是否有重工会议记录', '责任厂商', '是否异常工时反馈'],
      `物料出库处理记录_${new Date().toISOString().split('T')[0]}`
    );
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200">
      <div className="mb-8 border-b border-slate-100 pb-4 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">物料出库 (处理)</h2>
          <p className="text-sm text-slate-500 mt-1">处理不良仓内待解决的物料。</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 active:scale-95 transition-all"
        >
          <Download size={16} />
          导出Excel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            选择待处理物料 <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={formData.materialId}
            onChange={e => setFormData({ ...formData, materialId: e.target.value })}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
          >
            <option value="">-- 请选择物料 --</option>
            {pendingMaterials.map(m => (
              <option key={m.id} value={m.id}>
                {m.materialNo} - {m.materialName} (待处理: {m.remainingQty})
              </option>
            ))}
          </select>
        </div>

        {selectedMaterial && (
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-sm grid grid-cols-2 gap-2 text-slate-600">
            <div><strong>不良原因：</strong>{selectedMaterial.defectReason}</div>
            <div><strong>入库日期：</strong>{selectedMaterial.inboundDate}</div>
            <div><strong>总入库数：</strong>{selectedMaterial.quantity}</div>
            <div className="text-blue-600"><strong>当前待处理：</strong>{selectedMaterial.remainingQty}</div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              处理方式 <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.method}
              onChange={e => setFormData({ ...formData, method: e.target.value as any })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            >
              <option value="返工">返工</option>
              <option value="报废">报废</option>
              <option value="退货">退货</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              处理数量 <span className="text-red-500">*</span>
            </label>
            <input
              required
              min="1"
              max={selectedMaterial?.remainingQty || 1}
              type="number"
              value={formData.quantity}
              onChange={e => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="请输入数量"
              disabled={!selectedMaterial}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              是否进行重工会议 <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.isReworkMeetingDone ? 'true' : 'false'}
              onChange={e => setFormData({ ...formData, isReworkMeetingDone: e.target.value === 'true' })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            >
              <option value="false">否</option>
              <option value="true">是</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              是否进行异常工时反馈 <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.isAbnormalHoursReported ? 'true' : 'false'}
              onChange={e => setFormData({ ...formData, isAbnormalHoursReported: e.target.value === 'true' })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            >
              <option value="false">否</option>
              <option value="true">是</option>
            </select>
          </div>
        </div>

        {formData.isReworkMeetingDone && (
          <div className="grid grid-cols-2 gap-6 bg-blue-50 p-4 rounded-lg border border-blue-100">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                是否重工会议记录 <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.isReworkMeetingRecordDone ? 'true' : 'false'}
                onChange={e => setFormData({ ...formData, isReworkMeetingRecordDone: e.target.value === 'true' })}
                className="w-full px-4 py-2 border border-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors shadow-sm"
              >
                <option value="false">否</option>
                <option value="true">是</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                责任厂商 <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                value={formData.responsibleVendor}
                onChange={e => setFormData({ ...formData, responsibleVendor: e.target.value })}
                className="w-full px-4 py-2 border border-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors shadow-sm"
                placeholder="厂商名称"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              出库日期 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="date"
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={!selectedMaterial || pendingMaterials.length === 0}
            className="px-6 py-2.5 bg-indigo-600 disabled:opacity-50 text-white font-medium rounded-lg hover:bg-indigo-700 focus:ring-4 focus:ring-indigo-200 active:scale-95 transition-all"
          >
            确认处理
          </button>
        </div>
      </form>
    </div>
  );
}
