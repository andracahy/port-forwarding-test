import { NextResponse } from 'next/server';
import { getGlobalStats, getActiveStreamCount } from '../stream/route.js';
import si from 'systeminformation';

export async function GET() {
  try {
    const stats = getGlobalStats();
    
    // Get system information
    const [cpu, memory] = await Promise.all([
      si.currentLoad().catch(() => ({ currentload: 0 })),
      si.mem().catch(() => ({ total: 0, used: 0, free: 0 }))
    ]);
    
    const systemStats = {
      cpu: {
        usage: Math.round(cpu.currentload || 0)
      },
      memory: {
        total: memory.total || 0,
        used: memory.used || 0,
        free: memory.free || 0,
        usage: memory.total > 0 ? Math.round((memory.used / memory.total) * 100) : 0
      },
      server: {
        uptime: process.uptime(),
        nodeVersion: process.version,
        platform: process.platform,
        activeStreams: getActiveStreamCount()
      }
    };
    
    return NextResponse.json({
      ...stats,
      system: systemStats,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Failed to get stats:', error);
    
    return NextResponse.json({
      error: 'Failed to get statistics',
      details: error.message
    }, { status: 500 });
  }
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
}