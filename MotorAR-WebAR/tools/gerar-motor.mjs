// Gera o modelo 3D de um motor 4 cilindros em linha (motor.glb), low-poly e otimizado para WebAR.
// Cada peça é um nó nomeado, para que a aplicação possa destacar, animar e apontar setas para ela.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import fs from 'node:fs';

// Polyfill mínimo de FileReader para o GLTFExporter rodar no Node
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(b => { this.result = b; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(b => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(b).toString('base64'); this.onloadend?.(); }); }
};

const mat = (name, color, metalness = 0.6, roughness = 0.45) =>
  new THREE.MeshStandardMaterial({ name, color, metalness, roughness });

const M = {
  aluminio: mat('Aluminio', 0x9aa3ab, 0.75, 0.38),
  ferro: mat('FerroFundido', 0x4a4f55, 0.55, 0.6),
  vermelho: mat('PinturaVermelha', 0xb3261e, 0.35, 0.35),
  preto: mat('Plastico', 0x1d1f22, 0.1, 0.7),
  aco: mat('Aco', 0xc9ced3, 0.9, 0.25),
  escape: mat('EscapeOxidado', 0x7a5a44, 0.7, 0.55),
  azul: mat('FiltroOleo', 0x1f5fbf, 0.3, 0.4),
  amarelo: mat('Sinalizacao', 0xf2b705, 0.2, 0.5),
  borracha: mat('Borracha', 0x121212, 0.0, 0.9),
  ceramica: mat('Ceramica', 0xeeeeea, 0.0, 0.3),
};

const root = new THREE.Group();
root.name = 'Motor';

// Cria uma peça: funde as geometrias (menos draw calls) e posiciona o pivô no centro da peça
function peca(nome, material, geoms, pivo = null) {
  const g = mergeGeometries(geoms.map(x => x.index ? x.toNonIndexed() : x));
  g.computeBoundingBox();
  const c = pivo ?? g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = nome;
  mesh.position.copy(c);
  root.add(mesh);
  return mesh;
}
const T = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
const box = (w, h, d, x, y, z) => T(new THREE.BoxGeometry(w, h, d), x, y, z);
const cyl = (r1, r2, h, seg, x, y, z, rx = 0, rz = 0) => {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg);
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
  return T(g, x, y, z);
};

// Medidas em metros. Eixo X = comprimento do motor, Y = altura, Z = largura.
const CIL_X = [-0.135, -0.045, 0.045, 0.135];

// Cárter (reservatório de óleo)
peca('Carter', M.ferro, [box(0.46, 0.08, 0.22, 0, 0.04, 0), box(0.3, 0.05, 0.16, 0.02, -0.02, 0), cyl(0.012, 0.012, 0.02, 8, 0.12, -0.05, 0)]);

// Bloco do motor com nervuras
const bloco = [box(0.5, 0.24, 0.26, 0, 0.2, 0)];
for (const x of CIL_X) { bloco.push(box(0.03, 0.2, 0.275, x + 0.045, 0.2, 0)); }
bloco.push(box(0.52, 0.02, 0.28, 0, 0.09, 0));
peca('Bloco', M.aluminio, bloco);

// Pistões com bielas (entram por cima durante a montagem)
CIL_X.forEach((x, i) => {
  peca(`Pistao_${i + 1}`, M.aco, [
    cyl(0.038, 0.038, 0.05, 16, x, 0.29, 0),
    box(0.016, 0.1, 0.02, x, 0.22, 0),
    cyl(0.02, 0.02, 0.03, 12, x, 0.17, 0, Math.PI / 2),
  ]);
});

// Cabeçote
peca('Cabecote', M.aluminio, [box(0.5, 0.09, 0.24, 0, 0.365, 0), box(0.48, 0.015, 0.25, 0, 0.32, 0)]);

// Tampa de válvulas
const tampa = [box(0.46, 0.05, 0.2, 0, 0.435, 0), box(0.42, 0.02, 0.17, 0, 0.465, 0)];
for (let k = -2; k <= 2; k++) tampa.push(box(0.012, 0.012, 0.16, k * 0.09, 0.479, 0));
peca('Tampa_Valvulas', M.vermelho, tampa);

// Tampa de abastecimento de óleo
peca('Tampa_Oleo', M.amarelo, [cyl(0.022, 0.022, 0.02, 16, -0.19, 0.485, 0.045), box(0.03, 0.008, 0.006, -0.19, 0.497, 0.045)]);

// Velas de ignição + cabos (bobinas)
CIL_X.forEach((x, i) => {
  peca(`Vela_${i + 1}`, M.ceramica, [
    cyl(0.009, 0.009, 0.05, 10, x, 0.49, -0.035),
    cyl(0.013, 0.013, 0.015, 6, x, 0.468, -0.035),
  ]);
  peca(`Bobina_${i + 1}`, M.preto, [box(0.04, 0.03, 0.04, x, 0.53, -0.035)]);
});

