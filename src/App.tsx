/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { 
  FileText, 
  Layout, 
  CheckCircle, 
  Calculator, 
  ListOrdered, 
  Send, 
  Copy, 
  Download,
  Building2,
  MapPin,
  Scaling,
  Coins,
  Clock,
  AlertCircle,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

interface ProjectInfo {
  name: string;
  owner: string;
  location: string;
  type: string;
  siteArea: string;
  floors: string;
  totalFloorArea: string;
  investment: string;
  funding: string;
  duration: string;
  objectives: string;
  specialRequirements: string;
}

type TabType = 'feasibility' | 'json' | 'compliance' | 'investment' | 'boq';

// --- Gemini Service ---

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const PROMPTS = {
  feasibility: (info: ProjectInfo) => `
Bạn là chuyên gia lập dự án đầu tư xây dựng tại Việt Nam, am hiểu Luật Xây dựng, Nghị định 15/2021/NĐ-CP, Nghị định 10/2021/NĐ-CP và các tiêu chuẩn TCVN hiện hành.
Nhiệm vụ: Soạn thảo hồ sơ “BÁO CÁO NGHIÊN CỨU KHẢ THI DỰ ÁN ĐẦU TƯ XÂY DỰNG” đầy đủ, logic, theo đúng cấu trúc quy định của Nhà nước Việt Nam.
THÔNG TIN ĐẦU VÀO:
1. Tên dự án: ${info.name}
2. Chủ đầu tư: ${info.owner}
3. Địa điểm xây dựng: ${info.location}
4. Loại công trình: ${info.type}
5. Quy mô:
   - Diện tích khu đất: ${info.siteArea}
   - Số tầng: ${info.floors}
   - Tổng diện tích sàn: ${info.totalFloorArea}
6. Tổng mức đầu tư dự kiến: ${info.investment}
7. Nguồn vốn: ${info.funding}
8. Thời gian thực hiện: ${info.duration}
9. Mục tiêu đầu tư: ${info.objectives}
10. Các yêu cầu đặc biệt: ${info.specialRequirements}
YÊU CẦU: Viết rõ ràng, chuyên nghiệp, đúng văn phong hành chính. Áp dụng tiêu chuẩn, quy chuẩn Việt Nam (TCVN, QCVN).
`,
  json: (info: ProjectInfo) => `
Bạn là AI phân tích mặt bằng kiến trúc theo tiêu chuẩn Việt Nam (TCVN, QCVN).
Nhiệm vụ: Phân tích thông tin dự án để tạo JSON cấu trúc hóa dữ liệu kiến trúc.
INPUT:
- Loại công trình: ${info.type}
- Diện tích khu đất: ${info.siteArea}
- Số tầng: ${info.floors}
- Tổng diện tích sàn: ${info.totalFloorArea}
OUTPUT JSON (bắt buộc đúng format, không giải thích ngoài JSON):
{
  "project_info": { "type": "${info.type}", "floors": ${parseInt(info.floors) || 0}, "site_area": ${parseFloat(info.siteArea) || 0}, "gross_floor_area": ${parseFloat(info.totalFloorArea) || 0} },
  "site": { "dimensions": { "width": 0, "length": 0 }, "setback": { "front": 0, "rear": 0, "side": 0 } },
  "spaces": [],
  "circulation": { "corridor_width": 0, "stair_width": 0, "egress": true },
  "structure": { "grid": "", "span": 0 },
  "mep": { "water_supply": true, "drainage": true, "fire_safety": true }
}
`,
  compliance: (json: string) => `
Bạn là chuyên gia kiểm tra thiết kế theo quy chuẩn xây dựng Việt Nam (QCVN, TCVN).
Nhiệm vụ: Phân tích JSON kiến trúc và kiểm tra tính hợp lệ theo tiêu chuẩn.
INPUT: ${json}
OUTPUT:
1. DANH SÁCH LỖI (nếu có)
2. ĐÁNH GIÁ TỔNG THỂ
3. ĐỀ XUẤT SỬA
4. JSON ĐÃ FIX (UPDATED)
`,
  investment: (info: ProjectInfo) => `
Bạn là chuyên gia lập tổng mức đầu tư xây dựng tại Việt Nam, am hiểu Nghị định 10/2021/NĐ-CP.
Nhiệm vụ: Lập bảng “TỔNG MỨC ĐẦU TƯ” chi tiết.
THÔNG TIN ĐẦU VÀO:
- Tên dự án: ${info.name}
- Loại công trình: ${info.type}
- Diện tích sàn: ${info.totalFloorArea}
- Số tầng: ${info.floors}
- Địa điểm xây dựng: ${info.location}
`,
  boq: (json: string) => `
Bạn là kỹ sư dự toán xây dựng tại Việt Nam.
Nhiệm vụ: Từ JSON kiến trúc, bóc tách khối lượng xây dựng (BOQ) ở mức gần đúng.
INPUT: ${json}
`
};

// --- Components ---

const TabButton = ({ active, icon: Icon, label, onClick }: { active: boolean, icon: any, label: string, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
      active 
        ? 'bg-blue-600 text-white shadow-md' 
        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
    }`}
  >
    <Icon size={18} />
    <span className="font-medium text-sm whitespace-nowrap">{label}</span>
  </button>
);

const InputField = ({ label, icon: Icon, value, onChange, placeholder, type = "text" }: any) => (
  <div className="space-y-1">
    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
      <Icon size={12} />
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm"
    />
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('feasibility');
  const [loading, setLoading] = useState(false);
  const [projectInfo, setProjectInfo] = useState<ProjectInfo>({
    name: 'Dự án Xây dựng Trụ sở Văn phòng Công ty ABC',
    owner: 'Công ty Cổ phần Đầu tư ABC',
    location: 'Số 123, Đường Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    type: 'Văn phòng',
    siteArea: '500',
    floors: '10',
    totalFloorArea: '4500',
    investment: '150 tỷ VNĐ',
    funding: 'Vốn tự có và vốn vay thương mại',
    duration: '24 tháng',
    objectives: 'Xây dựng trụ sở làm việc hiện đại, đáp ứng nhu cầu mở rộng quy mô công ty.',
    specialRequirements: 'Thiết kế theo tiêu chuẩn công trình xanh, tối ưu hóa năng lượng.'
  });

  const [results, setResults] = useState<Record<TabType, string>>({
    feasibility: '',
    json: '',
    compliance: '',
    investment: '',
    boq: ''
  });

  const handleGenerate = async (tab: TabType) => {
    setLoading(true);
    try {
      let prompt = '';
      if (tab === 'compliance' || tab === 'boq') {
        if (!results.json) {
          alert('Vui lòng tạo JSON kiến trúc trước!');
          setLoading(false);
          return;
        }
        prompt = PROMPTS[tab](results.json);
      } else {
        prompt = PROMPTS[tab](projectInfo);
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setResults(prev => ({ ...prev, [tab]: response.text || '' }));
    } catch (error) {
      console.error('Error generating content:', error);
      alert('Có lỗi xảy ra khi gọi AI. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Đã sao chép vào bộ nhớ tạm!');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-bottom border-slate-200 px-6 py-4 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Building2 size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Vietnam Construction Project Assistant</h1>
              <p className="text-xs text-slate-500 font-medium">Chuyên gia hỗ trợ lập dự án đầu tư & dự toán TCVN/QCVN</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trạng thái hệ thống</p>
              <p className="text-sm font-semibold text-green-600 flex items-center justify-end gap-1">
                <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
                Sẵn sàng
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar: Project Info */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-bottom border-slate-100 pb-3">
              <FileText className="text-blue-600" size={20} />
              <h2 className="font-bold text-slate-800">Thông tin dự án</h2>
            </div>
            
            <div className="space-y-4">
              <InputField label="Tên dự án" icon={Building2} value={projectInfo.name} onChange={(v: string) => setProjectInfo({...projectInfo, name: v})} />
              <InputField label="Chủ đầu tư" icon={CheckCircle} value={projectInfo.owner} onChange={(v: string) => setProjectInfo({...projectInfo, owner: v})} />
              <InputField label="Địa điểm" icon={MapPin} value={projectInfo.location} onChange={(v: string) => setProjectInfo({...projectInfo, location: v})} />
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Loại công trình" icon={Layout} value={projectInfo.type} onChange={(v: string) => setProjectInfo({...projectInfo, type: v})} />
                <InputField label="Số tầng" icon={Scaling} value={projectInfo.floors} onChange={(v: string) => setProjectInfo({...projectInfo, floors: v})} type="number" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Diện tích đất (m2)" icon={Scaling} value={projectInfo.siteArea} onChange={(v: string) => setProjectInfo({...projectInfo, siteArea: v})} type="number" />
                <InputField label="Tổng sàn (m2)" icon={Scaling} value={projectInfo.totalFloorArea} onChange={(v: string) => setProjectInfo({...projectInfo, totalFloorArea: v})} type="number" />
              </div>
              <InputField label="Tổng mức đầu tư" icon={Coins} value={projectInfo.investment} onChange={(v: string) => setProjectInfo({...projectInfo, investment: v})} />
              <InputField label="Nguồn vốn" icon={Coins} value={projectInfo.funding} onChange={(v: string) => setProjectInfo({...projectInfo, funding: v})} />
              <InputField label="Thời gian" icon={Clock} value={projectInfo.duration} onChange={(v: string) => setProjectInfo({...projectInfo, duration: v})} />
              
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mục tiêu đầu tư</label>
                <textarea
                  value={projectInfo.objectives}
                  onChange={(e) => setProjectInfo({...projectInfo, objectives: e.target.value})}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-blue-500 outline-none text-sm h-20 resize-none"
                />
              </div>
            </div>

            <button
              onClick={() => handleGenerate(activeTab)}
              disabled={loading}
              className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
              {loading ? 'Đang xử lý...' : 'Tạo hồ sơ / Phân tích'}
            </button>
          </div>
        </aside>

        {/* Main Content: Tabs & Results */}
        <section className="lg:col-span-8 space-y-6">
          {/* Tabs Navigation */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <TabButton active={activeTab === 'feasibility'} icon={FileText} label="BC Nghiên cứu Khả thi" onClick={() => setActiveTab('feasibility')} />
            <TabButton active={activeTab === 'json'} icon={Layout} label="JSON Kiến trúc" onClick={() => setActiveTab('json')} />
            <TabButton active={activeTab === 'compliance'} icon={CheckCircle} label="Kiểm tra Quy chuẩn" onClick={() => setActiveTab('compliance')} />
            <TabButton active={activeTab === 'investment'} icon={Coins} label="Tổng mức Đầu tư" onClick={() => setActiveTab('investment')} />
            <TabButton active={activeTab === 'boq'} icon={ListOrdered} label="Bóc tách BOQ" onClick={() => setActiveTab('boq')} />
          </div>

          {/* Result Area */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm min-h-[600px] flex flex-col">
            <div className="border-bottom border-slate-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <h3 className="font-bold text-slate-700">
                  {activeTab === 'feasibility' && 'Báo cáo Nghiên cứu Khả thi'}
                  {activeTab === 'json' && 'Cấu trúc Dữ liệu Kiến trúc (JSON)'}
                  {activeTab === 'compliance' && 'Kết quả Kiểm tra Quy chuẩn'}
                  {activeTab === 'investment' && 'Bảng Tổng mức Đầu tư'}
                  {activeTab === 'boq' && 'Bảng Khối lượng BOQ'}
                </h3>
              </div>
              {results[activeTab] && (
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => copyToClipboard(results[activeTab])}
                    className="p-2 hover:bg-slate-100 rounded-md text-slate-500 transition-colors"
                    title="Sao chép"
                  >
                    <Copy size={18} />
                  </button>
                  <button className="p-2 hover:bg-slate-100 rounded-md text-slate-500 transition-colors" title="Tải về">
                    <Download size={18} />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 p-6 overflow-auto max-h-[700px]">
              <AnimatePresence mode="wait">
                {loading ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-full flex flex-col items-center justify-center space-y-4 text-slate-400"
                  >
                    <Loader2 className="animate-spin text-blue-600" size={48} />
                    <p className="font-medium animate-pulse">AI đang phân tích và soạn thảo văn bản...</p>
                    <div className="max-w-xs text-center text-xs space-y-1">
                      <p>• Đang áp dụng Nghị định 15/2021/NĐ-CP</p>
                      <p>• Đang kiểm tra QCVN 01:2021/BXD</p>
                      <p>• Đang tính toán suất vốn đầu tư 2024</p>
                    </div>
                  </motion.div>
                ) : results[activeTab] ? (
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="prose prose-slate max-w-none prose-sm md:prose-base"
                  >
                    {activeTab === 'json' ? (
                      <pre className="bg-slate-900 text-blue-400 p-4 rounded-lg overflow-x-auto text-xs font-mono">
                        {results[activeTab]}
                      </pre>
                    ) : (
                      <div className="markdown-body">
                        <Markdown>{results[activeTab]}</Markdown>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center space-y-4 text-slate-300">
                    <AlertCircle size={64} strokeWidth={1} />
                    <div className="text-center">
                      <p className="font-bold text-slate-400">Chưa có dữ liệu hiển thị</p>
                      <p className="text-sm">Nhấn nút "Tạo hồ sơ / Phân tích" để bắt đầu</p>
                    </div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer Info */}
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg flex gap-3">
            <AlertCircle className="text-blue-600 shrink-0" size={20} />
            <div className="text-xs text-blue-800 space-y-1">
              <p className="font-bold uppercase tracking-wider">Lưu ý chuyên gia:</p>
              <p>Hồ sơ được tạo bởi AI dựa trên các quy chuẩn hiện hành (QCVN 01:2021/BXD, Nghị định 10/2021/NĐ-CP...). Người dùng cần kiểm tra lại các số liệu đặc thù của địa phương và dự án cụ thể trước khi nộp thẩm định chính thức.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
