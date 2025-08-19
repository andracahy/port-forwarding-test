import { NextResponse } from 'next/server';

// Global storage untuk active streams (dalam production sebaiknya gunakan Redis)
const activeStreams = new Map();
let globalStats = {
  totalConnections: 0,
  activeConnections: 0,
  bytesTransferred: 0,
  activeForwards: 0
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const streamId = searchParams.get('id') || Math.random().toString(36).substr(2, 9);
  
  // Create readable stream for SSE
  const encoder = new TextEncoder();
  
  const stream = new ReadableStream({
    start(controller) {
      // Store reference untuk cleanup
      activeStreams.set(streamId, controller);
      
      // Send initial connection message
      const initialData = `data: ${JSON.stringify({
        type: 'connected',
        streamId,
        timestamp: new Date().toISOString(),
        stats: globalStats
      })}\n\n`;
      
      controller.enqueue(encoder.encode(initialData));
      
      // Send periodic stats updates
      const statsInterval = setInterval(() => {
        try {
          const statsData = `data: ${JSON.stringify({
            type: 'stats',
            data: globalStats,
            timestamp: new Date().toISOString()
          })}\n\n`;
          
          controller.enqueue(encoder.encode(statsData));
        } catch (error) {
          console.error('Error sending stats:', error);
          clearInterval(statsInterval);
        }
      }, 5000);
      
      // Cleanup pada connection close
      const cleanup = () => {
        clearInterval(statsInterval);
        activeStreams.delete(streamId);
        globalStats.activeConnections = Math.max(0, globalStats.activeConnections - 1);
      };
      
      // Handle client disconnect
      request.signal?.addEventListener('abort', cleanup);
      
      // Track active connection
      globalStats.activeConnections++;
      globalStats.totalConnections++;
    },
    
    cancel() {
      // Cleanup when stream is cancelled
      activeStreams.delete(streamId);
      globalStats.activeConnections = Math.max(0, globalStats.activeConnections - 1);
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

// Utility function untuk broadcast message ke semua active streams
export function broadcastToStreams(message) {
  const encoder = new TextEncoder();
  const data = `data: ${JSON.stringify(message)}\n\n`;
  const encoded = encoder.encode(data);
  
  for (const [streamId, controller] of activeStreams) {
    try {
      controller.enqueue(encoded);
    } catch (error) {
      console.error(`Error broadcasting to stream ${streamId}:`, error);
      // Remove failed stream
      activeStreams.delete(streamId);
    }
  }
}

// Utility function untuk update global stats
export function updateGlobalStats(newStats) {
  globalStats = { ...globalStats, ...newStats };
  broadcastToStreams({
    type: 'stats',
    data: globalStats,
    timestamp: new Date().toISOString()
  });
}

// Export stats untuk access dari other modules
export function getGlobalStats() {
  return globalStats;
}

export function getActiveStreamCount() {
  return activeStreams.size;
}