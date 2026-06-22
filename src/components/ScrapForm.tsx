import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Download } from 'lucide-react';
import { exportToExcel } from '../utils/export';

export function ScrapForm() {
  const { materials, addTransaction, showToast, transactions } = useInventory();
  
  const pendingMaterials = materials.filter(m => m.remainingQty > 0);

  const [formData, setFormData] = useState<{
    materialId: string;
    date: string;
    scrapReason: string;
    quantity: string;
    approver: string;
    isSystemTicketConfirmed: boolean;
    isEmailFeedbackConfirmed: boolean;
    isAbnormalHoursReported: boolean;
    responsibleVendor: string;
  }>({
    materialId: '',
    date: new Date().toISOString().split('T')[0],
    scrapReason: '',
    quantity: '',
    isSystemTicketConfirmed: false,
    isEmailFeedbackConfirmed: false,
    isAbnormalHoursReported: false,
    responsibleVendor: '',
  });

  const selectedMaterial = materials.find(m => m.id === formData.materialId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial) return;

    const qty = parseInt(formData.quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      showToast('报废数量必须大于0', 'error');
      return;
    }

    if (qty > selectedMaterial.remainingQty) {
      showToast(`报废数量不能超过可用库存 (${selectedMaterial.remainingQty})`, 'error');
      return;
    }

    addTransaction({
      materialId: formData.materialId,
      type: 'SCRAP',
      date: formData.date,
      quantity: qty,
      scrapReason: formData.scrapReason,
      isSystemTicketConfirmed: formData.isSystemTicketConfirmed,
      isEmailFeedbackConfirmed: formData.isEmailFeedbackConfirmed,
      isAbnormalHoursReported: formData.isAbnormalHoursReported,
      responsibleVendor: formData.responsibleVendor,
    }, formData.materialId, qty);
    
    setFormData(prev => ({
      ...prev,
      materialId: '',
      quantity: '',
      scrapReason: '',
      isSystemTicketConfirmed: false,
      isEmailFeedbackConfirmed: false,
      isAbnormalHoursReported: false,
      responsibleVendor: '',
    }));
  };

  const handleExport = () => {
    const scrapData = transactions.filter(t => t.type === 'SCRAP').map(t => {
      const m = materials.find(mat => mat.id === t.materialId);
      return [
        m?.materialNo || '-',
        m?.materialName || '-',
        t.date,
        t.scrapReason || '-',
        t.quantity,
        t.responsibleVendor || '-',
        t.isSystemTicketConfirmed ? '是' : '否',
        t.isEmailFeedbackConfirmed ? '是' : '否',
        t.isAbnormalHoursReported ? '是' : '否',
      ];
    });

    if (scrapData.length === 0) {
      showToast('没有报废数据可导出', 'error');
      return;
    }

    exportToExcel(
      scrapData,
      ['物料编号', '物料名称', '报废日期', '报废原因', '报废数量', '责任厂商', '是否系统提单确认', '是否邮件反馈确认', '是否异常工时反馈'],
      `物料报废记录_${new Date().toISOString().split('T')[0]}`
    );
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200 border-t-4 border-t-red-500">
      <div className="mb-8 border-b border-slate-100 pb-4 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">物料报废登记</h2>
          <p className="text-sm text-slate-500 mt-1">对无法处理或修复的不良物料进行单独的报废记录。</p>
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
            选择待报废物料 <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={formData.materialId}
            onChange={e => setFormData({ ...formData, materialId: e.target.value })}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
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
            <div><strong>原不良原因：</strong>{selectedMaterial.defectReason}</div>
            <div className="text-red-600"><strong>最多可报废数量：</strong>{selectedMaterial.remainingQty}</div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            详细报废原因 <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={3}
            value={formData.scrapReason}
            onChange={e => setFormData({ ...formData, scrapReason: e.target.value })}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
            placeholder="说明为何需要做报废处理..."
          />
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              报废数量 <span className="text-red-500">*</span>
            </label>
            <input
              required
              min="1"
              max={selectedMaterial?.remainingQty || 1}
              type="number"
              value={formData.quantity}
              onChange={e => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
              disabled={!selectedMaterial}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              报废日期 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="date"
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
            />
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
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
              placeholder="厂商名称"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              是否系统提单确认 <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.isSystemTicketConfirmed ? 'true' : 'false'}
              onChange={e => setFormData({ ...formData, isSystemTicketConfirmed: e.target.value === 'true' })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
            >
              <option value="false">否</option>
              <option value="true">是</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              是否邮件反馈确认 <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.isEmailFeedbackConfirmed ? 'true' : 'false'}
              onChange={e => setFormData({ ...formData, isEmailFeedbackConfirmed: e.target.value === 'true' })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
            >
              <option value="false">否</option>
              <option value="true">是</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              是否异常工时反馈 <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.isAbnormalHoursReported ? 'true' : 'false'}
              onChange={e => setFormData({ ...formData, isAbnormalHoursReported: e.target.value === 'true' })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-colors"
            >
              <option value="false">否</option>
              <option value="true">是</option>
            </select>
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={!selectedMaterial || pendingMaterials.length === 0}
            className="px-6 py-2.5 bg-red-600 disabled:opacity-50 text-white font-medium rounded-lg hover:bg-red-700 focus:ring-4 focus:ring-red-200 active:scale-95 transition-all"
          >
            提交报废单
          </button>
        </div>
      </form>
    </div>
  );
}
