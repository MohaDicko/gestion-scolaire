'use client';

import React from 'react';
import { TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer 
} from 'recharts';

const REVENUE_DATA = [
  { name: 'Sep', recettes: 1200000, dépenses: 480000 },
  { name: 'Oct', recettes: 2100000, dépenses: 650000 },
  { name: 'Nov', recettes: 1800000, dépenses: 720000 },
  { name: 'Déc', recettes: 2800000, dépenses: 900000 },
  { name: 'Jan', recettes: 2400000, dépenses: 580000 },
  { name: 'Fév', recettes: 3200000, dépenses: 810000 },
  { name: 'Mar', recettes: 3800000, dépenses: 950000 },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 shadow-md">
        <p className="text-[11px] font-semibold mb-2 text-slate-500 dark:text-slate-400">{label}</p>
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-4 mb-1 last:mb-0 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-xs" style={{ backgroundColor: p.color }} />
              <span className="text-slate-600 dark:text-slate-300 font-medium">{p.name}</span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {(p.value / 1000000).toFixed(2)}M FCFA
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function FinanceChart({ isLoading }: { isLoading: boolean }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Flux de Trésorerie</h2>
            <span className="text-xs text-slate-400 font-normal">• Recettes vs Dépenses</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Évolution mensuelle des encaissements et décaissements</p>
        </div>
        
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/50">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <span className="text-emerald-800 dark:text-emerald-300 font-bold">Recettes (+18%)</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/50">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-amber-800 dark:text-amber-300 font-bold">Dépenses</span>
          </div>
        </div>
      </div>
      
      <div className="h-[280px] w-full pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={REVENUE_DATA} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRec" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#059669" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#059669" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="colorDep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d97706" stopOpacity={0.20} />
                <stop offset="100%" stopColor="#d97706" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
            <XAxis 
              dataKey="name" 
              stroke="#64748b" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false} 
              dy={10}
            />
            <YAxis 
              stroke="#64748b" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false} 
              tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
              dx={-5}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#10b981', strokeWidth: 1.5, strokeDasharray: '3 3' }} />
            
            <Area 
              type="monotone" 
              name="Recettes" 
              dataKey="recettes" 
              stroke="#059669" 
              strokeWidth={2.5} 
              fillOpacity={1} 
              fill="url(#colorRec)" 
            />
            <Area 
              type="monotone" 
              name="Dépenses" 
              dataKey="dépenses" 
              stroke="#d97706" 
              strokeWidth={2} 
              strokeDasharray="4 4"
              fillOpacity={1} 
              fill="url(#colorDep)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
