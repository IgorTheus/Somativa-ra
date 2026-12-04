// Gera index.html completo (para hospedar em HTTPS) a partir de app.html
import fs from 'node:fs';
const corpo = fs.readFileSync('app.html', 'utf8');
const local = process.argv.includes('--local');
let html = `<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}body{margin:0}</style></head><body>\n${corpo}\n</body></html>\n`;
if (local) html = html.replaceAll('https://unpkg.com/three@0.160.0/', '/node_modules/three/');
fs.writeFileSync(local ? 'teste-local.html' : 'index.html', html);
