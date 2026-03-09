export const config = {
    port: process.env.PORT || 3000,
    maxPackets: 1000,
    refreshInterval: 1000, // milliseconds
    captureTimeout: null, // null means no timeout
    debug: process.env.DEBUG === 'true'
};
