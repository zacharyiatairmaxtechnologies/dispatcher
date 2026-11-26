import http from 'http';
import https from 'https';
import tls from 'tls'; // 1. Import tls
import httpProxy from 'http-proxy';
import fs from 'fs';
import path from 'path';

http.createServer((req, res) => {
    res.writeHead(301, {
        Location: `https://${req.headers.host}${req.url}`
    });
    res.end();
}).listen(80);

const proxy = httpProxy.createProxyServer();

proxy.on('error', (err, req, res) => {
    console.error(err);

    if (!res.headersSent) {
        res.writeHead(502);
    }

    res.end('Bad Gateway');
});

const certDir = 'c:/SSL Certs/pem';

// 2. Define your certificates using tls.createSecureContext
const certs = {
    com: tls.createSecureContext({
        key: fs.readFileSync(path.join(certDir, '_.airmaxtechnologies.com-key.pem')),
        cert: fs.readFileSync(path.join(certDir, '_.airmaxtechnologies.com-chain.pem')),

    }),
    ca: tls.createSecureContext({
        key: fs.readFileSync(path.join(certDir, '_.airmaxtechnologies.ca-key.pem')),
        cert: fs.readFileSync(path.join(certDir, '_.airmaxtechnologies.ca-chain.pem')),

    })
};

// 3. Use SNICallback to pick the right certificate based on the requested domain
const options = {
    SNICallback: (servername, cb) => {
        if (servername.endsWith('airmaxtechnologies.ca')) {
            cb(null, certs.ca);
        } else {
            // Default to .com
            cb(null, certs.com);
        }
    }
};

const server = https.createServer(options, (req, res) => {
    const host = req.headers.host?.split(':')[0];

    switch (host) {
        case 'whse.airmaxtechnologies.com':
            proxy.web(req, res, {
                target: 'https://localhost:8083',
                secure: false,
                changeOrigin: false
            });
            break;

        case 'airmax-reports.airmaxtechnologies.com':
            proxy.web(req, res, {
                target: 'http://localhost:8082'
            });
            break;

        case 'mani.airmaxtechnologies.ca':
            proxy.web(req, res, {
                target: 'http://localhost:3000'
            });
            break;
        case 'awais.airmaxtechnologies.ca':
            proxy.web(req, res, {
                target: 'http://localhost:3001'
            });
            break;

        default:
            res.writeHead(404);
            res.end('Unknown host');
    }
});

server.on('upgrade', (req, socket, head) => {
    const host = req.headers.host?.split(':')[0];

    switch (host) {
        case 'whse.airmaxtechnologies.com':
            proxy.ws(req, socket, head, {
                target: 'https://localhost:8083',
                secure: false,
                changeOrigin: false
            });
            break;

        case 'airmax-reports.airmaxtechnologies.com':
            proxy.ws(req, socket, head, {
                target: 'http://localhost:8082'
            });
            break;

        case 'mani.airmaxtechnologies.ca':
            proxy.web(req, res, {
                target: 'http://localhost:3000'
            });
            break;

        case 'awais.airmaxtechnologies.ca':
            proxy.ws(req, socket, head, {
                target: 'http://localhost:3001'
            });
            break;

        default:
            socket.destroy();
    }
});

server.listen(443);
