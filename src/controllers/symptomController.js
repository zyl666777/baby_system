// Controller：接收 View 回報的操作 → 更新 Model → 叫 View 重畫。
// 這裡沒有畫面細節，也沒有資料規則，只負責串接。
import { SymptomModel } from '../models/symptomModel.js';
import { SceneView } from '../views/sceneView.js';
import { LoadingView } from '../views/loadingView.js';
import { ListView } from '../views/listView.js';
import { PanelView } from '../views/panelView.js';
import { CompareView } from '../views/compareView.js';
import { FeedbackController } from './feedbackController.js';
import { KnowledgeController } from './knowledgeController.js';

const byId = (id) => document.getElementById(id);

export class SymptomController {
  #model;
  #scene;
  #list;
  #panel;
  #compare;
  #report = new FeedbackController();
  #knowledge = new KnowledgeController();

  /** 讀取症狀資料（後端或本機）後建立 Controller 並開始 */
  static async start() {
    const loading = new LoadingView({ status: byId('stageStatus'), list: byId('symptomList') });
    try {
      const app = new SymptomController(await SymptomModel.load());
      app.#init();
      loading.done();
      return app;
    } catch (err) {
      loading.fail(); // 例如瀏覽器不支援 3D，不能一直停在「載入中」
      throw err;
    }
  }

  /** @param {object[]} symptoms */
  constructor(symptoms) {
    this.#model = new SymptomModel(symptoms);
    this.#createViews();
  }

  // ---------- 建立 View，把操作接到 Controller 的方法 ----------
  #createViews() {
    const model = this.#model;
    this.#scene = new SceneView(
      { viewport: byId('viewport'), tooltip: byId('tooltip'), labels: byId('labels') },
      {
        onHover: (hit) => {
          const part = hit && hit.role !== 'term' ? hit.part : null;
          if (model.setHover(part)) this.#paint();
          if (!hit) return null;
          return hit.role === 'term' ? '足月寶寶（對照用）' : model.partName(hit.part);
        },
        onPick: (hit) => {
          if (hit.role !== 'term') this.selectPart(hit.part); // 足月寶寶只是對照，點了不動作
        },
        onEmptyClick: () => this.clear(),
      },
    );
    this.#list = new ListView(
      { list: byId('symptomList') },
      { onSelectSymptom: (id) => this.selectSymptom(id), onClear: () => this.clear() },
    );
    this.#panel = new PanelView(byId('panel'), {
      onReport: (sym) => this.#report.open({ page: 'SYMPTOM', code: sym.id, name: sym.name }),
      onShare: (sym) => this.#knowledge.open({ code: sym.id, name: sym.name }),
      canShare: this.#knowledge.canSubmit,
    });
    this.#compare = new CompareView(
      {
        modeButtons: document.querySelectorAll('.mode'), hint: byId('modeHint'), card: byId('compare'),
        weeks: byId('weeks'), weeksOut: byId('weeksOut'), weeksCat: byId('weeksCat'),
        statsBody: byId('statsBody'), reset: byId('resetView'),
      },
      {
        onModeChange: (mode) => this.setMode(mode),
        onWeeksChange: (weeks) => this.setWeeks(weeks),
        onReset: () => this.clear(),
      },
    );
  }

  #init() {
    const scene = this.#scene;
    scene.setMode(this.#model.mode);
    scene.resize();
    scene.flyHome({ instant: true });
    this.#renderComparison();
    this.#renderAll();
    scene.start();
  }

  // ---------- 使用者操作 ----------
  selectPart(part) {
    this.#model.selectPart(part);
    this.#scene.focusParts([part]);
    this.#renderAll();
  }

  selectSymptom(id) {
    this.#model.selectSymptom(id);
    this.#scene.focusParts(this.#model.selectedSymptom.parts);
    this.#renderAll();
    this.#panel.reveal();
  }

  clear() {
    this.#model.clearSelection();
    this.#scene.flyHome();
    this.#renderAll();
  }

  setMode(mode) {
    if (!this.#model.setMode(mode)) return;
    this.#scene.setMode(mode);
    this.#compare.setMode(mode);
    this.#scene.flyHome();
    this.#renderAll();
  }

  setWeeks(weeks) {
    const model = this.#model;
    model.setWeeks(weeks);
    this.#renderComparison();
    if (!model.selectedPart && !model.selectedSymptomId) this.#renderPanel();
  }

  // ---------- 畫面更新 ----------
  #renderSidebar() {
    const model = this.#model;
    this.#list.renderList(
      model.visibleSymptoms().map((s) => ({ id: s.id, name: s.name })),
      {
        selectedId: model.selectedSymptomId,
        heading: model.selectedPart
          ? `${model.partName(model.selectedPart)}的相關${model.mode === 'preemie' ? '問題' : '症狀'}`
          : null,
      },
    );
  }

  #renderPanel() {
    const model = this.#model;
    const panel = this.#panel;
    const sym = model.selectedSymptom;
    if (sym) {
      panel.showSymptom(sym, SymptomModel.CARE_NOTE, sym.parts.map((p) => model.partName(p)));
      // 後端審閱過的相關衛教知識；讀回來時若已換成別的症狀就不顯示
      this.#knowledge.load(sym.id).then((list) => { if (model.selectedSymptom === sym) panel.showKnowledge(list); });
    }
    else if (model.selectedPart) panel.showPart(model.partName(model.selectedPart));
    else if (model.mode === 'preemie') panel.showPreemieIntro(model.comparison());
    else panel.showWelcome();
  }

  #paint() {
    this.#scene.paint(this.#model.highlight(), this.#model.hoverPart);
  }

  #renderAll() {
    this.#renderSidebar();
    this.#renderPanel();
    this.#paint();
  }

  #renderComparison() {
    const c = this.#model.comparison();
    this.#compare.renderComparison(c);
    this.#scene.setPreemieSize(c);
    this.#paint();
  }
}
