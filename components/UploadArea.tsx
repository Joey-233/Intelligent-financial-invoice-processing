import React, { useCallback } from 'react';
import { UploadCloud, Loader2 } from 'lucide-react';

interface UploadAreaProps {
  onFilesSelected: (files: File[]) => void;
  isProcessing: boolean;
}

export const UploadArea: React.FC<UploadAreaProps> = ({ onFilesSelected, isProcessing }) => {
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    
    const files = Array.from(e.dataTransfer.files).filter((file: any) => 
      file.type.startsWith('image/') || 
      file.type === 'application/pdf' || 
      file.type === 'text/xml' || 
      file.type === 'application/xml' ||
      file.name.toLowerCase().endsWith('.xml') ||
      file.name.toLowerCase().endsWith('.ofd') ||
      file.type === 'application/ofd'
    ) as File[];

    if (files.length > 0) {
      onFilesSelected(files);
    }
  }, [onFilesSelected]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  return (
    <div 
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={`relative group cursor-pointer flex flex-col items-center justify-center w-full h-48 rounded-2xl border-2 border-dashed transition-all duration-300
        ${isProcessing 
          ? 'bg-blue-50/50 border-blue-200' 
          : 'bg-white border-slate-300 hover:border-blue-50 hover:bg-blue-50 hover:shadow-lg'
        }
      `}
    >
      <input 
        type="file" 
        multiple 
        accept="image/*,application/pdf,.xml,text/xml,application/xml,.ofd,application/ofd"
        onChange={handleChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
      />
      
      {isProcessing ? (
        <div className="flex flex-col items-center">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-600">后台正在处理中...</p>
          <p className="text-xs text-slate-400 mt-1">您可以继续拖入更多发票</p>
        </div>
      ) : (
        <div className="flex flex-col items-center p-6 text-center">
          <div className="p-3 bg-slate-100 rounded-full mb-3 group-hover:bg-blue-100 transition-colors">
            <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-blue-500" />
          </div>
          <p className="mb-1 text-sm font-semibold text-slate-700">
            支持批量上传：点击或拖拽多个文件
          </p>
          <p className="text-xs text-slate-500">
            支持 JPG, PNG, PDF, XML, OFD (最大 10MB)
          </p>
        </div>
      )}
    </div>
  );
};