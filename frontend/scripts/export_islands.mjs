import fs from 'fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Polyfills
global.window = global;
global.document = { createElement: () => ({}) };
global.FileReader = class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(buf => {
      this.result = buf;
      if (typeof this.onload === 'function') this.onload({ target: { result: buf } });
    });
  }
};

const LCG = (seed) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

const periodEnvironments = {
  Cambrian: { groundColor: '#99AAB5', waterLevel: -1.0, decor: { rocks: 8, rockColor: '#2b2b2b', rockType: 'round', seaweed: 8, seaweedColor: '#0b5220' } },
  Ordovician: { groundColor: '#8E7E91', waterLevel: -1, decor: { rocks: 7, rockType: 'sharp', coral: 6, seaweed: 5, seaweedColor: '#800080', ferns: 8 } },
  Silurian: { groundColor: '#A18262', waterLevel: -1.5, decor: { ferns: 15, trees: 3, treeType: 'bare', rocks: 4 } },
  Devonian: { groundColor: '#5C4033', waterLevel: -1.5, decor: { trees: 5, treeType: 'broadleaf', puddles: 4, ferns: 6, rocks: 2 } },
  Carboniferous: { groundColor: '#362819', waterLevel: -1.8, decor: { trees: 10, treeType: 'horsetail', ferns: 8, rocks: 2 } },
  Permian: { groundColor: '#B3472B', waterLevel: -6, decor: { rocks: 10, rockColor: '#8f3314', rockType: 'cracked', trees: 4, treeType: 'thorny' } },
  Triassic: { groundColor: '#D1B273', waterLevel: -4, decor: { trees: 4, treeType: 'conifer', ferns: 5, rocks: 5 } },
  Jurassic: { groundColor: '#5C4033', waterLevel: -2, decor: { trees: 10, treeType: 'jurassic', ferns: 12, rocks: 2 } },
  Cretaceous: { groundColor: '#5C4033', waterLevel: -1.8, decor: { trees: 8, treeType: 'broadleaf', flowers: 15, puddles: 3 } },
  Paleogene: { groundColor: '#664b32', waterLevel: -2.5, decor: { trees: 8, treeType: 'broadleaf', ferns: 3, rocks: 3 } },
  Neogene: { groundColor: '#deb676', waterLevel: -3, decor: { flowers: 15, flowerColor: '#a6ba59', trees: 3, treeType: 'broadleaf', rocks: 6 } },
  Quaternary: { groundColor: '#dbe8ed', waterLevel: -3.5, decor: { trees: 5, treeType: 'conifer', snow: 10, rocks: 4 } }
};

const generateSceneForPeriod = (period, envConfig) => {
  const scene = new THREE.Scene();
  const decor = envConfig.decor || {};
  const rand = LCG(period.length * 100);

  const getPos = (minR = 3, maxR = 15) => {
    const r = minR + rand() * (maxR - minR);
    const theta = rand() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const y = Math.sqrt(Math.max(0, 16 * 16 - r * r)) * 0.2 - 3.2 - 0.05;
    return [x, y, z];
  };

  // Đảo nguyên khối
  const islandGeo = new THREE.SphereGeometry(16, 64, 32);
  const islandMat = new THREE.MeshStandardMaterial({ color: envConfig.groundColor, roughness: 0.95, metalness: 0.02 });
  const island = new THREE.Mesh(islandGeo, islandMat);
  island.position.set(0, -3.2, 0);
  island.scale.set(1, 0.2, 1);
  scene.add(island);

  // Rocks
  for(let i=0; i<(decor.rocks||0); i++) {
    const p = getPos(2, 15);
    const scale = 0.5 + rand() * 1.2;
    let geo = new THREE.SphereGeometry(1, 4, 4);
    if(decor.rockType === 'sharp') geo = new THREE.ConeGeometry(1, 2, 4);
    if(decor.rockType === 'cracked') geo = new THREE.DodecahedronGeometry(1, 0);
    const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: decor.rockColor || '#555555', roughness: 0.9}));
    rock.position.set(p[0], p[1] + (decor.rockType==='round' ? -0.2 : 0), p[2]);
    rock.rotation.set(rand()*Math.PI, rand()*Math.PI, 0);
    rock.scale.set(scale, scale, scale);
    scene.add(rock);
  }

  // Trees
  for(let i=0; i<(decor.trees||0); i++) {
    const p = getPos(4, 15);
    const scale = 0.7 + rand() * 0.8;
    const group = new THREE.Group();
    group.position.set(p[0], p[1], p[2]);
    group.rotation.set(0, rand()*Math.PI*2, 0);
    group.scale.set(scale, scale, scale);
    
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 5), new THREE.MeshStandardMaterial({color: '#3b2b1a'}));
    trunk.position.set(0, 1.5, 0);
    group.add(trunk);

    if(decor.treeType === 'conifer') {
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 8), new THREE.MeshStandardMaterial({color:'#2d5236'}));
      top.position.set(0, 3.5, 0);
      group.add(top);
    } else if (decor.treeType === 'broadleaf') {
      const top = new THREE.Mesh(new THREE.SphereGeometry(2, 6, 6), new THREE.MeshStandardMaterial({color:'#3a752e'}));
      top.position.set(0, 3.5, 0);
      group.add(top);
    } else if (decor.treeType === 'horsetail') {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 5, 6), new THREE.MeshStandardMaterial({color:'#22471b'}));
      top.position.set(0, 4, 0);
      group.add(top);
    } else if (decor.treeType === 'jurassic') {
      const top = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 7), new THREE.MeshStandardMaterial({color:'#1f4d1e'}));
      top.position.set(0, 4, 0);
      group.add(top);
    } else if(decor.treeType === 'thorny') {
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color:'#5e381b'}));
      top.position.set(0, 2.5, 0);
      group.add(top);
    }
    
    scene.add(group);
  }

  // Ferns
  for(let i=0; i<(decor.ferns||0); i++) {
    const p = getPos(2, 14);
    const scale = 0.4 + rand() * 0.6;
    const group = new THREE.Group();
    group.position.set(p[0], p[1], p[2]);
    group.scale.set(scale, scale, scale);
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4), new THREE.MeshStandardMaterial({color: '#2f661a'}));
    f1.position.set(0,0.3,0); f1.rotation.set(0.4,0,0);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4), new THREE.MeshStandardMaterial({color: '#2f661a'}));
    f2.position.set(0,0.3,0); f2.rotation.set(-0.4,0,0);
    group.add(f1, f2);
    scene.add(group);
  }

  return scene;
};

const exportFiles = async () => {
    const exporter = new GLTFExporter();
    if (!fs.existsSync('./public/textures')) {
      fs.mkdirSync('./public/textures', { recursive: true });
    }

    for (const [period, env] of Object.entries(periodEnvironments)) {
        const scene = generateSceneForPeriod(period, env);
        
        await new Promise((resolve) => {
            exporter.parse(scene, (gltf) => {
                const buffer = Buffer.from(gltf);
                fs.writeFileSync(`./public/textures/${period.toLowerCase()}_island.glb`, buffer);
                console.log(`Saved ${period.toLowerCase()}_island.glb`);
                resolve();
            }, (err) => {
                console.error(err);
                resolve();
            }, { binary: true });
        });
    }
    console.log("All done!");
};

exportFiles();
