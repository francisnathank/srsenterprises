const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const nodemailer = require('nodemailer');

const PORT = 8000;

// Get Gmail credentials from environment variables
const GMAIL_USER = process.env.GMAIL_USER || '';
const GMAIL_PASSWORD = process.env.GMAIL_PASSWORD || '';
const MAIL_TO = process.env.MAIL_TO || 'srsenterprisesservice.20@gmail.com, francisnathanofficial@gmail.com';

// Create email transporter
let transporter = null;
if (GMAIL_USER && GMAIL_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_PASSWORD
    }
  });
  console.log(`📧 Gmail configured: ${GMAIL_USER}`);
} else {
  console.log('⚠️  Gmail credentials not set. Set GMAIL_USER and GMAIL_PASSWORD environment variables for real email sending.');
}
const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  // Handle POST to send-mail.php
  if (req.method === 'POST' && req.url === '/send-mail.php') {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);

        // Honeypot check (if website field is filled, silently succeed)
        if (data.websiteField && data.websiteField.trim() !== '') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, message: 'Email sent' }));
          return;
        }

        // Minimum form-fill time check (1200ms)
        const formStartedAt = data.formStartedAt || 0;
        const nowMs = Date.now();
        if (formStartedAt > 0 && (nowMs - formStartedAt) < 1200) {
          res.writeHead(429, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Please wait a moment before submitting.' }));
          return;
        }

        // Validate required fields
        if (!data.name || !data.email || !data.subject || !data.message || !data.inquiry) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Missing required fields' }));
          return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Invalid email address' }));
          return;
        }

        // Build email body
        const emailBody = `
<html>
<head>
  <meta charset="UTF-8">
  <title>${data.subject}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
  <h2 style="color: #1e3a8a; margin-bottom: 12px;">New Contact Form Submission</h2>
  <p><strong>Name:</strong> ${data.name}</p>
  <p><strong>Email:</strong> ${data.email}</p>
  <p><strong>Phone:</strong> ${data.phone || 'N/A'}</p>
  <p><strong>Company:</strong> ${data.company || 'N/A'}</p>
  <p><strong>Inquiry Type:</strong> ${data.inquiry}</p>
  <p><strong>Requested Item:</strong> ${data.requestItem || 'N/A'}</p>
  <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 14px 0;" />
  <p><strong>Message:</strong><br />${data.message.replace(/\n/g, '<br />')}</p>
</body>
</html>
`;

        // Send email if Gmail is configured
        if (transporter) {
          const mailOptions = {
            from: GMAIL_USER,
            to: MAIL_TO,
            replyTo: data.email,
            subject: data.subject,
            html: emailBody
          };

          transporter.sendMail(mailOptions, (err, info) => {
            if (err) {
              console.error(`✗ Email failed: ${err.message}`);
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, message: `Email failed: ${err.message}` }));
            } else {
              console.log(`✓ Email sent: ${data.name} (${data.email}) - ${data.subject}`);
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true, message: 'Email sent' }));
            }
          });
        } else {
          console.log('⚠️  Email not sent (Gmail not configured)');
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Email service not configured. Set GMAIL_USER and GMAIL_PASSWORD environment variables.' }));
        }
      } catch (err) {
        console.error('Error processing form:', err.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'Invalid request' }));
      }
    });

    return;
  }

  // Serve static files
  let urlPath = req.url.split('?')[0]; // Strip query string
  let filePath = decodeURIComponent('.' + urlPath);
  if (filePath === './') {
    filePath = './index.html';
  }

  const resolvedPath = path.resolve(filePath);
  const docRoot = path.resolve('.');

  // Security check: prevent directory traversal
  if (!resolvedPath.startsWith(docRoot)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  // Check if file exists
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Try index.html for directories
      if (!err && stats.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        fs.stat(filePath, (err, stats) => {
          if (err || !stats.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('404 Not Found');
            return;
          }
          serveFile(filePath);
        });
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      }
      return;
    }

    serveFile(filePath);
  });

  function serveFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
        return;
      }

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  }
});

server.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`📁 Serving files from: ${path.resolve('.')}`);
  console.log(`\nPress Ctrl+C to stop the server\n`);
});
