import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import { PacketCapture } from './modules/packetCapture.js';
import { PacketFilter } from './modules/packetFilter.js';
import { PacketAnalyzer } from './modules/packetAnalyzer.js';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
    cors: { origin: '*' }
});

// Middleware
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

// Initialize modules
let packetCapture = null;
let packetFilter = null;
const packetAnalyzer = new PacketAnalyzer();
let capturedPackets = [];
const MAX_PACKETS = 1000;

// Socket.io connection handler
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Start packet capture
    socket.on('start-capture', async (options) => {
        try {
            const { interface: iface, filter } = options;

            if (packetCapture && packetCapture.isCapturing()) {
                socket.emit('capture-error', 'Capture already in progress');
                return;
            }

            packetCapture = new PacketCapture();
            packetFilter = new PacketFilter(filter);
            capturedPackets = [];

            await packetCapture.startCapture(iface, (packet) => {
                // Filter packet
                if (packetFilter && !packetFilter.matches(packet)) {
                    return;
                }

                // Analyze packet
                const analyzedPacket = packetAnalyzer.analyze(packet);

                // Store packet (limit to MAX_PACKETS)
                capturedPackets.push(analyzedPacket);
                if (capturedPackets.length > MAX_PACKETS) {
                    capturedPackets.shift();
                }

                // Send to clients with real-time update
                io.emit('packet-captured', analyzedPacket);
                io.emit('stats-update', packetAnalyzer.getStats());
            });

            socket.emit('capture-started', { interface: iface });
            console.log(`Packet capture started on interface: ${iface}`);
        } catch (error) {
            console.error('Capture error:', error.message);
            socket.emit('capture-error', error.message);
        }
    });

    // Stop packet capture
    socket.on('stop-capture', () => {
        try {
            if (packetCapture) {
                packetCapture.stopCapture();
                packetCapture = null;
                io.emit('capture-stopped');
                console.log('Packet capture stopped');
            }
        } catch (error) {
            console.error('Stop capture error:', error.message);
            socket.emit('capture-error', error.message);
        }
    });

    // Get available network interfaces
    socket.on('get-interfaces', () => {
        try {
            const interfaces = new PacketCapture().getAvailableInterfaces();
            socket.emit('interfaces-list', interfaces);
        } catch (error) {
            socket.emit('capture-error', error.message);
        }
    });

    // Get captured packets
    socket.on('get-packets', () => {
        socket.emit('packets-list', capturedPackets);
    });

    // Get statistics
    socket.on('get-stats', () => {
        socket.emit('stats-update', packetAnalyzer.getStats());
    });

    // Clear packets
    socket.on('clear-packets', () => {
        capturedPackets = [];
        packetAnalyzer.reset();
        io.emit('packets-cleared');
        io.emit('stats-update', packetAnalyzer.getStats());
    });

    // Export packets as JSON
    socket.on('export-packets', (format) => {
        if (format === 'json') {
            const data = JSON.stringify(capturedPackets, null, 2);
            socket.emit('packets-exported', { format: 'json', data });
        }
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// REST API endpoints
app.get('/api/interfaces', (req, res) => {
    try {
        const interfaces = new PacketCapture().getAvailableInterfaces();
        res.json(interfaces);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/packets', (req, res) => {
    res.json(capturedPackets);
});

app.get('/api/stats', (req, res) => {
    res.json(packetAnalyzer.getStats());
});

app.post('/api/packets/clear', (req, res) => {
    capturedPackets = [];
    packetAnalyzer.reset();
    res.json({ message: 'Packets cleared' });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy' });
});

// Start server
const PORT = config.port;
httpServer.listen(PORT, () => {
    console.log(`Network Packet Sniffer running on http://localhost:${PORT}`);
    console.log('Open the browser and navigate to http://localhost:' + PORT);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down...');
    if (packetCapture) {
        packetCapture.stopCapture();
    }
    httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});
