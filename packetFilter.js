export class PacketFilter {
    constructor(filterString) {
        this.filterString = filterString || '';
        this.filters = this.parseFilter(filterString);
    }

    /**
     * Parse filter string into filter objects
     * Supports formats like:
     * - "tcp" or "udp" for protocol filtering
     * - "192.168.1.1" for IP filtering
     * - "tcp port 80" for protocol and port
     * - "src 192.168.1.1" for source IP
     * - "dst 192.168.1.1" for destination IP
     */
    parseFilter(filterString) {
        if (!filterString || filterString.trim() === '') {
            return { type: 'all' };
        }

        const filters = {
            protocols: [],
            srcIP: null,
            destIP: null,
            ports: [],
            type: 'custom'
        };

        const parts = filterString.toLowerCase().split(/\s+/);

        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];

            if (part === 'tcp' || part === 'udp' || part === 'icmp') {
                filters.protocols.push(part.toUpperCase());
            } else if (part === 'src' && i + 1 < parts.length) {
                filters.srcIP = parts[++i];
            } else if (part === 'dst' && i + 1 < parts.length) {
                filters.destIP = parts[++i];
            } else if (part === 'port' && i + 1 < parts.length) {
                filters.ports.push(parseInt(parts[++i]));
            } else if (!isNaN(parseInt(part)) && part.includes('.')) {
                // IP address without src/dst prefix
                if (!filters.srcIP) {
                    filters.srcIP = part;
                } else {
                    filters.destIP = part;
                }
            } else if (!isNaN(parseInt(part))) {
                // Port number
                filters.ports.push(parseInt(part));
            }
        }

        return filters;
    }

    /**
     * Check if packet matches the filter
     */
    matches(packet) {
        if (this.filters.type === 'all') {
            return true;
        }

        // Check protocol filter
        if (this.filters.protocols.length > 0) {
            const hasProtocol = this.filters.protocols.some(proto => {
                if (proto === 'TCP' && packet.tcp) return true;
                if (proto === 'UDP' && packet.udp) return true;
                if (proto === 'ICMP') return true;
                return false;
            });

            if (!hasProtocol) {
                return false;
            }
        }

        // Check source IP filter
        if (this.filters.srcIP && packet.ip && packet.ip.srcIP !== this.filters.srcIP) {
            return false;
        }

        // Check destination IP filter
        if (this.filters.destIP && packet.ip && packet.ip.destIP !== this.filters.destIP) {
            return false;
        }

        // Check port filter
        if (this.filters.ports.length > 0) {
            const hasPort =
                (packet.tcp && this.filters.ports.includes(packet.tcp.srcPort)) ||
                (packet.tcp && this.filters.ports.includes(packet.tcp.destPort)) ||
                (packet.udp && this.filters.ports.includes(packet.udp.srcPort)) ||
                (packet.udp && this.filters.ports.includes(packet.udp.destPort));

            if (!hasPort) {
                return false;
            }
        }

        return true;
    }

    /**
     * Update filter
     */
    updateFilter(filterString) {
        this.filterString = filterString;
        this.filters = this.parseFilter(filterString);
    }

    /**
     * Get filter description
     */
    getDescription() {
        if (this.filters.type === 'all') {
            return 'No filter (all packets)';
        }

        const descriptions = [];

        if (this.filters.protocols.length > 0) {
            descriptions.push(`Protocol: ${this.filters.protocols.join(', ')}`);
        }

        if (this.filters.srcIP) {
            descriptions.push(`Source IP: ${this.filters.srcIP}`);
        }

        if (this.filters.destIP) {
            descriptions.push(`Destination IP: ${this.filters.destIP}`);
        }

        if (this.filters.ports.length > 0) {
            descriptions.push(`Ports: ${this.filters.ports.join(', ')}`);
        }

        return descriptions.length > 0 ? descriptions.join(', ') : 'Custom filter';
    }
}
