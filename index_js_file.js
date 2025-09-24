const mineflayer = require('mineflayer');
const express = require('express');

// Express app for health checking (required for hosting platforms)
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Minecraft Keep-Alive Bot is running!');
});

app.listen(PORT, () => {
    console.log(`Web server running on port ${PORT}`);
});

// Minecraft server configuration
const SERVER_CONFIG = {
    host: 'go0ners4ever-P1HG.aternos.me',
    port: 22132,
    username: process.env.MINECRAFT_USERNAME || 'KeepAliveBot', // Set this in environment variables
    version: '1.20.1', // Adjust version as needed
    auth: 'offline' // Use 'microsoft' if you want to use a real Minecraft account
};

let bot = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;
const RECONNECT_DELAY = 30000; // 30 seconds

function createBot() {
    console.log(`Attempting to connect to ${SERVER_CONFIG.host}:${SERVER_CONFIG.port}...`);
    
    bot = mineflayer.createBot(SERVER_CONFIG);
    
    // Bot events
    bot.on('login', () => {
        console.log('✅ Bot connected to server successfully!');
        console.log(`Logged in as: ${bot.username}`);
        reconnectAttempts = 0;
        
        // Send a message every 10 minutes to show activity
        setInterval(() => {
            if (bot && bot.entity) {
                console.log('Sending keep-alive activity...');
                // Move slightly to show activity (prevents AFK kick)
                bot.setControlState('jump', true);
                setTimeout(() => {
                    if (bot) bot.setControlState('jump', false);
                }, 100);
            }
        }, 600000); // 10 minutes
    });
    
    bot.on('spawn', () => {
        console.log('🎮 Bot spawned in the server!');
        console.log(`Position: ${bot.entity.position}`);
        
        // Optional: Send a chat message when joining
        setTimeout(() => {
            if (bot) {
                bot.chat('Keep-alive bot connected! Server will stay online 24/7');
            }
        }, 2000);
    });
    
    bot.on('chat', (username, message) => {
        console.log(`[CHAT] <${username}> ${message}`);
        
        // Respond to specific commands (optional)
        if (message.toLowerCase().includes('bot status')) {
            bot.chat('✅ Keep-alive bot is running! Server uptime maintained.');
        }
    });
    
    bot.on('error', (err) => {
        console.error('❌ Bot error:', err.message);
        handleReconnection();
    });
    
    bot.on('end', (reason) => {
        console.log('🔌 Bot disconnected:', reason);
        handleReconnection();
    });
    
    bot.on('kicked', (reason) => {
        console.log('⚠️ Bot was kicked:', reason);
        handleReconnection();
    });
    
    bot.on('death', () => {
        console.log('💀 Bot died, respawning...');
        setTimeout(() => {
            if (bot) bot.respawn();
        }, 2000);
    });
}

function handleReconnection() {
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;
        console.log(`🔄 Attempting to reconnect... (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
        
        setTimeout(() => {
            createBot();
        }, RECONNECT_DELAY);
    } else {
        console.log('❌ Max reconnection attempts reached. Waiting 5 minutes before trying again...');
        setTimeout(() => {
            reconnectAttempts = 0;
            createBot();
        }, 300000); // 5 minutes
    }
}

// Initial connection
createBot();

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('🛑 Shutting down bot...');
    if (bot) {
        bot.chat('Keep-alive bot disconnecting. Server may go to sleep soon!');
        bot.quit('Shutting down keep-alive bot');
    }
    process.exit(0);
});

// Keep the process alive
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    handleReconnection();
});

console.log('🚀 Minecraft Keep-Alive Bot starting...');