// Coletor de admissão (lado +Z): plenum + 4 dutos
const adm = [cyl(0.035, 0.035, 0.44, 16, 0, 0.44, 0.24, 0, Math.PI / 2)];
CIL_X.forEach(x => {
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 0.37, 0.12), new THREE.Vector3(x, 0.4, 0.17), new THREE.Vector3(x, 0.44, 0.22),
  ]);
  adm.push(new THREE.TubeGeometry(curva, 8, 0.018, 10, false));
});
adm.push(cyl(0.03, 0.03, 0.06, 16, 0.25, 0.44, 0.24, 0, Math.PI / 2)); // corpo de borboleta
peca('Coletor_Admissao', M.preto, adm);

// Coletor de escape (lado -Z): 4 dutos convergindo
const esc = [];
CIL_X.forEach(x => {
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 0.36, -0.12), new THREE.Vector3(x * 0.8, 0.32, -0.18),
    new THREE.Vector3(x * 0.35, 0.24, -0.2), new THREE.Vector3(0, 0.18, -0.2),
  ]);
  esc.push(new THREE.TubeGeometry(curva, 12, 0.017, 10, false));
});
esc.push(cyl(0.028, 0.028, 0.1, 12, 0, 0.13, -0.2));
esc.push(box(0.46, 0.035, 0.012, 0, 0.36, -0.128)); // flange
peca('Coletor_Escape', M.escape, esc);

// Filtro de ar (caixa redonda acima da admissão)
peca('Filtro_Ar', M.preto, [cyl(0.1, 0.1, 0.07, 24, 0.12, 0.6, 0.1), cyl(0.04, 0.04, 0.12, 12, 0.24, 0.52, 0.2, 0, Math.PI / 4)]);

// Filtro de óleo (lateral do bloco, lado admissão)
peca('Filtro_Oleo', M.azul, [cyl(0.04, 0.04, 0.09, 20, -0.08, 0.17, 0.175, Math.PI / 2), cyl(0.03, 0.03, 0.01, 6, -0.08, 0.17, 0.225, Math.PI / 2)]);

// Vareta de óleo
peca('Vareta_Oleo', M.amarelo, [
  cyl(0.004, 0.004, 0.28, 6, 0.2, 0.3, -0.16),
  T(new THREE.TorusGeometry(0.018, 0.005, 6, 14), 0.2, 0.455, -0.16),
]);

// Frente do motor (X+): polias, alternador e correia
const frenteX = 0.275;
peca('Polia_Virabrequim', M.aco, [cyl(0.06, 0.06, 0.025, 24, frenteX, 0.12, 0, 0, Math.PI / 2), cyl(0.02, 0.02, 0.03, 12, frenteX + 0.01, 0.12, 0, 0, Math.PI / 2)]);
peca('Polia_Comando', M.aco, [cyl(0.05, 0.05, 0.022, 24, frenteX, 0.37, 0, 0, Math.PI / 2)]);
peca('Alternador', M.aluminio, [
  cyl(0.06, 0.06, 0.1, 20, frenteX - 0.04, 0.26, 0.17, 0, Math.PI / 2),
  cyl(0.025, 0.025, 0.02, 16, frenteX + 0.015, 0.26, 0.17, 0, Math.PI / 2),
]);
{
  const pts = [
    [0.12, -0.064], [0.074, -0.046], [0.056, 0], [0.075, 0.046], // virabrequim
    [0.245, 0.196], [0.275, 0.193], [0.287, 0.172], // alternador
    [0.40, 0.038], [0.421, 0], [0.405, -0.035], [0.37, -0.052], // comando
    [0.25, -0.058],
  ].map(([y, z]) => new THREE.Vector3(frenteX + 0.003, y, z));
  const curva = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const g = new THREE.TubeGeometry(curva, 80, 0.006, 6, true);
  peca('Correia', M.borracha, [g]);
}

// Volante (traseira X-)
peca('Volante', M.ferro, [cyl(0.13, 0.13, 0.02, 32, -0.265, 0.17, 0, 0, Math.PI / 2)]);

// Centraliza na base: o motor fica apoiado no plano y=0
const bb = new THREE.Box3().setFromObject(root);
root.children.forEach(c => { c.position.y -= bb.min.y; });

const exporter = new GLTFExporter();
exporter.parse(root, (glb) => {
  fs.mkdirSync('assets', { recursive: true });
  fs.writeFileSync('assets/motor-bruto.glb', Buffer.from(glb));
  console.log('Peças:', root.children.length, 'Bytes:', glb.byteLength);
}, (e) => { console.error(e); process.exit(1); }, { binary: true });
