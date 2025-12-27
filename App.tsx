import React, { useState, useMemo } from 'react';
import { UploadArea } from './components/UploadArea';
import { InvoiceTable } from './components/InvoiceTable';
import { ColumnManager } from './components/ColumnManager';
import { Hero } from './components/Hero';
import { extractInvoiceData } from './services/geminiService';
import { InvoiceData, ColumnDefinition } from './types';
import { Download, Settings2, Trash2, Filter } from 'lucide-react';

// Default column config (Translated)
const DEFAULT_COLUMNS: ColumnDefinition[] = [
  { id: 'category', label: '报销类目', visible: true },
  { id: 'date', label: '开票日期', visible: true },
  { id: 'totalAmount', label: '价税合计', visible: true },
  { id: 'sellerName', label: '销售方', visible: true },
  { id: 'buyerName', label: '购买方', visible: false },
  { id: 'invoiceNumber', label: '发票号码', visible: true },
  { id: 'invoiceCode', label: '发票代码', visible: false },
  { id: 'taxAmount', label: '税额', visible: false },
  { id: 'fileName', label: '文件名', visible: false },
];

export default function App() {
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [columns, setColumns] = useState<ColumnDefinition[]>(DEFAULT_COLUMNS);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showColumnManager, setShowColumnManager] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Derive unique categories from completed invoices
  const uniqueCategories = useMemo(() => {
    const categories = new Set(invoices.map(i => i.category).filter(c => c && c !== 'Processing...' && c !== 'Error'));
    return Array.from(categories).sort();
  }, [invoices]);

  // Filter invoices based on selection
  const filteredInvoices = useMemo(() => {
    if (selectedCategory === 'all') return invoices;
    return invoices.filter(inv => inv.category === selectedCategory);
  }, [invoices, selectedCategory]);

  const handleFiles = async (files: File[]) => {
    setIsProcessing(true);
    
    // Create placeholder entries
    const newInvoices: InvoiceData[] = files.map(f => ({
      id: Math.random().toString(36).substr(2, 9),
      fileName: f.name,
      invoiceCode: '',
      invoiceNumber: '',
      date: '',
      buyerName: '',
      sellerName: '',
      totalAmount: 0,
      taxAmount: 0,
      category: 'Processing...',
      status: 'processing',
      rawImage: URL.createObjectURL(f) // Temporary preview
    }));

    setInvoices(prev => [...newInvoices, ...prev]);

    // Process individually
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const placeholderId = newInvoices[i].id;
      
      try {
        const data = await extractInvoiceData(file);
        
        setInvoices(prev => prev.map(inv => 
          inv.id === placeholderId ? { ...data } : inv
        ));
      } catch (e) {
        setInvoices(prev => prev.map(inv => 
          inv.id === placeholderId ? { ...inv, status: 'error', category: '错误' } : inv
        ));
      }
    }
    
    setIsProcessing(false);
  };

  const removeInvoice = (id: string) => {
    setInvoices(prev => prev.filter(inv => inv.id !== id));
    // Remove from selection if present
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
      setSelectedIds(newSelected);
    }
  };

  const clearAll = () => {
    if (confirm('确定要清空所有数据吗？')) {
      setInvoices([]);
      setSelectedCategory('all');
      setSelectedIds(new Set());
    }
  };

  const handleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // Select all currently filtered invoices
      const ids = filteredInvoices.map(inv => inv.id);
      setSelectedIds(new Set([...Array.from(selectedIds), ...ids]));
    } else {
      // Deselect currently filtered invoices
      const newSelected = new Set(selectedIds);
      filteredInvoices.forEach(inv => newSelected.delete(inv.id));
      setSelectedIds(newSelected);
    }
  };

  const exportToCSV = () => {
    // Determine which invoices to export: 
    // If there is a manual selection, export those (within the current filter scope or globally? Let's say globally selected).
    // If no manual selection, export all visible filtered invoices.
    let targetInvoices: InvoiceData[] = [];
    
    if (selectedIds.size > 0) {
      // Export specifically selected items
      targetInvoices = invoices.filter(inv => selectedIds.has(inv.id));
    } else {
      // Export all in current view
      targetInvoices = filteredInvoices;
    }

    if (targetInvoices.length === 0) {
      alert("没有可导出的数据");
      return;
    }

    const visibleCols = columns.filter(c => c.visible);
    const headers = visibleCols.map(c => c.label).join(',');
    
    const rows = targetInvoices.map(inv => {
      return visibleCols.map(col => {
        const val = inv[col.id];
        // Escape quotes for CSV
        const stringVal = String(val).replace(/"/g, '""');
        return `"${stringVal}"`;
      }).join(',');
    });

    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const countText = selectedIds.size > 0 ? `选中的${selectedIds.size}项` : (selectedCategory === 'all' ? '全部' : selectedCategory);
    link.setAttribute('download', `财务报表_${countText}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalExpense = filteredInvoices.reduce((sum, inv) => sum + (typeof inv.totalAmount === 'number' ? inv.totalAmount : 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <Hero />

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
          <UploadArea onFilesSelected={handleFiles} isProcessing={isProcessing} />
        </div>

        {invoices.length > 0 && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Toolbar */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm sticky top-4 z-20">
              
              <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                 <div className="text-sm">
                    <span className="text-slate-500">发票数量:</span> <span className="font-semibold">{filteredInvoices.length}</span>
                 </div>
                 <div className="text-sm">
                    <span className="text-slate-500">报销总额:</span> <span className="font-bold text-emerald-600 text-lg">
                      {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(totalExpense)}
                    </span>
                 </div>
                 
                 {/* Category Filter Dropdown */}
                 <div className="flex items-center gap-2 ml-0 xl:ml-4 border-l pl-0 xl:pl-4 border-slate-200">
                   <Filter size={16} className="text-slate-400" />
                   <select 
                     value={selectedCategory}
                     onChange={(e) => setSelectedCategory(e.target.value)}
                     className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2 outline-none"
                   >
                     <option value="all">所有类目</option>
                     {uniqueCategories.map(cat => (
                       <option key={cat} value={cat}>{cat}</option>
                     ))}
                   </select>
                 </div>
              </div>

              <div className="flex items-center gap-2 relative w-full xl:w-auto justify-end">
                <div className="relative">
                  <button 
                    onClick={() => setShowColumnManager(!showColumnManager)}
                    className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition-colors
                      ${showColumnManager ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}
                    `}
                  >
                    <Settings2 size={16} />
                    自定义列
                  </button>
                  {showColumnManager && (
                    <>
                      <div 
                        className="fixed inset-0 z-20 bg-transparent" 
                        onClick={() => setShowColumnManager(false)} 
                      />
                      <div className="absolute right-0 top-full mt-2 z-30">
                        <ColumnManager columns={columns} setColumns={setColumns} />
                      </div>
                    </>
                  )}
                </div>

                <button 
                  onClick={clearAll}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="清空所有"
                >
                  <Trash2 size={18} />
                </button>

                <div className="h-6 w-px bg-slate-200 mx-1"></div>

                <button 
                  onClick={exportToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-sm active:transform active:scale-95 whitespace-nowrap"
                >
                  <Download size={16} />
                  {selectedIds.size > 0 ? `导出选中的 (${selectedIds.size})` : '导出表格'}
                </button>
              </div>
            </div>

            {/* Table */}
            <InvoiceTable 
              invoices={filteredInvoices} 
              columns={columns} 
              onRemove={removeInvoice} 
              selectedIds={selectedIds}
              onSelect={handleSelect}
              onSelectAll={handleSelectAll}
            />
          </div>
        )}
      </div>
    </div>
  );
}