"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { TrendingUp, TrendingDown, Activity, RefreshCcw } from "lucide-react";

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/etf-data");
        if (!res.ok) throw new Error("Failed to fetch data");
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="loader-container">
        <div className="spinner"></div>
        <p style={{ color: "var(--text-secondary)" }}>
          Analyzing ETF Rotation Metrics...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="loader-container">
        <p style={{ color: "var(--danger-color)" }}>Error: {error}</p>
      </div>
    );
  }

  const { data: etfData, ratios, recommendation } = data;

  // Formatting helper for currency
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
      minimumFractionDigits: 2,
    }).format(val);

  // Formatting date helper
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  // Prepare chart data combining values for visual comparison
  // Since dates are identical we can use any ETF's dates
  const vfvDates = etfData["VFV.TO"].dates;
  
  const chartData = vfvDates.map((d: any, i: number) => ({
    date: formatDate(d),
    VFV: etfData["VFV.TO"].closes[i],
    VIU: etfData["VIU.TO"].closes[i],
    VEE: etfData["VEE.TO"].closes[i],
    "VFV/VIU Ratio": ratios["VFV/VIU"][i],
    "VFV/VEE Ratio": ratios["VFV/VEE"][i],
  })).slice(-100); // Last 100 days for standard chart

  return (
    <div className="dashboard-container">
      <header className="header">
        <div>
          <h1 className="header-title">ETF Rotation Engine</h1>
          <p className="header-date">
            <RefreshCcw size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }}/>
            Last updated: {new Date().toLocaleDateString()}
          </p>
        </div>
      </header>

      {/* Recommendation Banner */}
      <div className="recommendation-banner">
        <div className="rec-content">
          <h2>Top Momentum Pick</h2>
          <div className="rec-ticker">{recommendation.symbol}</div>
          <p className="rec-reason">{recommendation.reasoning}</p>
        </div>
        <div className="rec-action">
          <span>50%</span>
          <p>Target Allocation</p>
        </div>
      </div>

      {/* Metrics Grid */}
      <h3 style={{ marginBottom: "1rem" }}>Current Indicators</h3>
      <div className="metrics-grid">
        {Object.keys(etfData).map((symbol) => {
          const metrics = etfData[symbol].metrics;
          const isUndervalued100 = metrics.currentPrice < metrics.sma100;
          const isUndervalued200 = metrics.currentPrice < metrics.sma200;
          const rsiColor = metrics.rsi < 30 ? "var(--success-color)" : metrics.rsi > 70 ? "var(--danger-color)" : "var(--text-primary)";

          return (
            <div className="metric-card" key={symbol}>
              <div className="card-header">
                <h3>{symbol.replace('.TO', '')}</h3>
                <span className="current-price">
                  {formatCurrency(metrics.currentPrice)}
                </span>
              </div>

              <div className="stats-row">
                <div className="stat-item">
                  <span className="stat-label">100-Day SMA</span>
                  <span className={`stat-val ${isUndervalued100 ? 'val-up' : 'val-down'}`}>
                    {formatCurrency(metrics.sma100)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">200-Day SMA</span>
                  <span className={`stat-val ${isUndervalued200 ? 'val-up' : 'val-down'}`}>
                    {formatCurrency(metrics.sma200)}
                  </span>
                </div>
              </div>

              <div className="stats-row">
                <div className="stat-item">
                  <span className="stat-label">RSI (14)</span>
                  <span className="stat-label" style={{ fontWeight: 600, color: rsiColor }}>
                    {metrics.rsi.toFixed(2)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">MACD</span>
                  <span className={`stat-val ${metrics.macd.histogram > 0 ? 'val-up' : 'val-down'}`}>
                    {metrics.macd.histogram > 0 ? <TrendingUp size={16}/> : <TrendingDown size={16}/>}
                    {metrics.macd.MACD?.toFixed(3) || 0}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)" }}>
                <span className="stat-label" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <Activity size={14} />
                  Status: 
                  <strong style={{ color: (isUndervalued100 || isUndervalued200) ? "var(--success-color)" : "var(--danger-color)"}}>
                    {(isUndervalued100 || isUndervalued200) ? " Undervalued (Below MA)" : " Overvalued (Above MA)"}
                  </strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="charts-grid">
        <div className="chart-container">
          <div className="chart-header">
            <h3>Price Action (Last 100 Days)</h3>
            <span className="indicator-badge">VFV vs VIU vs VEE</span>
          </div>
          <div style={{ width: "100%", height: 350 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a35" />
                <XAxis dataKey="date" stroke="#9a9cae" tick={{ fontSize: 12 }} />
                <YAxis stroke="#9a9cae" tick={{ fontSize: 12 }} domain={['auto', 'auto']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#18181c", borderColor: "#2a2a35", borderRadius: "8px" }}
                  itemStyle={{ fontSize: "14px", fontWeight: 500 }}
                />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="VFV" stroke="#6366f1" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="VIU" stroke="#10b981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="VEE" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-header">
            <h3>Relative Rotation Ratio</h3>
            <span className="indicator-badge">Ratio Spreads (VFV/VIU & VFV/VEE)</span>
          </div>
          <div style={{ width: "100%", height: 350 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a35" />
                <XAxis dataKey="date" stroke="#9a9cae" tick={{ fontSize: 12 }} />
                <YAxis stroke="#9a9cae" tick={{ fontSize: 12 }} domain={['auto', 'auto']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#18181c", borderColor: "#2a2a35", borderRadius: "8px" }}
                  itemStyle={{ fontSize: "14px", fontWeight: 500 }}
                />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="VFV/VIU Ratio" stroke="#ec4899" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="VFV/VEE Ratio" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
