import React from 'react';

const Learn: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-lg">
        <h2 className="text-3xl font-bold text-white mb-6">什么是 VCP 形态？</h2>
        
        <div className="space-y-6 text-slate-300">
          <p className="text-lg">
            <strong className="text-emerald-400">波动收缩形态 (VCP, Volatility Contraction Pattern)</strong> 是由美国投资冠军 Mark Minervini 推广的一种图表形态。
            它代表了股票在大幅上涨后的一段盘整期，通过消化获利回吐的卖压，为下一轮上涨蓄势。
          </p>

          <div className="grid md:grid-cols-2 gap-6 my-8">
            <div className="bg-slate-900/50 p-5 rounded-lg border border-slate-600">
              <h3 className="text-xl font-semibold text-white mb-2">1. 价格收缩 (Contraction of Price)</h3>
              <p>
                股价呈现一系列的波浪式回调，每一次回调的幅度都比上一次更小。
                通常，你会看到 2 到 4 次收缩 (T)。
              </p>
              <ul className="list-disc list-inside mt-2 text-sm text-slate-400">
                <li>第一次收缩：约 -20% 回调</li>
                <li>第二次收缩：约 -10% 回调</li>
                <li>第三次收缩：约 -5% 回调 (非常紧凑！)</li>
              </ul>
            </div>
            
            <div className="bg-slate-900/50 p-5 rounded-lg border border-slate-600">
              <h3 className="text-xl font-semibold text-white mb-2">2. 成交量收缩 (Contraction of Volume)</h3>
              <p>
                随着价格波动收窄（图表向右发展），成交量应该急剧萎缩。
                这表明抛压已经耗尽，市场供应量变得稀缺。
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-semibold text-white mb-3">关键突破点 (The Pivot Point)</h3>
            <p>
              买入点通常出现在股价伴随放大的成交量，突破最后一次最紧凑收缩区域的阻力位时。
              这通常被称为“最小阻力线”。
            </p>
          </div>

          <div className="bg-emerald-900/20 border border-emerald-500/30 p-4 rounded-lg mt-6">
            <h4 className="font-bold text-emerald-400 mb-1">提示 (Tip)</h4>
            <p className="text-sm">
              在寻找 VCP 形态之前，请务必确保该股票处于 <span className="font-bold text-white">第二阶段上升趋势 (Stage 2 Uptrend)</span>（股价位于 200 日移动平均线上方）。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Learn;