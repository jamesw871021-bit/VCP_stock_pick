import React, { useState, useEffect, useRef } from 'react';
import { scanForVCPStocks } from '../services/geminiService';
import { GroundingChunk, VCPStockData } from '../types';
import { createChart, ColorType, LineStyle, CrosshairMode } from 'lightweight-charts';

// ----- Utilities for Data Fetching -----

// Simple Simple Moving Average calculation
function calculateSMA(data: any[], count: number) {
  const avg = (data: any[]) => data.reduce((a, b) => a + b, 0) / data.length;
  const result = [];
  for (let i = 0; i < data.length; i++) {
    if (i < count - 1) {
      result.push({ time: data[i].time, value: NaN });
      continue;
    }
    const slice = data.slice(i - count + 1, i + 1);
    const val = avg(slice.map(d => d.close));
    result.push({ time: data[i].time, value: val });
  }
  return result;
}

const fetchStockData = async (symbol: string) => {
  try {
    // Using a CORS proxy to fetch Yahoo Finance data
    // Note: This is a publicly available proxy, might have rate limits.
    const proxyUrl = 'https://corsproxy.io/?'; 
    const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=2y`;
    
    const response = await fetch(proxyUrl + encodeURIComponent(targetUrl));
    const json = await response.json();
    
    const result = json.chart.result[0];
    const quote = result.indicators.quote[0];
    const timestamps = result.timestamp;
    
    const data = timestamps.map((t: number, i: number) => ({
      time: t, // lightweight-charts handles unix timestamp (seconds)
      open: quote.open[i],
      high: quote.high[i],
      low: quote.low[i],
      close: quote.close[i],
      volume: quote.volume[i]
    })).filter((d: any) => d.open != null && d.close != null); // filter nulls
    
    return data;
  } catch (e) {
    console.error("Failed to fetch data", e);
    return null;
  }
};

// ----- Components -----

// Fallback TradingView Widget
const TradingViewWidget: React.FC<{ symbol: string }> = ({ symbol }) => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    container.current.innerHTML = "";
    const widgetDiv = document.createElement("div");
    widgetDiv.className = "tradingview-widget-container__widget";
    widgetDiv.style.height = "100%";
    widgetDiv.style.width = "100%";
    container.current.appendChild(widgetDiv);

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      "autosize": true,
      "symbol": symbol,
      "interval": "D",
      "timezone": "Etc/UTC",
      "theme": "dark",
      "style": "1",
      "locale": "zh_CN",
      "enable_publishing": false,
      "hide_top_toolbar": false,
      "save_image": false,
      "hide_volume": false,
      "support_host": "https://www.tradingview.com"
    });
    container.current.appendChild(script);
  }, [symbol]);

  return <div className="tradingview-widget-container h-[500px] w-full rounded-lg overflow-hidden border border-slate-700 bg-slate-900" ref={container} />;
};

// Custom VCP Chart with Drawings
const VCPChart: React.FC<{ symbol: string; pivotPrice?: number }> = ({ symbol, pivotPrice }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState(false);

  useEffect(() => {
    let chart: any = null;

    const initChart = async () => {
      setLoading(true);
      setDataError(false);

      const rawData = await fetchStockData(symbol);
      if (!rawData || rawData.length === 0) {
        setDataError(true);
        setLoading(false);
        return;
      }

      if (containerRef.current) {
        containerRef.current.innerHTML = '';
        
        // 1. Create Chart
        chart = createChart(containerRef.current, {
          layout: { 
            background: { type: ColorType.Solid, color: '#0f172a' }, 
            textColor: '#94a3b8', 
          },
          grid: {
            vertLines: { color: '#1e293b' },
            horzLines: { color: '#1e293b' },
          },
          width: containerRef.current.clientWidth,
          height: 500,
          crosshair: {
            mode: CrosshairMode.Normal,
          },
          timeScale: {
            borderColor: '#334155',
          }
        });

        // 2. Add Candlestick Series
        const candleSeries = chart.addCandlestickSeries({
          upColor: '#10b981', // Emerald 500
          downColor: '#ef4444', // Red 500
          borderVisible: false,
          wickUpColor: '#10b981',
          wickDownColor: '#ef4444',
        });
        candleSeries.setData(rawData);

        // 3. Add Volume Series (Histogram)
        const volumeSeries = chart.addHistogramSeries({
          color: '#334155',
          priceFormat: { type: 'volume' },
          priceScaleId: '', // Overlay on main chart (but formatted as volume)
        });
        volumeSeries.priceScale().applyOptions({
           scaleMargins: { top: 0.8, bottom: 0 },
        });
        const volData = rawData.map((d: any) => ({
          time: d.time,
          value: d.volume,
          color: d.close >= d.open ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'
        }));
        volumeSeries.setData(volData);

        // 4. Add Moving Averages (Stage 2 Criteria)
        const sma50Data = calculateSMA(rawData, 50);
        const sma50 = chart.addLineSeries({ color: '#3b82f6', lineWidth: 1, title: '50 MA' });
        sma50.setData(sma50Data.filter((d: any) => !isNaN(d.value)));

        const sma200Data = calculateSMA(rawData, 200);
        const sma200 = chart.addLineSeries({ color: '#f59e0b', lineWidth: 2, title: '200 MA' }); // Gold for 200MA
        sma200.setData(sma200Data.filter((d: any) => !isNaN(d.value)));

        // 5. Draw Pivot Point Line (VCP Feature)
        if (pivotPrice) {
          const pivotLine = chart.addLineSeries({
             color: '#d946ef', // Fuchsia
             lineWidth: 1,
             lineStyle: LineStyle.Dashed,
             title: 'Pivot Point',
             crosshairMarkerVisible: false,
             lastValueVisible: true,
             priceLineVisible: false,
          });
          // Create a straight line data series for the visible range or just use CreatePriceLine
          // Actually, createPriceLine is better for a static horizontal level on the series.
          
          candleSeries.createPriceLine({
            price: pivotPrice,
            color: '#d946ef',
            lineWidth: 2,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: 'VCP Pivot',
          });
        }

        // Fit Content
        chart.timeScale().fitContent();

        // Handle Resize
        const handleResize = () => {
          if (containerRef.current && chart) {
            chart.applyOptions({ width: containerRef.current.clientWidth });
          }
        };
        window.addEventListener('resize', handleResize);
        
        setLoading(false);
      }
    };

    initChart();

    return () => {
      window.removeEventListener('resize', () => {});
      if (chart) {
        chart.remove();
      }
    };
  }, [symbol, pivotPrice]);

  if (dataError) {
    return (
      <div className="h-[500px] w-full rounded-lg border border-slate-700 bg-slate-900 flex flex-col items-center justify-center p-4">
        <p className="text-slate-400 mb-2">无法获取详细数据进行绘图，切换到标准视图...</p>
        <TradingViewWidget symbol={symbol} />
      </div>
    );
  }

  return (
    <div className="relative h-[500px] w-full rounded-lg overflow-hidden border border-slate-700 bg-slate-900">
      {loading && (
        <div className="absolute inset-0 bg-slate-900 z-10 flex items-center justify-center">
          <svg className="animate-spin h-8 w-8 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />
      <div className="absolute top-2 left-2 z-20 bg-slate-800/80 backdrop-blur px-3 py-1.5 rounded border border-slate-600 shadow-sm pointer-events-none">
         <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Price</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-blue-500"></span> 50 MA</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-amber-500"></span> 200 MA</span>
            {pivotPrice && <span className="flex items-center gap-1"><span className="w-3 h-0.5 border-t border-dashed border-fuchsia-500"></span> Pivot ${pivotPrice}</span>}
         </div>
      </div>
    </div>
  );
};

const Scanner: React.FC = () => {
  const [sector, setSector] = useState('');
  const [marketCap, setMarketCap] = useState('Any');
  const [loading, setLoading] = useState(false);
  const [stocks, setStocks] = useState<VCPStockData[]>([]);
  const [sources, setSources] = useState<GroundingChunk[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async () => {
    setLoading(true);
    setError(null);
    setStocks([]);
    setSources([]);
    
    try {
      const { stocks: resultStocks, sources: groundingSources } = await scanForVCPStocks(marketCap, sector);
      if (resultStocks.length === 0) {
        setError("AI 未能返回有效的股票数据，请尝试放宽搜索条件或重试。");
      } else {
        setStocks(resultStocks);
        setSources(groundingSources);
      }
    } catch (err: any) {
      setError(err.message || "扫描过程中发生错误。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Search Controls */}
      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
        <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          实时 VCP 选股器
        </h2>
        <p className="text-slate-400 mb-6">
          AI 实时扫描市场新闻和数据，寻找符合波动收缩形态的标的，并尝试自动绘制关键突破点 (Pivot) 和均线趋势。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">市值</label>
            <select 
              value={marketCap}
              onChange={(e) => setMarketCap(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
            >
              <option value="Any">不限</option>
              <option value="Large Cap">大盘股 (> $10B)</option>
              <option value="Mid Cap">中盘股 ($2B - $10B)</option>
              <option value="Small Cap">小盘股 (&lt; $2B)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">板块 (可选)</label>
            <input 
              type="text" 
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder="例如：科技, AI, 生物医药"
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
            />
          </div>
        </div>

        <button 
          onClick={handleScan}
          disabled={loading}
          className={`w-full py-4 rounded-lg font-bold text-lg transition-all ${
            loading 
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
              : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/20'
          }`}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              正在扫描市场...
            </span>
          ) : (
            "开始扫描"
          )}
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-200 p-4 rounded-lg">
          {error}
        </div>
      )}

      {/* Results List */}
      <div className="space-y-12">
        {stocks.map((stock, idx) => (
          <div key={idx} className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-2xl animate-fade-in">
            {/* Header / Info Section */}
            <div className="p-6 border-b border-slate-700 bg-slate-800/50">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-3xl font-bold text-white flex items-center gap-3">
                    {stock.symbol}
                    <span className="text-base font-normal text-slate-400 px-2 py-0.5 bg-slate-700 rounded-full">{stock.name}</span>
                  </h3>
                  <div className="mt-2 text-slate-300 text-sm leading-relaxed max-w-2xl">
                    {stock.reasoning}
                  </div>
                </div>
                
                {/* VCP Key Metrics Box */}
                <div className="flex-shrink-0 bg-slate-900/80 p-4 rounded-lg border border-slate-600 min-w-[200px]">
                  <div className="mb-3">
                    <span className="block text-xs text-slate-400 uppercase tracking-wider">关键突破点 (Pivot)</span>
                    <span className="text-xl font-bold text-emerald-400">{stock.pivot_point}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-400 uppercase tracking-wider">收缩结构</span>
                    <span className="text-sm font-semibold text-blue-300">{stock.contractions}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Chart Section */}
            <div className="p-1 bg-black min-h-[500px]">
               {/* 
                  Using VCPChart which uses lightweight-charts to draw custom lines.
                  Passing pivotPrice from Gemini analysis to draw the line.
               */}
               <VCPChart symbol={stock.symbol} pivotPrice={stock.pivot_price} />
            </div>
          </div>
        ))}
      </div>
          
      {sources.length > 0 && (
        <div className="mt-8 pt-6 border-t border-slate-800 text-center">
          <h4 className="text-sm font-semibold text-slate-500 mb-3">扫描数据来源</h4>
          <div className="flex flex-wrap justify-center gap-2">
            {sources.map((source, idx) => {
              if (!source.web?.uri) return null;
              return (
                <a 
                  key={idx} 
                  href={source.web.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-slate-600 hover:text-emerald-500 underline transition-colors"
                >
                  {source.web.title || "Source"}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Scanner;