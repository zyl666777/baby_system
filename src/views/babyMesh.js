import * as THREE from 'three';

// 「積木寶寶」：用基本形狀拼出寶寶，每個可點的部位都有 userData.partId。
// 繼承 THREE.Group，所以可以直接加進場景、縮放、移動；部位相關的計算寫成方法。
// 之後換成 .glb 模型時，只要模型裡的物件名稱對應到 symptoms.js 的 parts，SceneView 幾乎不用改。

const DIAPER = 0xf6f3ee;
const ONESIE = 0xb3cdbe;

export class BabyMesh extends THREE.Group {
  /** 足月寶寶的膚色 */
  static SKIN = new THREE.Color(0xf3c9a8);

  /** 坐姿寶寶，高度約 2.6 單位，腳底在 y = -0.1 附近 */
  constructor({ onesie = ONESIE } = {}) {
    super();
    this.#build(onesie);
  }

  /** 改變皮膚底色（早產兒皮膚較紅、較透） */
  setSkinColor(color) {
    this.traverse((o) => {
      if (o.isMesh && o.userData.isSkin) o.userData.baseColor.copy(color);
    });
  }

  /** 計算某個部位在世界座標中的中心點，給鏡頭對焦用 */
  partCenter(partId) {
    this.updateMatrixWorld(true);
    const box = new THREE.Box3();
    this.traverse((obj) => {
      if (obj.isMesh && obj.userData.partId === partId) box.expandByObject(obj);
    });
    return box.isEmpty() ? this.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
  }

  /** 這個寶寶身上所有的 Mesh（給點擊偵測用） */
  get meshes() {
    const list = [];
    this.traverse((o) => o.isMesh && list.push(o));
    return list;
  }

  // ---------- 建立模型 ----------
  static #material(color) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0 });
  }

  /** 可點、會變色的部位 */
  #addPart(geometry, color, partId, { skin = false } = {}) {
    const mesh = new THREE.Mesh(geometry, BabyMesh.#material(color));
    mesh.userData.partId = partId;
    mesh.userData.baseColor = mesh.material.color.clone();
    mesh.userData.isSkin = skin;
    mesh.castShadow = true;
    this.add(mesh);
    return mesh;
  }

  /** 裝飾（眼睛、臉頰、嘴巴），不跟著變色 */
  #addDecor(geometry, color, partId) {
    const mesh = new THREE.Mesh(geometry, BabyMesh.#material(color));
    mesh.userData.partId = partId;
    mesh.userData.decor = true;
    this.add(mesh);
    return mesh;
  }

  #build(onesie) {
    const SKIN = BabyMesh.SKIN;

    // 頭（寶寶的頭比例比大人大）
    const head = this.#addPart(new THREE.SphereGeometry(0.62, 48, 32), SKIN, 'head', { skin: true });
    head.position.set(0, 2.0, 0);

    for (const side of [-1, 1]) {
      const ear = this.#addPart(new THREE.SphereGeometry(0.13, 16, 12), SKIN, 'head', { skin: true });
      ear.position.set(side * 0.6, 2.0, 0);
      ear.scale.set(0.6, 1, 0.8);

      const eye = this.#addDecor(new THREE.SphereGeometry(0.06, 16, 12), 0x2b2b2b, 'head');
      eye.position.set(side * 0.2, 2.07, 0.57);

      const cheek = this.#addDecor(new THREE.SphereGeometry(0.09, 16, 12), 0xf2a7a0, 'head');
      cheek.position.set(side * 0.33, 1.9, 0.5);
      cheek.scale.set(1, 0.6, 0.4);
    }
    const mouth = this.#addDecor(new THREE.TorusGeometry(0.07, 0.018, 8, 24, Math.PI), 0x8a4b45, 'head');
    mouth.position.set(0, 1.85, 0.6);
    mouth.rotation.z = Math.PI;

    // 脖子：把頭和身體接起來
    const neck = this.#addPart(new THREE.CylinderGeometry(0.22, 0.26, 0.3, 24), SKIN, 'head', { skin: true });
    neck.position.set(0, 1.5, 0);

    // 胸部
    const chest = this.#addPart(new THREE.CapsuleGeometry(0.5, 0.25, 8, 24), onesie, 'chest');
    chest.position.set(0, 1.12, 0);
    chest.scale.set(1, 0.9, 0.8);

    // 肚子
    const belly = this.#addPart(new THREE.SphereGeometry(0.55, 32, 24), onesie, 'belly');
    belly.position.set(0, 0.66, 0.04);
    belly.scale.set(1, 0.75, 0.85);

    // 尿布區
    const diaper = this.#addPart(new THREE.SphereGeometry(0.52, 32, 24), DIAPER, 'diaper');
    diaper.position.set(0, 0.28, 0);
    diaper.scale.set(1.05, 0.6, 0.85);

    // 手臂：肩膀球 + 手臂 + 手，接在胸部兩側
    for (const side of [-1, 1]) {
      const shoulder = this.#addPart(new THREE.SphereGeometry(0.19, 20, 16), onesie, 'arms');
      shoulder.position.set(side * 0.46, 1.32, 0);

      const arm = this.#addPart(new THREE.CapsuleGeometry(0.15, 0.42, 8, 16), SKIN, 'arms', { skin: true });
      arm.position.set(side * 0.6, 1.02, 0.08);
      arm.rotation.z = side * 0.32;
      arm.rotation.x = -0.25;

      const hand = this.#addPart(new THREE.SphereGeometry(0.15, 16, 12), SKIN, 'arms', { skin: true });
      hand.position.set(side * 0.7, 0.72, 0.18);
    }

    // 腿：坐姿往前伸，腳掌朝上
    for (const side of [-1, 1]) {
      const leg = this.#addPart(new THREE.CapsuleGeometry(0.19, 0.55, 8, 16), SKIN, 'legs', { skin: true });
      leg.position.set(side * 0.3, 0.1, 0.5);
      leg.rotation.x = Math.PI / 2;

      const foot = this.#addPart(new THREE.SphereGeometry(0.17, 16, 12), SKIN, 'legs', { skin: true });
      foot.position.set(side * 0.31, 0.2, 0.98);
      foot.scale.set(0.85, 1.25, 0.75);
    }
  }
}
