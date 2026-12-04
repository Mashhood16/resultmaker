'use client'

import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export function StudentPerformanceChart({ breakdown }: { breakdown: Array<{ testName: string; percentage: number }> }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 60)
    return () => clearTimeout(timer)
  }, [])

  if (breakdown.length <= 1) {
    return (
      <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm text-center px-4">
        Need at least 2 tests to show progress trend.
      </div>
    )
  }

  if (!mounted) {
    return <div className="w-full h-[220px] sm:h-[240px] animate-pulse bg-card/40 rounded-xl" />
  }

  return (
    <div className="w-full h-[220px] sm:h-[240px] min-w-0">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={180}>
        <LineChart data={breakdown} margin={{ top: 10, right: 10, bottom: 5, left: -20 }}>
          <CartesianGrid stroke="#333" strokeDasharray="5 5" vertical={false} />
          <XAxis
            dataKey="testName"
            stroke="#666"
            tick={{ fill: '#888', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) => (typeof val === 'string' && val.length > 8 ? `${val.slice(0, 7)}…` : val)}
          />
          <YAxis
            stroke="#666"
            tick={{ fill: '#888', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            tickFormatter={(val) => `${val}%`}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }}
            itemStyle={{ color: '#34d399', fontWeight: 'bold' }}
            formatter={(val: any) => [`${val}%`, 'Score']}
          />
          <Line
            type="monotone"
            dataKey="percentage"
            stroke="#34d399"
            strokeWidth={3}
            dot={{ fill: '#34d399', r: 4 }}
            activeDot={{ r: 6, fill: '#fff' }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
