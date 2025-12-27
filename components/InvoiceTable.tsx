import React, { useState } from 'react';
import { InvoiceData, ColumnDefinition } from '../types';
import { Image as ImageIcon, CheckCircle2, AlertCircle, Loader2, FileCode, FileText, FileBox } from 'lucide-react';

interface InvoiceTableProps {
  invoices: InvoiceData[];
  columns: ColumnDefinition[];
  onRemove: (id: string) => void;
  selectedIds: Set<string>;
  onSelect: (id: string) => void;
  onSelectAll: (checked: boolean) => void;
}

export const InvoiceTable: React.FC<InvoiceTableProps> = ({ 
  invoices, 
  columns, 
  onRemove,
  selectedIds,
  onSelect,
  onSelectAll
}) => {
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);

  const visibleColumns = columns.filter(c => c.visible);
  
  // Calculate selection state
  const allSelected = invoices.length > 0 && invoices.every(i => selectedIds.has(i.id));
  const isIndeterminate = selectedIds.size > 0 && !allSelected;

  const formatValue = (key: string, value: any) => {
    if (key === 'totalAmount' || key === 'taxAmount') {
      return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(value);
    }
    return value;
  };

  const getFileIcon = (fileName: string) => {
    const lowerName = fileName.toLowerCase();
    if (lowerName.endsWith('.xml')) return <FileCode size={18} />;
    if (lowerName.endsWith('.pdf')) return <FileText size={18} />;
    if (lowerName.endsWith('.ofd')) return <FileBox size={18} />;
    return <ImageIcon size={18} />;
  };

  const isXml = (inv: InvoiceData | null) => {
     return inv?.fileName.toLowerCase().endsWith('.xml') || inv?.rawImage?.startsWith('data:text/xml');
  };

  const isPdf = (inv: InvoiceData | null) => {
    return inv?.fileName.toLowerCase().endsWith('.pdf') || inv?.rawImage?.startsWith('data:application/pdf');
  };

  const isOfd = (inv: InvoiceData | null) => {
    return inv?.fileName.toLowerCase().endsWith('.ofd') || inv?.rawImage?.startsWith('data:application/ofd');
  };

  const decodeXmlContent = (dataUrl: string) => {
      try {
          const base64 = dataUrl.split(',')[1];
          return decodeURIComponent(escape(atob(base64)));
      } catch (e) {
          return "无法预览 XML 内容";
      }
  };

  if (invoices.length === 0) {
    return null;
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full text-sm text-left text-slate-600">
          <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 w-8">
                <input 
                  type="checkbox"
                  checked={allSelected}
                  ref={input => { if (input) input.indeterminate = isIndeterminate; }}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                />
              </th>
              <th className="px-4 py-3 font-semibold w-12">#</th>
              <th className="px-4 py-3 font-semibold w-16">预览</th>
              {visibleColumns.map(col => (
                <th key={col.id} className="px-4 py-3 font-semibold whitespace-nowrap">
                  {col.label}
                </th>
              ))}
              <th className="px-4 py-3 font-semibold w-24">状态</th>
              <th className="px-4 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice, idx) => (
              <tr 
                key={invoice.id} 
                className={`border-b border-slate-100 transition-colors ${selectedIds.has(invoice.id) ? 'bg-blue-50 hover:bg-blue-100' : 'bg-white hover:bg-slate-50'}`}
              >
                <td className="px-4 py-3">
                  <input 
                    type="checkbox"
                    checked={selectedIds.has(invoice.id)}
                    onChange={() => onSelect(invoice.id)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                  />
                </td>
                <td className="px-4 py-3 font-medium text-slate-400">{idx + 1}</td>
                <td className="px-4 py-3">
                  <button 
                    onClick={() => setSelectedInvoice(invoice)}
                    className="p-1 rounded-md hover:bg-slate-200 text-slate-500 transition-colors"
                  >
                    {getFileIcon(invoice.fileName)}
                  </button>
                </td>
                {visibleColumns.map(col => (
                  <td key={col.id} className="px-4 py-3 max-w-xs truncate">
                    {col.id === 'category' ? (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium 
                        ${invoice.category === '餐饮' ? 'bg-orange-100 text-orange-800' : 
                          invoice.category === '交通' ? 'bg-blue-100 text-blue-800' :
                          invoice.category === '住宿' ? 'bg-indigo-100 text-indigo-800' :
                          invoice.category === '办公' ? 'bg-green-100 text-green-800' :
                          invoice.category === '电子设备' ? 'bg-purple-100 text-purple-800' :
                          'bg-slate-100 text-slate-800'}`}>
                        {invoice[col.id]}
                      </span>
                    ) : (
                      <span title={String(invoice[col.id])}>{formatValue(col.id, invoice[col.id])}</span>
                    )}
                  </td>
                ))}
                <td className="px-4 py-3">
                  {invoice.status === 'processing' && <Loader2 className="w-5 h-5 animate-spin text-blue-500" />}
                  {invoice.status === 'completed' && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                  {invoice.status === 'error' && <AlertCircle className="w-5 h-5 text-red-500" title={invoice.errorMessage} />}
                </td>
                <td className="px-4 py-3 text-right">
                  <button 
                    onClick={() => onRemove(invoice.id)}
                    className="text-red-500 hover:text-red-700 text-xs font-medium"
                  >
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Preview Modal */}
      {selectedInvoice && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setSelectedInvoice(null)}
        >
          <div 
            className="relative bg-white rounded-lg shadow-2xl overflow-hidden flex flex-col w-full max-w-4xl max-h-[90vh]" 
            onClick={e => e.stopPropagation()}
          >
            <div className="p-3 flex justify-between items-center bg-slate-50 border-b px-4">
              <span className="font-semibold text-slate-700 truncate">{selectedInvoice.fileName}</span>
              <button 
                onClick={() => setSelectedInvoice(null)} 
                className="text-slate-500 hover:text-slate-800 text-sm font-medium px-2 py-1 rounded hover:bg-slate-200 transition-colors"
              >
                关闭
              </button>
            </div>
            <div className="overflow-auto p-4 flex-1 bg-slate-100 flex items-center justify-center min-h-[300px]">
              {selectedInvoice.rawImage ? (
                isXml(selectedInvoice) ? (
                    <div className="w-full h-full bg-white p-4 rounded border border-slate-200 overflow-auto shadow-sm">
                        <pre className="text-xs text-slate-700 font-mono whitespace-pre-wrap break-all">
                            {decodeXmlContent(selectedInvoice.rawImage)}
                        </pre>
                    </div>
                ) : isPdf(selectedInvoice) ? (
                    <iframe 
                      src={selectedInvoice.rawImage} 
                      className="w-full h-[80vh] bg-white rounded shadow-sm border border-slate-200"
                      title="PDF Preview"
                    />
                ) : isOfd(selectedInvoice) ? (
                    <div className="text-slate-400 flex flex-col items-center">
                        <FileBox size={48} className="mb-2 opacity-50"/>
                        <span>暂不支持预览 OFD 内容</span>
                        <span className="text-xs text-slate-300 mt-1">请使用专用阅读器查看</span>
                    </div>
                ) : (
                    <img 
                      src={selectedInvoice.rawImage} 
                      alt="Invoice Preview" 
                      className="max-w-full max-h-full object-contain shadow-lg rounded" 
                    />
                )
              ) : (
                <div className="text-slate-400 flex flex-col items-center">
                    <AlertCircle size={48} className="mb-2 opacity-50"/>
                    <span>预览不可用</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};