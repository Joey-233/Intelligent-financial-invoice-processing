import React from 'react';
import { FileSpreadsheet, Sparkles } from 'lucide-react';

export const Hero: React.FC = () => {
  return (
    <div className="mb-8 text-center pt-8">
      <div className="inline-flex items-center justify-center p-3 bg-blue-100 rounded-full mb-4">
        <FileSpreadsheet className="w-8 h-8 text-blue-600" />
      </div>
      <h1 className="text-3xl font-bold text-slate-900 mb-2">智能财务助手</h1>
      <p className="text-slate-500 max-w-lg mx-auto">
        上传您的发票（支持图片或PDF），AI 自动识别并提取关键信息。
        <br/>支持智能分类、筛选查看，并一键导出 Excel 表格。
      </p>
      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-blue-600 font-medium bg-blue-50 w-fit mx-auto px-3 py-1 rounded-full border border-blue-100">
        <Sparkles className="w-3 h-3" />
        <span>由 Gemini 2.5 Flash 提供技术支持</span>
      </div>
    </div>
  );
};