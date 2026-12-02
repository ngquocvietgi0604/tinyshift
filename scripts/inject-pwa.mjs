import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('Missing dist/index.html — run expo export --platform web first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

html = html.replace('<html lang="en">', '<html lang="vi">');
html = html.replace(
  '<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />',
);

const pwaHeadTags = `
    <meta name="description" content="TinyShift — Ghi công giờ làm theo tháng và sổ vay ứng giao diện pastel dễ thương." />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="TinyShift" />
    <meta name="theme-color" content="#FFEFE2" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <style>
      html, body, #root {
        background-color: #FFF8F3;
        -webkit-tap-highlight-color: transparent;
      }
    </style>
  </head>`;

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', pwaHeadTags);
}

const swScript = `
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('/sw.js').catch(function () {});
        });
      }
    </script>
  </body>`;

if (!html.includes("register('/sw.js')")) {
  html = html.replace('</body>', swScript);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Injected PWA metadata, Apple Touch Icon, and Service Worker into dist/index.html');
