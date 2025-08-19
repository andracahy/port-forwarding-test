# Port Forwarding Tool - Next.js + SSE

A powerful Next.js-based port checking and network scanning tool optimized for Vercel deployment, featuring real-time updates via Server-Sent Events (SSE).

## 🌟 Features

### Core Functionality
- **Port Checking**: Check if specific ports are open on remote hosts
- **Port Scanning**: Scan common ports, port ranges, or custom port lists
- **Real-time Updates**: Live updates via Server-Sent Events (SSE)
- **System Monitoring**: Real-time statistics and performance metrics
- **Serverless Architecture**: Optimized for Vercel deployment

### Technology Stack
- **Frontend**: Next.js 14, React 18, Modern CSS
- **Backend**: Next.js API Routes (Serverless Functions)
- **Real-time**: Server-Sent Events (SSE) instead of WebSocket
- **State Management**: In-memory with optional Redis/KV
- **Deployment**: Vercel-optimized

### Real-Time Features
- **SSE Streaming**: Real-time port scan progress
- **Live Statistics**: Automatic stats updates every 5 seconds
- **Connection Status**: Real-time SSE connection monitoring
- **Progress Tracking**: Visual progress bars for scanning operations

## 🚀 Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open browser
# Navigate to http://localhost:3000
```

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

## 🌐 Vercel Deployment

### Automatic Deployment

1. **Push to GitHub**: Push your code to the repository
2. **Connect Vercel**: Import project from GitHub in Vercel dashboard
3. **Auto Deploy**: Vercel automatically deploys on every push

### Manual Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to Vercel
vercel

# Deploy to production
vercel --prod
```

## 📖 Usage

### Web Interface

The application provides two main tabs:

1. **Port Checker**: 
   - Single port checking
   - Bulk port scanning (common/range/custom)
   - Real-time progress updates via SSE

2. **Monitor**: 
   - Live SSE connection status
   - Real-time statistics dashboard
   - System performance metrics

### API Endpoints

#### Port Checking
```bash
# Check single port
curl -X POST https://your-app.vercel.app/api/check-port \
  -H "Content-Type: application/json" \
  -d '{"host": "google.com", "port": 80, "protocol": "tcp"}'

# Scan common ports
curl -X POST https://your-app.vercel.app/api/scan-ports \
  -H "Content-Type: application/json" \
  -d '{"host": "google.com", "scanType": "common"}'

# Scan port range
curl -X POST https://your-app.vercel.app/api/scan-ports \
  -H "Content-Type: application/json" \
  -d '{"host": "example.com", "scanType": "range", "startPort": 1, "endPort": 100"}'
```

#### Real-time Stream
```bash
# Connect to SSE stream
curl -N https://your-app.vercel.app/api/stream
```

#### System Stats
```bash
# Get statistics
curl https://your-app.vercel.app/api/stats
```

## 🔧 Configuration

### Environment Variables

Create environment variables in Vercel dashboard or `.env.local`:

```env
# Optional: Custom configuration
NEXT_PUBLIC_APP_NAME=Port Forwarding Tool
SCAN_TIMEOUT=2000
MAX_SCAN_PORTS=100

# Optional: Redis/KV for state management
KV_REST_API_URL=your-kv-url
KV_REST_API_TOKEN=your-kv-token
```

### Limits and Constraints

- **Max Scan Ports**: 100 ports per scan
- **Scan Timeout**: 2 seconds per port
- **Function Timeout**: 30 seconds (Vercel limit)
- **Concurrent Scans**: 10 parallel connections

## 🏗️ Architecture

### SSE vs WebSocket

This application uses **Server-Sent Events (SSE)** instead of WebSocket because:

- ✅ **Vercel Compatible**: Works with serverless functions
- ✅ **Automatic Reconnection**: Built-in browser reconnection
- ✅ **Firewall Friendly**: No proxy/firewall issues
- ✅ **Simple Implementation**: Easier than WebSocket alternatives

### Core Components

1. **PortChecker**: Serverless-optimized port checking logic
2. **SSE Stream**: Real-time event streaming (`/api/stream`)
3. **API Routes**: Next.js API routes for all operations
4. **React Frontend**: Modern React with hooks and SSE integration
5. **Vercel Functions**: Serverless function optimization

### File Structure

```
port-forwarding-test/
├── app/
│   ├── api/
│   │   ├── check-port/route.js    # Single port check
│   │   ├── scan-ports/route.js    # Port scanning
│   │   ├── stats/route.js         # Statistics
│   │   └── stream/route.js        # SSE endpoint
│   ├── globals.css                # Global styles
│   ├── layout.js                  # Root layout
│   └── page.js                    # Main application
├── lib/
│   └── PortChecker.js             # Core logic
├── next.config.js                 # Next.js config
├── vercel.json                    # Vercel config
└── package.json                   # Dependencies
```

## 📊 Real-Time Features

### Server-Sent Events (SSE)

The application uses SSE for real-time communication:

```javascript
// Frontend: Connect to SSE
const eventSource = new EventSource('/api/stream');

eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  handleRealTimeUpdate(data);
};
```

### Event Types

- `connected`: Initial connection established
- `stats`: Periodic statistics updates
- `scanStarted`: Port scan initiated
- `scanProgress`: Real-time scan progress
- `scanComplete`: Scan finished with results
- `portCheckResult`: Single port check result

## 🚀 Performance

### Vercel Optimizations

- **Function Streaming**: Uses Vercel's streaming capabilities
- **Edge Network**: Global CDN distribution
- **Automatic Scaling**: Serverless auto-scaling
- **Cold Start Optimization**: Optimized for faster startups

### Best Practices

- **Stateless Functions**: No persistent state in functions
- **Efficient Scanning**: Concurrent port checking
- **Progress Streaming**: Real-time progress updates
- **Error Handling**: Graceful degradation

## 🔒 Security

### Built-in Security

- **Input Validation**: All inputs validated and sanitized
- **Rate Limiting**: Vercel's built-in rate limiting
- **CORS Headers**: Proper CORS configuration
- **Error Handling**: No sensitive data in error messages

### Scanning Limits

- Maximum 100 ports per scan
- 2-second timeout per port
- Concurrent connection limits
- Host validation and sanitization

## 🐛 Troubleshooting

### Common Issues

1. **SSE Connection Failed**
   - Check browser console for errors
   - Verify `/api/stream` endpoint is accessible
   - Check for adblockers blocking SSE

2. **Scan Timeouts**
   - Large port ranges may hit function timeout limits
   - Reduce scan range to <100 ports
   - Check target host accessibility

3. **Deployment Issues**
   - Verify all files are committed to Git
   - Check Vercel build logs
   - Ensure Next.js version compatibility

### Debug Mode

Add debug logging in development:

```javascript
// Enable SSE debugging
console.log('SSE Message:', data);
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details.

## 🔗 Links

- **Live Demo**: [Deploy on Vercel](https://vercel.com/new/clone?repository-url=https://github.com/andracahy/port-forwarding-test)
- **Repository**: [GitHub](https://github.com/andracahy/port-forwarding-test)
- **Documentation**: [Next.js](https://nextjs.org/docs)
- **Deployment**: [Vercel](https://vercel.com/docs)

---

**Note**: This tool is designed for legitimate network administration and testing purposes. Always ensure you have permission to scan remote hosts. The SSE implementation provides real-time updates without requiring persistent WebSocket connections, making it perfect for serverless deployment on Vercel.