import { GoogleGenAI, Type, Schema } from "@google/genai";
import { InvoiceData } from "../types";

// Simple UUID generator shim if library not available in environment
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const invoiceSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    invoiceCode: { type: Type.STRING, description: "The invoice code (发票代码)" },
    invoiceNumber: { type: Type.STRING, description: "The invoice number (发票号码)" },
    date: { type: Type.STRING, description: "The billing date formatted as YYYY-MM-DD" },
    buyerName: { type: Type.STRING, description: "Name of the purchaser/buyer" },
    sellerName: { type: Type.STRING, description: "Name of the seller" },
    totalAmount: { type: Type.NUMBER, description: "Total amount including tax (价税合计)" },
    taxAmount: { type: Type.NUMBER, description: "Total tax amount" },
    category: { 
      type: Type.STRING, 
      description: "Classify the expense into exactly one of these Chinese categories: '餐饮', '交通', '住宿', '办公', '电子设备', '服务费', '其他'. Do not use English." 
    }
  },
  required: ["invoiceNumber", "date", "totalAmount", "sellerName", "category"]
};

export const extractInvoiceData = async (file: File): Promise<InvoiceData> => {
  const tempId = generateId();
  const isXml = file.type === 'text/xml' || file.type === 'application/xml' || file.name.toLowerCase().endsWith('.xml');
  const isOfd = file.name.toLowerCase().endsWith('.ofd') || file.type === 'application/ofd';

  try {
    let promptParts;
    let rawImageForStorage = '';
    const modelId = "gemini-2.5-flash";

    if (isXml) {
      // For XML, read as text and send as text part
      const xmlText = await fileToText(file);
      // Store as base64 for consistency in rawImage field (to be decoded in UI)
      // Use utf-8 safe encoding for Chinese characters
      rawImageForStorage = `data:text/xml;base64,${btoa(unescape(encodeURIComponent(xmlText)))}`;
      
      promptParts = [
        { text: "识别这份中国数电发票(XML格式)。将关键信息提取为JSON格式。金额必须为数字。如果是空缺字段请用空字符串或0填充。分类必须使用中文。" },
        { text: xmlText }
      ];
    } else {
      // For Images/PDF/OFD, use base64 inlineData
      const base64Data = await fileToBase64(file);
      
      let mimeType = file.type;
      if (isOfd) {
          // Explicitly set mimeType for OFD if browser doesn't detect it, though Gemini support for OFD varies.
          // We treat it as a generic document stream or application/ofd if recognized.
          // If file.type is empty, default to application/ofd
          mimeType = file.type || 'application/ofd';
      }
      
      rawImageForStorage = `data:${mimeType};base64,${base64Data}`;
      
      promptParts = [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Data
          }
        },
        {
          text: isOfd 
            ? "识别这份中国电子发票(OFD格式)。将关键信息提取为JSON格式。金额必须为数字。如果是空缺字段请用空字符串或0填充。分类必须使用中文。"
            : "识别这张中国发票(Fapiao)。将关键信息提取为JSON格式。金额必须为数字。如果是空缺字段请用空字符串或0填充。分类必须使用中文。"
        }
      ];
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: [
        {
          role: "user",
          parts: promptParts
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: invoiceSchema,
        temperature: 0.1 // Low temperature for factual extraction
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const parsedData = JSON.parse(text);

    return {
      id: tempId,
      fileName: file.name,
      status: 'completed',
      rawImage: rawImageForStorage,
      invoiceCode: parsedData.invoiceCode || '',
      invoiceNumber: parsedData.invoiceNumber || '',
      date: parsedData.date || '',
      buyerName: parsedData.buyerName || '',
      sellerName: parsedData.sellerName || '',
      totalAmount: parsedData.totalAmount || 0,
      taxAmount: parsedData.taxAmount || 0,
      category: parsedData.category || '其他'
    };

  } catch (error) {
    console.error("Extraction error:", error);
    
    // Try to preserve preview even on error
    let errorPreview = '';
    try {
        if (isXml) {
             const xmlText = await fileToText(file);
             errorPreview = `data:text/xml;base64,${btoa(unescape(encodeURIComponent(xmlText)))}`;
        } else {
             const b64 = await fileToBase64(file);
             const type = file.type || (isOfd ? 'application/ofd' : 'image/jpeg');
             errorPreview = `data:${type};base64,${b64}`;
        }
    } catch (e) {}

    return {
      id: tempId,
      fileName: file.name,
      status: 'error',
      errorMessage: error instanceof Error ? error.message : "处理失败",
      rawImage: errorPreview,
      invoiceCode: '',
      invoiceNumber: '',
      date: '',
      buyerName: '',
      sellerName: '',
      totalAmount: 0,
      taxAmount: 0,
      category: '错误'
    };
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

const fileToText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsText(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};