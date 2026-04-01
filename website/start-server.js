#!/usr/bin/env node

if (!process.env.GMAIL_USER || !process.env.GMAIL_PASSWORD) {
	console.error('Missing GMAIL_USER or GMAIL_PASSWORD environment variables.');
	console.error('Set them first, then run: node start-server.js');
	process.exit(1);
}

// Now load and run the server
require('./server.js');
