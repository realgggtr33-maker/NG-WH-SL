import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Material, Transaction } from '../types';

interface InventoryContextType {
  materials: Material[];
  transactions: Transaction[];
  addMaterial: (material: Omit<Material, 'id' | 'remainingQty' | 'createdAt'>) => void;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt'>, relatedMaterialId: string, quantityToDeduct: number) => void;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

const InventoryContext = createContext<InventoryContextType | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [toastData, setToastData] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const storedMaterials = localStorage.getItem('defective_materials');
    const storedTransactions = localStorage.getItem('defective_transactions');
    if (storedMaterials) setMaterials(JSON.parse(storedMaterials));
    if (storedTransactions) setTransactions(JSON.parse(storedTransactions));
  }, []);

  // Use a slight delay before saving to avoid excessive IO if needed, or simply save synchronously
  // For simplicity, we just save whenever state changes.
  // We'll manually update localStorage inside the mutate functions to ensure atomicity.

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastData({ message, type });
    setTimeout(() => {
      setToastData(null);
    }, 3000);
  };

  const addMaterial = (newMatData: Omit<Material, 'id' | 'remainingQty' | 'createdAt'>) => {
    const newMaterial: Material = {
      ...newMatData,
      id: crypto.randomUUID(),
      remainingQty: newMatData.quantity,
      createdAt: Date.now(),
    };
    
    const updated = [newMaterial, ...materials];
    setMaterials(updated);
    localStorage.setItem('defective_materials', JSON.stringify(updated));
    showToast('物料登记成功！');
  };

  const addTransaction = (
    newTxData: Omit<Transaction, 'id' | 'createdAt'>, 
    relatedMaterialId: string, 
    quantityToDeduct: number
  ) => {
    const newTx: Transaction = {
      ...newTxData,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    };

    const updatedTxs = [newTx, ...transactions];
    setTransactions(updatedTxs);
    localStorage.setItem('defective_transactions', JSON.stringify(updatedTxs));

    const updatedMaterials = materials.map(m => {
      if (m.id === relatedMaterialId) {
        return {
          ...m,
          remainingQty: Math.max(0, m.remainingQty - quantityToDeduct),
        };
      }
      return m;
    });
    setMaterials(updatedMaterials);
    localStorage.setItem('defective_materials', JSON.stringify(updatedMaterials));

    showToast(newTx.type === 'SCRAP' ? '报废登记成功！' : '出库处理成功！');
  };

  return (
    <InventoryContext.Provider value={{
      materials,
      transactions,
      addMaterial,
      addTransaction,
      showToast
    }}>
      {children}
      {/* Simple Toast UI */}
      {toastData && (
        <div className={`fixed top-4 right-4 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50 text-white transition-opacity duration-300 ${
          toastData.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
        }`}>
          {toastData.message}
        </div>
      )}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
}
