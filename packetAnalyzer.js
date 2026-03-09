export class PacketAnalyzer {
    constructor() {
        this.stats = {
            totalPackets: 0,
            totalBytes: 0,
            tcpPackets: 0,
            udpPackets: 0,
            ipPackets: 0,
            ethernetPackets: 0,
            protocolDistribution: {},
            topSrcIPs: {},
            topDestIPs: {},
            topPorts: {},
            startTime: new Date(),
            packetRate: 0,
            byteRate: 0
        };
        this.lastUpdate = Date.now();
    }

    /**
     * Analyze a packet and update statistics
     */
    analyze(packet) {
        this.stats.totalPackets++;
        this.stats.totalBytes += packet.length || 0;

        // Count packet types
        if (packet.tcp) this.stats.tcpPackets++;
        if (packet.udp) this.stats.udpPackets++;
        if (packet.ip) {
            this.stats.ipPackets++;

            // Track IP addresses
            this.updateIPStats(packet.ip);

            // Track protocol distribution
            const protocolName = packet.ip.protocolName || 'Unknown';
            this.stats.protocolDistribution[protocolName] =
                (this.stats.protocolDistribution[protocolName] || 0) + 1;
        }
        if (packet.ethernet) this.stats.ethernetPackets++;

        // Track ports
        if (packet.tcp) {
            this.updatePortStats(packet.tcp.srcPort, packet.tcp.destPort);
        } else if (packet.udp) {
            this.updatePortStats(packet.udp.srcPort, packet.udp.destPort);
        }

        // Calculate rates
        this.updateRates();

        return packet;
    }

    /**
     * Update IP statistics
     */
    updateIPStats(ipHeader) {
        // Track source IPs
        if (ipHeader.srcIP) {
            this.stats.topSrcIPs[ipHeader.srcIP] =
                (this.stats.topSrcIPs[ipHeader.srcIP] || 0) + 1;
        }

        // Track destination IPs
        if (ipHeader.destIP) {
            this.stats.topDestIPs[ipHeader.destIP] =
                (this.stats.topDestIPs[ipHeader.destIP] || 0) + 1;
        }
    }

    /**
     * Update port statistics
     */
    updatePortStats(srcPort, destPort) {
        if (srcPort) {
            this.stats.topPorts[srcPort] = (this.stats.topPorts[srcPort] || 0) + 1;
        }
        if (destPort) {
            this.stats.topPorts[destPort] = (this.stats.topPorts[destPort] || 0) + 1;
        }
    }

    /**
     * Update packet and byte rates
     */
    updateRates() {
        const now = Date.now();
        const elapsed = (now - this.lastUpdate) / 1000; // in seconds

        if (elapsed >= 1) {
            // Calculate rates per second
            const uptime = (now - this.stats.startTime.getTime()) / 1000;
            this.stats.packetRate = (this.stats.totalPackets / uptime).toFixed(2);
            this.stats.byteRate = ((this.stats.totalBytes / uptime) / 1024).toFixed(2); // KB/s
            this.lastUpdate = now;
        }
    }

    /**
     * Get current statistics
     */
    getStats() {
        return {
            ...this.stats,
            uptime: this.getUptimeString(),
            averagePacketSize: this.stats.totalPackets > 0
                ? (this.stats.totalBytes / this.stats.totalPackets).toFixed(2)
                : 0
        };
    }

    /**
     * Get top IPs (sorted)
     */
    getTopIPs(type = 'src', limit = 10) {
        const ips = type === 'src' ? this.stats.topSrcIPs : this.stats.topDestIPs;
        return Object.entries(ips)
            .sort(([, a], [, b]) => b - a)
            .slice(0, limit)
            .map(([ip, count]) => ({ ip, count }));
    }

    /**
     * Get top ports (sorted)
     */
    getTopPorts(limit = 10) {
        return Object.entries(this.stats.topPorts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, limit)
            .map(([port, count]) => ({ port: parseInt(port), count }));
    }

    /**
     * Get uptime string
     */
    getUptimeString() {
        const uptime = Date.now() - this.stats.startTime.getTime();
        const seconds = Math.floor((uptime / 1000) % 60);
        const minutes = Math.floor((uptime / 1000 / 60) % 60);
        const hours = Math.floor(uptime / 1000 / 60 / 60);

        if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
        if (minutes > 0) return `${minutes}m ${seconds}s`;
        return `${seconds}s`;
    }

    /**
     * Get formatted statistics for display
     */
    getFormattedStats() {
        const stats = this.getStats();
        return {
            totalPackets: stats.totalPackets.toLocaleString(),
            totalBytes: this.formatBytes(stats.totalBytes),
            tcpPackets: stats.tcpPackets.toLocaleString(),
            udpPackets: stats.udpPackets.toLocaleString(),
            ipPackets: stats.ipPackets.toLocaleString(),
            ethernetPackets: stats.ethernetPackets.toLocaleString(),
            averagePacketSize: `${stats.averagePacketSize} bytes`,
            packetRate: `${stats.packetRate} pps`,
            byteRate: `${stats.byteRate} KB/s`,
            uptime: stats.uptime,
            protocols: stats.protocolDistribution,
            topSrcIPs: this.getTopIPs('src'),
            topDestIPs: this.getTopIPs('dest'),
            topPorts: this.getTopPorts()
        };
    }

    /**
     * Format bytes to human-readable format
     */
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
    }

    /**
     * Reset statistics
     */
    reset() {
        this.stats = {
            totalPackets: 0,
            totalBytes: 0,
            tcpPackets: 0,
            udpPackets: 0,
            ipPackets: 0,
            ethernetPackets: 0,
            protocolDistribution: {},
            topSrcIPs: {},
            topDestIPs: {},
            topPorts: {},
            startTime: new Date(),
            packetRate: 0,
            byteRate: 0
        };
        this.lastUpdate = Date.now();
    }
}
