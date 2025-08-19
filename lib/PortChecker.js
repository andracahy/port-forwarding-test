import net from 'net';
import dgram from 'dgram';

class PortChecker {
  constructor() {
    this.defaultTimeout = 2000;
    this.maxScanPorts = 100;
  }

  /**
   * Check if a specific port is open on a host
   * @param {string} host - Target host
   * @param {number} port - Target port
   * @param {string} protocol - Protocol (tcp/udp)
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<Object>} - Check result
   */
  async checkPort(host, port, protocol = 'tcp', timeout = this.defaultTimeout) {
    const startTime = Date.now();
    
    try {
      let result;
      
      if (protocol === 'tcp') {
        result = await this._checkTcpPort(host, port, timeout);
      } else if (protocol === 'udp') {
        result = await this._checkUdpPort(host, port, timeout);
      } else {
        throw new Error(`Unsupported protocol: ${protocol}`);
      }

      return {
        host,
        port,
        protocol,
        isOpen: result.isOpen,
        responseTime: result.responseTime,
        timestamp: new Date(),
        error: result.error
      };

    } catch (error) {
      return {
        host,
        port,
        protocol,
        isOpen: false,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        error: error.message
      };
    }
  }

  /**
   * Check TCP port
   */
  async _checkTcpPort(host, port, timeout) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const socket = new net.Socket();

      const cleanup = () => {
        socket.destroy();
      };

      const timer = setTimeout(() => {
        cleanup();
        resolve({
          isOpen: false,
          responseTime: timeout,
          error: 'Connection timeout'
        });
      }, timeout);

      socket.on('connect', () => {
        clearTimeout(timer);
        const responseTime = Date.now() - startTime;
        cleanup();
        resolve({
          isOpen: true,
          responseTime,
          error: null
        });
      });

      socket.on('error', (error) => {
        clearTimeout(timer);
        const responseTime = Date.now() - startTime;
        cleanup();
        resolve({
          isOpen: false,
          responseTime,
          error: error.code || error.message
        });
      });

      socket.connect(port, host);
    });
  }

  /**
   * Check UDP port (simplified check)
   */
  async _checkUdpPort(host, port, timeout) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const socket = dgram.createSocket('udp4');

      const cleanup = () => {
        try {
          socket.close();
        } catch (e) {}
      };

      const timer = setTimeout(() => {
        cleanup();
        resolve({
          isOpen: false,
          responseTime: timeout,
          error: 'No response (UDP)'
        });
      }, timeout);

      socket.on('error', (error) => {
        clearTimeout(timer);
        const responseTime = Date.now() - startTime;
        cleanup();
        
        if (error.code === 'ECONNREFUSED') {
          resolve({
            isOpen: false,
            responseTime,
            error: 'Connection refused'
          });
        } else {
          resolve({
            isOpen: false,
            responseTime,
            error: error.message
          });
        }
      });

      socket.on('message', () => {
        clearTimeout(timer);
        const responseTime = Date.now() - startTime;
        cleanup();
        resolve({
          isOpen: true,
          responseTime,
          error: null
        });
      });

      const testData = Buffer.from('test');
      socket.send(testData, port, host, (err) => {
        if (err) {
          clearTimeout(timer);
          const responseTime = Date.now() - startTime;
          cleanup();
          resolve({
            isOpen: false,
            responseTime,
            error: err.message
          });
        }
      });
    });
  }

  /**
   * Scan multiple ports on a host
   * @param {string} host - Target host
   * @param {Array<number>} ports - Array of ports to scan
   * @param {string} protocol - Protocol (tcp/udp)
   * @param {Function} progressCallback - Progress callback function
   * @returns {Promise<Array>} - Array of scan results
   */
  async scanPorts(host, ports, protocol = 'tcp', progressCallback = null) {
    if (ports.length > this.maxScanPorts) {
      throw new Error(`Too many ports to scan. Maximum: ${this.maxScanPorts}`);
    }

    const results = [];
    const concurrency = 10;
    
    for (let i = 0; i < ports.length; i += concurrency) {
      const batch = ports.slice(i, i + concurrency);
      const batchPromises = batch.map(port => this.checkPort(host, port, protocol));
      
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
      
      if (progressCallback) {
        const progress = Math.round(((i + batch.length) / ports.length) * 100);
        progressCallback(progress, results.length, ports.length);
      }
    }
    
    return results;
  }

  /**
   * Scan common ports
   */
  getCommonPorts(protocol = 'tcp') {
    const commonTcpPorts = [
      21, 22, 23, 25, 53, 80, 110, 111, 135, 139, 143, 443, 993, 995,
      1723, 3306, 3389, 5432, 5900, 8080, 8443, 8888, 9090
    ];
    
    const commonUdpPorts = [
      53, 67, 68, 69, 123, 135, 137, 138, 161, 162, 500, 514, 520, 1900, 4500
    ];
    
    return protocol === 'tcp' ? commonTcpPorts : commonUdpPorts;
  }

  /**
   * Get service name for port
   */
  getServiceName(port, protocol = 'tcp') {
    const services = {
      tcp: {
        21: 'FTP',
        22: 'SSH',
        23: 'Telnet',
        25: 'SMTP',
        53: 'DNS',
        80: 'HTTP',
        110: 'POP3',
        143: 'IMAP',
        443: 'HTTPS',
        993: 'IMAPS',
        995: 'POP3S',
        1723: 'PPTP',
        3306: 'MySQL',
        3389: 'RDP',
        5432: 'PostgreSQL',
        5900: 'VNC',
        8080: 'HTTP-Alt',
        8443: 'HTTPS-Alt'
      },
      udp: {
        53: 'DNS',
        67: 'DHCP Server',
        68: 'DHCP Client',
        69: 'TFTP',
        123: 'NTP',
        161: 'SNMP',
        162: 'SNMP Trap',
        500: 'IPSec',
        514: 'Syslog',
        1900: 'UPnP'
      }
    };
    
    return services[protocol]?.[port] || 'Unknown';
  }
}

export default PortChecker;