'use client';

import { useState, useEffect, useRef } from 'react';

export default function PortForwardingTool() {
  // State management
  const [currentTab, setCurrentTab] = useState('port-checker');
  const [scanning, setScanning] = useState(false);
  const [stats, setStats] = useState({
    totalConnections: 0,
    activeConnections: 0,
    bytesTransferred: 0,
    activeForwards: 0
  });
  const [scanResults, setScanResults] = useState([]);
  const [scanProgress, setScanProgress] = useState({ progress: 0, completed: 0, total: 0 });
  const [showProgress, setShowProgress] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  
  // Form states
  const [checkForm, setCheckForm] = useState({
    host: 'google.com',
    port: '80',
    protocol: 'tcp'
  });
  
  const [scanForm, setScanForm] = useState({
    host: 'google.com',
    scanType: 'common',
    startPort: '1',
    endPort: '1000',
    customPorts: '80,443,8080,8443'
  });

  // SSE connection
  const eventSourceRef = useRef(null);

  // Initialize SSE connection
  useEffect(() => {
    const connectSSE = () => {
      const eventSource = new EventSource('/api/stream');
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        console.log('SSE Connected');
        setConnectionStatus('connected');
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleSSEMessage(data);
        } catch (error) {
          console.error('Error parsing SSE message:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('SSE Error:', error);
        setConnectionStatus('disconnected');
        
        // Reconnect after 3 seconds
        setTimeout(() => {
          if (eventSourceRef.current?.readyState === EventSource.CLOSED) {
            connectSSE();
          }
        }, 3000);
      };
    };

    connectSSE();

    // Cleanup on component unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // Handle SSE messages
  const handleSSEMessage = (data) => {
    console.log('SSE Message:', data);
    
    switch (data.type) {
      case 'connected':
        setConnectionStatus('connected');
        if (data.stats) {
          setStats(data.stats);
        }
        break;
        
      case 'stats':
        setStats(data.data);
        break;
        
      case 'portCheckResult':
        displayPortResult(data.data);
        break;
        
      case 'scanStarted':
        setScanning(true);
        setShowProgress(true);
        setScanResults([]);
        setScanProgress({ progress: 0, completed: 0, total: data.data.totalPorts });
        break;
        
      case 'scanProgress':
        setScanProgress({
          progress: data.data.progress,
          completed: data.data.completed,
          total: data.data.total
        });
        break;
        
      case 'scanComplete':
        setScanning(false);
        setShowProgress(false);
        setScanResults(data.data.results);
        setScanProgress({ progress: 100, completed: data.data.results.length, total: data.data.results.length });
        break;
        
      case 'scanError':
        setScanning(false);
        setShowProgress(false);
        alert('Scan error: ' + data.data.error);
        break;
        
      default:
        console.log('Unknown SSE message type:', data.type);
    }
  };

  // Single port check
  const checkSinglePort = async () => {
    if (!checkForm.host || !checkForm.port) {
      alert('Please enter both host and port');
      return;
    }

    setScanResults([]);
    setShowProgress(true);
    setScanProgress({ progress: 0, completed: 0, total: 1 });

    try {
      const response = await fetch('/api/check-port', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: checkForm.host,
          port: parseInt(checkForm.port),
          protocol: checkForm.protocol
        })
      });

      const result = await response.json();
      if (response.ok) {
        displayPortResult(result);
      } else {
        alert('Error: ' + result.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    } finally {
      setShowProgress(false);
    }
  };

  // Port scanning
  const scanPorts = async () => {
    if (scanning) return;

    if (!scanForm.host) {
      alert('Please enter a host');
      return;
    }

    let requestBody = { 
      host: scanForm.host, 
      scanType: scanForm.scanType 
    };

    if (scanForm.scanType === 'range') {
      const startPort = parseInt(scanForm.startPort);
      const endPort = parseInt(scanForm.endPort);
      
      if (!startPort || !endPort || startPort > endPort) {
        alert('Please enter valid port range');
        return;
      }
      
      requestBody.startPort = startPort;
      requestBody.endPort = endPort;
    } else if (scanForm.scanType === 'custom') {
      if (!scanForm.customPorts) {
        alert('Please enter custom ports');
        return;
      }
      
      requestBody.ports = scanForm.customPorts
        .split(',')
        .map(p => parseInt(p.trim()))
        .filter(p => p > 0 && p <= 65535);
    }

    try {
      const response = await fetch('/api/scan-ports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const error = await response.json();
        alert('Scan failed: ' + error.error);
      }
    } catch (error) {
      alert('Scan failed: ' + error.message);
    }
  };

  // Display port result
  const displayPortResult = (result) => {
    setScanResults(prev => [result, ...prev]);
  };

  // Get service name
  const getServiceName = (port, protocol) => {
    const services = {
      tcp: {
        21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS',
        80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 993: 'IMAPS',
        995: 'POP3S', 1723: 'PPTP', 3306: 'MySQL', 3389: 'RDP',
        5432: 'PostgreSQL', 5900: 'VNC', 8080: 'HTTP-Alt', 8443: 'HTTPS-Alt'
      },
      udp: {
        53: 'DNS', 67: 'DHCP Server', 68: 'DHCP Client', 69: 'TFTP',
        123: 'NTP', 161: 'SNMP', 162: 'SNMP Trap', 500: 'IPSec',
        514: 'Syslog', 1900: 'UPnP'
      }
    };
    return services[protocol]?.[port] || '';
  };

  // Format bytes
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="container">
      {/* Header */}
      <div className="header">
        <h1>🌐 Port Forwarding Tool</h1>
        <p>Powerful network port management and monitoring - SSE Powered</p>
      </div>

      {/* Statistics */}
      <div className="stats">
        <div className="stat-card">
          <div className="number">{stats.activeForwards || 0}</div>
          <div className="label">Active Forwards</div>
        </div>
        <div className="stat-card">
          <div className="number">{stats.totalConnections || 0}</div>
          <div className="label">Total Connections</div>
        </div>
        <div className="stat-card">
          <div className="number">{formatBytes(stats.bytesTransferred || 0)}</div>
          <div className="label">Data Transferred</div>
        </div>
        <div className="stat-card">
          <div className="number">
            <span className={`status ${connectionStatus === 'connected' ? 'online' : 'offline'}`}>
              {connectionStatus === 'connected' ? 'Online' : 'Offline'}
            </span>
          </div>
          <div className="label">SSE Status</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button 
          className={`tab ${currentTab === 'port-checker' ? 'active' : ''}`}
          onClick={() => setCurrentTab('port-checker')}
        >
          🔍 Port Checker
        </button>
        <button 
          className={`tab ${currentTab === 'monitor' ? 'active' : ''}`}
          onClick={() => setCurrentTab('monitor')}
        >
          📊 Monitor
        </button>
      </div>

      {/* Port Checker Tab */}
      {currentTab === 'port-checker' && (
        <div className="tab-content">
          <div className="main-content">
            {/* Single Port Check */}
            <div className="card">
              <h2>🔍 Port Checker</h2>
              <div className="form-group">
                <label htmlFor="checkHost">Target Host:</label>
                <input
                  type="text"
                  id="checkHost"
                  placeholder="example.com or 192.168.1.1"
                  value={checkForm.host}
                  onChange={(e) => setCheckForm({...checkForm, host: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label htmlFor="checkPort">Port:</label>
                <input
                  type="number"
                  id="checkPort"
                  placeholder="80"
                  min="1"
                  max="65535"
                  value={checkForm.port}
                  onChange={(e) => setCheckForm({...checkForm, port: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label htmlFor="checkProtocol">Protocol:</label>
                <select
                  id="checkProtocol"
                  value={checkForm.protocol}
                  onChange={(e) => setCheckForm({...checkForm, protocol: e.target.value})}
                >
                  <option value="tcp">TCP</option>
                  <option value="udp">UDP</option>
                </select>
              </div>
              <button className="btn" onClick={checkSinglePort}>
                🔍 Check Port
              </button>
            </div>

            {/* Port Scanner */}
            <div className="card">
              <h2>📡 Port Scanner</h2>
              <div className="form-group">
                <label htmlFor="scanHost">Target Host:</label>
                <input
                  type="text"
                  id="scanHost"
                  placeholder="example.com or 192.168.1.1"
                  value={scanForm.host}
                  onChange={(e) => setScanForm({...scanForm, host: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label htmlFor="scanType">Scan Type:</label>
                <select
                  id="scanType"
                  value={scanForm.scanType}
                  onChange={(e) => setScanForm({...scanForm, scanType: e.target.value})}
                >
                  <option value="common">Common Ports</option>
                  <option value="range">Port Range</option>
                  <option value="custom">Custom Ports</option>
                </select>
              </div>
              
              {scanForm.scanType === 'range' && (
                <div className="form-group">
                  <label>Port Range:</label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      type="number"
                      placeholder="Start"
                      min="1"
                      max="65535"
                      value={scanForm.startPort}
                      onChange={(e) => setScanForm({...scanForm, startPort: e.target.value})}
                    />
                    <input
                      type="number"
                      placeholder="End"
                      min="1"
                      max="65535"
                      value={scanForm.endPort}
                      onChange={(e) => setScanForm({...scanForm, endPort: e.target.value})}
                    />
                  </div>
                </div>
              )}
              
              {scanForm.scanType === 'custom' && (
                <div className="form-group">
                  <label htmlFor="customPorts">Custom Ports (comma-separated):</label>
                  <input
                    type="text"
                    id="customPorts"
                    placeholder="80,443,8080,8443"
                    value={scanForm.customPorts}
                    onChange={(e) => setScanForm({...scanForm, customPorts: e.target.value})}
                  />
                </div>
              )}
              
              <button 
                className="btn" 
                onClick={scanPorts}
                disabled={scanning}
              >
                {scanning ? '⏳ Scanning...' : '🚀 Start Scan'}
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="results">
            <h3>📋 Results</h3>
            
            {showProgress && (
              <div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${scanProgress.progress}%` }}
                  ></div>
                </div>
                <div>
                  Progress: {scanProgress.progress}% ({scanProgress.completed}/{scanProgress.total})
                </div>
              </div>
            )}

            <div>
              {scanResults.length === 0 ? (
                <div className="result-item">No results yet</div>
              ) : (
                scanResults.map((result, index) => {
                  const serviceName = getServiceName(result.port, result.protocol);
                  return (
                    <div key={index} className={`result-item ${result.isOpen ? 'open' : 'closed'}`}>
                      <div>
                        <strong>{result.host}:{result.port}/{result.protocol}</strong>
                        {serviceName && <><br /><small>{serviceName}</small></>}
                      </div>
                      <div>
                        <span className={`status ${result.isOpen ? 'online' : 'offline'}`}>
                          {result.isOpen ? 'OPEN' : 'CLOSED'}
                        </span>
                        <small> ({result.responseTime}ms)</small>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Monitor Tab */}
      {currentTab === 'monitor' && (
        <div className="tab-content">
          <div className="card">
            <h2>📊 System Monitor</h2>
            <div className="stats">
              <div className="stat-card">
                <div className="number">{stats.activeConnections || 0}</div>
                <div className="label">Active SSE Connections</div>
              </div>
              <div className="stat-card">
                <div className="number">{connectionStatus === 'connected' ? '✅' : '❌'}</div>
                <div className="label">SSE Connection</div>
              </div>
              <div className="stat-card">
                <div className="number">{stats.totalConnections || 0}</div>
                <div className="label">Total Connections</div>
              </div>
              <div className="stat-card">
                <div className="number">Next.js</div>
                <div className="label">Framework</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}