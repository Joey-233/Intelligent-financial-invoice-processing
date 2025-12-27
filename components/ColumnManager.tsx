import React from 'react';
import { ColumnDefinition } from '../types';
import { Eye, EyeOff, ChevronUp, ChevronDown } from 'lucide-react';

interface ColumnManagerProps {
  columns: ColumnDefinition[];
  setColumns: React.Dispatch<React.SetStateAction<ColumnDefinition[]>>;
}

export const ColumnManager: React.FC<ColumnManagerProps> = ({ columns, setColumns }) => {
  const toggleVisibility = (id: string) => {
    setColumns(prev => prev.map(col => 
      col.id === id ? { ...col, visible: !col.visible } : col
    ));
  };

  const moveColumn = (index: number, direction: 'up' | 'down') => {
    const newCols = [...columns];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIndex >= 0 && targetIndex < newCols.length) {
      [newCols[index], newCols[targetIndex]] = [newCols[targetIndex], newCols[index]];
      setColumns(newCols);
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-lg border border-slate-200 min-w-[280px]">
      <h3 className="font-semibold text-slate-800 mb-3 text-sm uppercase tracking-wider">显示列配置 (排序与隐藏)</h3>
      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
        {columns.map((col, index) => (
          <div key={col.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-md border border-slate-100 hover:border-slate-300 transition-colors">
            <span className={`text-sm font-medium ${col.visible ? 'text-slate-700' : 'text-slate-400'}`}>
              {col.label}
            </span>
            
            <div className="flex items-center gap-1">
              <button 
                onClick={() => moveColumn(index, 'up')}
                disabled={index === 0}
                className="p-1 hover:bg-slate-200 rounded disabled:opacity-30 text-slate-500"
                title="上移"
              >
                <ChevronUp size={16} />
              </button>
              <button 
                onClick={() => moveColumn(index, 'down')}
                disabled={index === columns.length - 1}
                className="p-1 hover:bg-slate-200 rounded disabled:opacity-30 text-slate-500"
                title="下移"
              >
                <ChevronDown size={16} />
              </button>
              <div className="w-px h-4 bg-slate-200 mx-1"></div>
              <button 
                onClick={() => toggleVisibility(col.id)}
                className={`p-1 rounded hover:bg-slate-200 ${col.visible ? 'text-blue-600' : 'text-slate-400'}`}
                title={col.visible ? "隐藏" : "显示"}
              >
                {col.visible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};