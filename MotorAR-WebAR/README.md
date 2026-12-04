# MotorAR Oficina — manutenção guiada de motor em WebAR

Aplicação web (sem instalação) que sobrepõe um motor 4 cilindros em 3D ao ambiente real e guia uma revisão básica passo a passo.
Área: **indústria / serviços automotivos** (treinamento de mecânicos e manutenção).

## Requisitos do trabalho → onde estão

| Requisito | Implementação |
|---|---|
| Modelo 3D otimizado (.glb) | `assets/motor.glb` — 27 peças nomeadas, 212 KB, quantizado (KHR_mesh_quantization), geometrias fundidas por peça |
| Setas direcionais | Seta 3D animada (vai e volta) apontando para a peça de cada passo (`criarSeta`, `montarFx`) |
| Animações de montagem | Botão **Animar montagem**: 17 etapas em sequência, peça atual destacada; **Vista explodida**; demonstração em loop por passo (ex.: filtro de óleo desrosqueando) |
| Alertas visuais | Faixa zebrada no topo (amarela = atenção, vermelha = perigo, pisca) + ícone ⚠ 3D sobre a peça + peça piscando em vermelho |
| Sobreposição a objetos reais | Modo **AR** (WebXR + hit-test + DOM overlay, escala 1:1 ou 1:2) e modo **Câmera** (vídeo da câmera atrás do 3D) + **Raio-X** (deixa o resto transparente) |
| HTML/JS + Three.js, sem instalação | Um único `index.html` com Three.js r160 via CDN (import map) |

## Como rodar

A câmera e o WebXR só funcionam em **HTTPS** (ou `localhost`).

**Teste local (computador):**
```bash
npx serve .        # ou: python3 -m http.server 8000
```
Abra `http://localhost:3000` (modo 3D).

**No celular (AR de verdade):** publique a pasta em um host HTTPS gratuito:
- GitHub Pages: suba os arquivos num repositório → Settings → Pages → branch `main`.
- Netlify Drop: arraste a pasta em https://app.netlify.com/drop.

Abra o link no **Chrome do Android** (com Google Play Services for AR) → botão **AR** → aponte para uma mesa/chão → toque para posicionar.

## Compatibilidade

| Dispositivo | 3D | Câmera | AR (WebXR) |
|---|---|---|---|
| Android + Chrome | ✓ | ✓ | ✓ |
| iPhone / iPad (Safari) | ✓ | ✓ | ✗ (a Apple não suporta WebXR AR no Safari) |
| Computador | ✓ | ✓ (webcam) | ✗ |

## Estrutura

```
index.html            app pronto para hospedar
app.html              fonte da página (sem <head>; o build envolve)
assets/motor.glb      modelo 3D otimizado
tools/gerar-motor.mjs gera o motor em Three.js e exporta .glb
tools/build.mjs       gera index.html a partir de app.html
```

Para regenerar o modelo:
```bash
npm install three@0.160.0
node tools/gerar-motor.mjs
npx @gltf-transform/cli optimize assets/motor-bruto.glb assets/motor.glb --compress quantize --palette false --join false --flatten false --instance false --simplify false
node tools/build.mjs
```

## Passos do procedimento

1. Visão geral · 2. Segurança (motor quente) · 3. Nível de óleo · 4. Completar óleo · 5. Filtro de óleo · 6. Velas de ignição · 7. Filtro de ar · 8. Correia e alternador · 9. Montagem completa

Os valores técnicos (torque, folga, capacidade) são típicos de motores 1.6 e servem para a demonstração; num uso real, confira o manual do fabricante.

## Possíveis evoluções

- Alinhar o modelo a um motor real por marcador (WebXR Image Tracking, ainda experimental no Chrome) ou por QR code.
- Arquivo `.usdz` para AR Quick Look no iPhone.
- Trocar o modelo procedural por um scan/CAD real do motor.
