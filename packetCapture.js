import pcap from 'pcap';

export class PacketCapture {
    constructor() {
        this.pcapSession = null;
        this.isRunning = false;
    }

    /**
     * Get list of available network interfaces
     */
    getAvailableInterfaces() {
        try {
            const interfaces = pcap.findalldevs();
            return interfaces.map(iface => ({
                name: iface,
                description: this.getInterfaceDescription(iface)
            }));
        } catch (error) {
            throw new Error(`Failed to get interfaces: ${error.message}`);
        }
    }

    /**
     * Get interface description (platform-specific)
     */
    getInterfaceDescription(iface) {
        // Map common interface names to descriptions
        const descriptions = {
            'eth0': 'Ethernet',
            'wlan0': 'Wi-Fi',
            'lo': 'Loopback',
            'docker0': 'Docker',
            'veth': 'Virtual Ethernet'
        };

        for (const [key, value] of Object.entries(descriptions)) {
            if (iface.includes(key)) {
                return value;
            }
        }

        return 'Unknown';
    }

    /**
     * Start capturing packets
     */
    startCapture(interfaceName, onPacket) {
        return new Promise((resolve, reject) => {
            try {
                // Validate interface
                const availableInterfaces = this.getAvailableInterfaces();
                const interfaceExists = availableInterfaces.some(i => i.name === interfaceName);

                if (!interfaceExists) {
                    reject(new Error(`Interface ${interfaceName} not found`));
                    return;
                }

                // Start packet capture
                this.pcapSession = pcap.createSession(interfaceName, {
                    filter: 'tcp or udp',
                    packet_size: 65535
                });

                this.isRunning = true;

                this.pcapSession.on('packet', (rawPacket) => {
                    try {
                        const packet = this.parsePacket(rawPacket);
                        onPacket(packet);
                    } catch (error) {
                        console.error('Error parsing packet:', error.message);
                    }
                });

                this.pcapSession.on('error', (error) => {
                    console.error('Session error:', error.message);
                    this.isRunning = false;
                });

                resolve();
            } catch (error) {
                reject(new Error(`Failed to start capture: ${error.message}`));
            }
        });
    }

    /**
     * Parse raw packet data
     */
    parsePacket(rawPacket) {
        const packet = {
            timestamp: new Date().toISOString(),
            length: rawPacket.buf.length,
            data: rawPacket.buf.toString('hex').substring(0, 200), // First 100 bytes in hex
            raw: rawPacket
        };

        try {
            // Try to parse Ethernet frame
            if (rawPacket.link_type === 'LINKTYPE_ETHERNET') {
                const ethHeader = this.parseEthernetHeader(rawPacket.buf);
                packet.ethernet = ethHeader;

                // Parse IP layer if available
                if (ethHeader && ethHeader.type === 2048) { // 0x0800 for IPv4
                    const ipHeader = this.parseIPHeader(rawPacket.buf, 14);
                    packet.ip = ipHeader;

                    // Parse Transport layer
                    if (ipHeader) {
                        if (ipHeader.protocol === 6) { // TCP
                            const tcpHeader = this.parseTCPHeader(rawPacket.buf, 14 + ipHeader.headerLength);
                            packet.tcp = tcpHeader;
                        } else if (ipHeader.protocol === 17) { // UDP
                            const udpHeader = this.parseUDPHeader(rawPacket.buf, 14 + ipHeader.headerLength);
                            packet.udp = udpHeader;
                        }
                    }
                }
            }
        } catch (error) {
            // Silently handle parsing errors, partial data is still useful
        }

        return packet;
    }

    /**
     * Parse Ethernet header
     */
    parseEthernetHeader(buffer) {
        if (buffer.length < 14) return null;

        return {
            destMac: this.formatMacAddress(buffer, 0),
            srcMac: this.formatMacAddress(buffer, 6),
            type: buffer.readUInt16BE(12)
        };
    }

    /**
     * Parse IP header
     */
    parseIPHeader(buffer, offset) {
        if (buffer.length < offset + 20) return null;

        const version = buffer[offset] >> 4;
        const headerLength = (buffer[offset] & 0x0f) * 4;
        const protocol = buffer[offset + 9];

        return {
            version,
            headerLength,
            srcIP: `${buffer[offset + 12]}.${buffer[offset + 13]}.${buffer[offset + 14]}.${buffer[offset + 15]}`,
            destIP: `${buffer[offset + 16]}.${buffer[offset + 17]}.${buffer[offset + 18]}.${buffer[offset + 19]}`,
            protocol,
            protocolName: this.getProtocolName(protocol),
            ttl: buffer[offset + 8],
            length: buffer.readUInt16BE(offset + 2)
        };
    }

    /**
     * Parse TCP header
     */
    parseTCPHeader(buffer, offset) {
        if (buffer.length < offset + 20) return null;

        return {
            srcPort: buffer.readUInt16BE(offset),
            destPort: buffer.readUInt16BE(offset + 2),
            sequenceNumber: buffer.readUInt32BE(offset + 4),
            acknowledgmentNumber: buffer.readUInt32BE(offset + 8),
            flags: {
                fin: !!(buffer[offset + 13] & 0x01),
                syn: !!(buffer[offset + 13] & 0x02),
                rst: !!(buffer[offset + 13] & 0x04),
                psh: !!(buffer[offset + 13] & 0x08),
                ack: !!(buffer[offset + 13] & 0x10),
                urg: !!(buffer[offset + 13] & 0x20)
            },
            window: buffer.readUInt16BE(offset + 14)
        };
    }

    /**
     * Parse UDP header
     */
    parseUDPHeader(buffer, offset) {
        if (buffer.length < offset + 8) return null;

        return {
            srcPort: buffer.readUInt16BE(offset),
            destPort: buffer.readUInt16BE(offset + 2),
            length: buffer.readUInt16BE(offset + 4),
            checksum: buffer.readUInt16BE(offset + 6)
        };
    }

    /**
     * Format MAC address
     */
    formatMacAddress(buffer, offset) {
        const bytes = [];
        for (let i = 0; i < 6; i++) {
            bytes.push(('0' + buffer[offset + i].toString(16)).slice(-2));
        }
        return bytes.join(':').toUpperCase();
    }

    /**
     * Get protocol name from protocol number
     */
    getProtocolName(protocol) {
        const protocols = {
            1: 'ICMP',
            6: 'TCP',
            17: 'UDP',
            41: 'IPv6'
        };
        return protocols[protocol] || `Unknown (${protocol})`;
    }

    /**
     * Stop packet capture
     */
    stopCapture() {
        try {
            if (this.pcapSession) {
                this.pcapSession.close();
                this.pcapSession = null;
                this.isRunning = false;
            }
        } catch (error) {
            console.error('Error stopping capture:', error.message);
        }
    }

    /**
     * Check if capture is running
     */
    isCapturing() {
        return this.isRunning;
    }
}
