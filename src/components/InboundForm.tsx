import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Download } from 'lucide-react';
import { exportToExcel } from '../utils/export';

export function InboundForm() {
  const { addMaterial, materials, showToast } = useInventory();
  const [formData, setFormData] = useState({
    materialNo: '',
    materialName: '',
    attribute: '',
    vendor: '',
    defectReason: '',
    inboundDate: new Date().toISOString().split('T')[0],
    quantity: '',
    responsiblePerson: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(formData.quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      alert('数量必须大于0');
      return;
    }
    
    addMaterial({
      ...formData,
      quantity: qty,
    });
    
    // Reset form except date
    setFormData(prev => ({
      ...prev,
      materialNo: '',
      materialName: '',
      attribute: '',
      vendor: '',
      defectReason: '',
      quantity: '',
      responsiblePerson: '',
    }));
  };

  const handleExport = () => {
    if (materials.length === 0) {
      showToast('没有入库数据可导出', 'error');
      return;
    }

    const inboundData = materials.map(m => [
      m.materialNo,
      m.materialName,
      m.attribute || '-',
      m.vendor || '-',
      m.defectReason,
      m.inboundDate,
      m.quantity,
      m.responsiblePerson,
    ]);

    exportToExcel(
      inboundData,
      ['物料编号', '物料名称', '物料属性', '来料厂商', '不良原因', '入库日期', '入库数量', '责任人'],
      `物料入库记录_${new Date().toISOString().split('T')[0]}`
    );
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200">
      <div className="mb-8 border-b border-slate-100 pb-4 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">物料登记 (入库)</h2>
          <p className="text-sm text-slate-500 mt-1">登记新发现的不良物料信息。</p>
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
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              物料编号 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={formData.materialNo}
              onChange={e => setFormData({ ...formData, materialNo: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="例如: MAT-2024-001"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              物料名称 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={formData.materialName}
              onChange={e => setFormData({ ...formData, materialName: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="例如: 主板控制芯片"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              物料属性 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={formData.attribute}
              onChange={e => setFormData({ ...formData, attribute: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="例如: 原材料/半成品/成品"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              来料厂商 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={formData.vendor}
              onChange={e => setFormData({ ...formData, vendor: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="例如: 富士康"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            不良原因 <span className="text-red-500">*</span>
          </label>
          <input
            required
            type="text"
            value={formData.defectReason}
            onChange={e => setFormData({ ...formData, defectReason: e.target.value })}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            placeholder="简述不良现象或原因"
          />
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              入库数量 <span className="text-red-500">*</span>
            </label>
            <input
              required
              min="1"
              type="number"
              value={formData.quantity}
              onChange={e => setFormData({ ...formData, quantity: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="数量"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              入库日期 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="date"
              value={formData.inboundDate}
              onChange={e => setFormData({ ...formData, inboundDate: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              责任人 <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={formData.responsiblePerson}
              onChange={e => setFormData({ ...formData, responsiblePerson: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="姓名"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 active:scale-95 transition-all"
          >
            确认登记
          </button>
        </div>
      </form>
    </div>
  );
}
