import React, { useState } from 'react';
import { ViewState } from './types';
import Scanner from './components/Scanner';
import ChartAnalyzer from './components/ChartAnalyzer';
import Learn from './components/Learn';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>(ViewState.SCANNER);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-gradient-to-tr from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center font-bold text-slate-900">
               V
             </div>
             <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-200">
               VCP 美股猎手
             </h1>
          </div>
          
          <nav className="flex space-x-1 bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setView(ViewState.SCANNER)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                view === ViewState.SCANNER 
                  ? 'bg-slate-700 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              选股器
            </button>
            <button
              onClick={() => setView(ViewState.ANALYZER)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                view === ViewState.ANALYZER 
                  ? 'bg-slate-700 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              图表分析
            </button>
            <button
              onClick={() => setView(ViewState.LEARN)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                view === ViewState.LEARN 
                  ? 'bg-slate-700 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              学习
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4 sm:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8 text-center">
            {view === ViewState.SCANNER && (
              <h2 className="text-3xl font-bold text-white tracking-tight">
                寻找下一个 <span className="text-emerald-400">超级大牛股</span>。
              </h2>
            )}
            {view === ViewState.ANALYZER && (
              <h2 className="text-3xl font-bold text-white tracking-tight">
                验证你的 <span className="text-purple-400">图表形态</span>。
              </h2>
            )}
            {view === ViewState.LEARN && (
              <h2 className="text-3xl font-bold text-white tracking-tight">
                掌握 <span className="text-blue-400">交易方法论</span>。
              </h2>
            )}
          </div>

          <div className="transition-opacity duration-300">
            {view === ViewState.SCANNER && <Scanner />}
            {view === ViewState.ANALYZER && <ChartAnalyzer />}
            {view === ViewState.LEARN && <Learn />}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-6 mt-12">
        <div className="max-w-6xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p className="mb-2">Powered by Google Gemini 2.0 Flash</p>
          <p className="text-xs text-slate-600">
            免责声明：本应用程序仅供教育和信息参考，不构成财务建议。
            股票交易涉及风险。在做出任何投资决定之前，请自行进行尽职调查。
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;