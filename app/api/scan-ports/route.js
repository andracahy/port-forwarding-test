import { NextResponse } from 'next/server';
import PortChecker from '../../../lib/PortChecker.js';
import { broadcastToStreams } from '../stream/route.js';

const portChecker = new PortChecker();

export async function POST(request) {
  try {
    const body = await request.json();
    const { host, scanType, startPort, endPort, ports, protocol = 'tcp' } = body;
    
    if (!host) {
      return NextResponse.json({
        error: 'Host is required'
      }, { status: 400 });
    }
    
    let portsToScan = [];
    
    switch (scanType) {
      case 'common':
        portsToScan = portChecker.getCommonPorts(protocol);
        break;
        
      case 'range':
        if (!startPort || !endPort || startPort > endPort) {
          return NextResponse.json({
            error: 'Valid port range is required'
          }, { status: 400 });
        }
        
        if (endPort - startPort > 100) {
          return NextResponse.json({
            error: 'Port range too large. Maximum: 100 ports'
          }, { status: 400 });
        }
        
        for (let port = startPort; port <= endPort; port++) {
          portsToScan.push(port);
        }
        break;
        
      case 'custom':
        if (!ports || !Array.isArray(ports)) {
          return NextResponse.json({
            error: 'Custom ports array is required'
          }, { status: 400 });
        }
        portsToScan = ports.filter(p => p >= 1 && p <= 65535);
        break;
        
      default:
        return NextResponse.json({
          error: 'Invalid scan type'
        }, { status: 400 });
    }
    
    // Start scan with progress broadcasting
    const scanStarted = Date.now();
    
    broadcastToStreams({
      type: 'scanStarted',
      data: {
        host,
        scanType,
        totalPorts: portsToScan.length,
        protocol
      },
      timestamp: new Date().toISOString()
    });
    
    const results = await portChecker.scanPorts(
      host, 
      portsToScan, 
      protocol, 
      (progress, completed, total) => {
        // Broadcast progress via SSE
        broadcastToStreams({
          type: 'scanProgress',
          data: {
            progress,
            completed,
            total,
            host
          },
          timestamp: new Date().toISOString()
        });
      }
    );
    
    const scanDuration = Date.now() - scanStarted;
    const openPorts = results.filter(r => r.isOpen);
    
    // Broadcast completion
    broadcastToStreams({
      type: 'scanComplete',
      data: {
        host,
        results,
        summary: {
          totalScanned: results.length,
          openPorts: openPorts.length,
          closedPorts: results.length - openPorts.length,
          duration: scanDuration
        }
      },
      timestamp: new Date().toISOString()
    });
    
    return NextResponse.json({
      success: true,
      host,
      scanType,
      protocol,
      results,
      summary: {
        totalScanned: results.length,
        openPorts: openPorts.length,
        closedPorts: results.length - openPorts.length,
        duration: scanDuration
      }
    });
    
  } catch (error) {
    console.error('Port scan failed:', error);
    
    broadcastToStreams({
      type: 'scanError',
      data: {
        error: error.message
      },
      timestamp: new Date().toISOString()
    });
    
    return NextResponse.json({
      error: 'Port scan failed',
      details: error.message
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Port scanner API endpoint',
    supportedScanTypes: ['common', 'range', 'custom'],
    supportedProtocols: ['tcp', 'udp'],
    limits: {
      maxPortsPerScan: 100,
      maxRangeSize: 100
    }
  });
}