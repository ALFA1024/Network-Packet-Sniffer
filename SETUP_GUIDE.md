# Quick Setup Guide - Network Packet Sniffer

## Windows Setup (Step-by-Step)

### Step 1: Install Node.js
1. Download Node.js from https://nodejs.org/ (LTS version recommended)
2. Run the installer and follow the prompts
3. Accept the default installation path
4. Open PowerShell or Command Prompt and verify:
   ```
   node --version
   npm --version
   ```

### Step 2: Install Npcap
1. Download Npcap installer from https://nmap.org/npcap/
2. Run Npcap installer
3. **Important:** When prompted, check "Install Npcap in WinPcap API-compatible Mode"
4. Wait for installation to complete
5. Restart your computer (optional but recommended)

### Step 3: Install Project Dependencies
1. Open PowerShell as Administrator (right-click → "Run as administrator")
2. Navigate to your project folder:
   ```powershell
   cd "C:\Users\YourUsername\OneDrive\Desktop\projects git hub\Network Packet Sniffer"
   ```
3. Install dependencies:
   ```powershell
   npm install
   ```
   Wait for all packages to install. This may take 2-3 minutes.

### Step 4: Run the Application
1. In the same Administrator PowerShell window, run:
   ```powershell
   npm start
   ```
2. You should see:
   ```
   Network Packet Sniffer running on http://localhost:3000
   ```

### Step 5: Access the Web Interface
1. Open your web browser (Chrome, Firefox, Edge, Safari)
2. Navigate to: `http://localhost:3000`
3. You should see the Network Packet Sniffer interface

### Step 6: Start Capturing Packets
1. Select a network interface (e.g., "Ethernet", "Wi-Fi")
2. Optionally enter a filter (examples: "tcp", "udp", "port 80")
3. Click "Start Capture"
4. Watch packets arrive in real-time!

## Common Issues & Solutions

### Issue: "No interfaces found"
**Solution:**
- Ensure Npcap is installed correctly
- Restart PowerShell with Administrator privileges
- Restart the application with `npm start`
- Check that your network adapter is enabled in Device Manager

### Issue: "Failed to get interfaces" error
**Solution:**
- Make sure you're running PowerShell as Administrator
- Reinstall Npcap and select "WinPcap API-compatible Mode"
- Restart your computer

### Issue: Port 3000 already in use
**Solution:**
- Close any other applications using port 3000
- Or change the port in `src/config.js` and restart
- Or run a different instance on a different port

### Issue: npm install fails
**Solution:**
- Ensure Node.js is properly installed: `node --version`
- Clear npm cache: `npm cache clean --force`
- Try again: `npm install`
- Check your internet connection

## Development Mode (Auto-reload)

For development with automatic restart on file changes:
```powershell
npm run dev
```

This requires `nodemon` (installed automatically with npm install).

## Stopping the Application

Press `Ctrl+C` in PowerShell to stop the server.

## Next Steps

1. **Explore Filters:** Try different filter expressions like:
   - `tcp` - Capture only TCP packets
   - `udp` - Capture only UDP packets
   - `port 80` - Capture HTTP traffic
   - `src 192.168.1.1` - Capture from specific IP

2. **Analyze Traffic:** 
   - Check the protocol distribution
   - Identify top source and destination IPs
   - Monitor packet rates and bandwidth

3. **Export Data:**
   - Click "Export" to save packets as JSON
   - Share or analyze in other tools

## Tips & Tricks

- **Large captures:** Clear packets periodically to free memory
- **Specific traffic:** Use filters to reduce noise
- **Monitoring:** Leave running in background on a separate machine
- **Testing:** Use ping, curl, or browser to generate test traffic

For more detailed information, see README.md in the project folder.

Happy sniffing! 🔍
