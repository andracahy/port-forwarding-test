import { NextResponse } from 'next/server';
import PortChecker from '../../../lib/PortChecker.js';
import { broadcastToStreams } from '../stream/route.js';

const portChecker = new PortChecker();

export async function POST(request) {
  try {
    const body = await request.json();
    const { host, port, protocol = 'tcp' } = body;
    
    // Validation
    if (!host || !port) {
      return NextResponse.json({
        error: 'Host and port are required'
      }, { status: 400 });
    }
    
    if (port < 1 || port > 65535) {
      return NextResponse.json({
        error: 'Port must be between 1 and 65535'
      }, { status: 400 });
    }
    
    // Perform port check
    const result = await portChecker.checkPort(host, port, protocol);
    
    // Broadcast result to SSE clients
    broadcastToStreams({
      type: 'portCheckResult',
      data: result,
      timestamp: new Date().toISOString()
    });
    
    return NextResponse.json(result);
    
  } catch (error) {
    console.error('Port check failed:', error);
    
    return NextResponse.json({
      error: 'Port check failed',
      details: error.message
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Port checker API endpoint',
    endpoints: {
      'POST /api/check-port': 'Check single port',
      'POST /api/scan-ports': 'Scan multiple ports'
    }
  });
}