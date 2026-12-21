// Controller：育兒資源頁。接收 View 的操作 → 更新 ResourceModel → 叫 View 重畫。
import { CENTRAL, COUNTY_BONUS_SOURCE, CHILDCARE_LINKS } from '../data/policies.js';
import { NATIONAL_HEALTH, COUNTY_HEALTH, HEALTH_SOURCE, LOCAL_SEARCH_TOPICS, NANNY } from '../data/healthResources.js';
import { ResourceModel } from '../models/resourceModel.js';
import { $ } from '../utils/dom.js';
import { PolicyView } from '../views/resources/policyView.js';
import { CalcView } from '../views/resources/calcView.js';
import { MapView } from '../views/resources/mapView.js';
import { FacilityListView } from '../views/resources/facilityListView.js';
import { HealthView } from '../views/resources/healthView.js';
import { FeedbackController } from './feedbackController.js';

export class ResourceController {
  // 相對路徑：部署在 GitHub Pages 子路徑（/repo-name/）時也找得到
  static FACILITY_URL = `${import.meta.env.BASE_URL}data/childcare.json`;
  /** localStorage 的鍵：記住上次選的縣市 */
  static STORE_KEY = 'baby-resources-county';

  #model = new ResourceModel();
  #feedback = new FeedbackController();
  #policy;
  #health;
  #calc;
  #map;
  #facilities;

  constructor() {
    try {
      const saved = localStorage.getItem(ResourceController.STORE_KEY);
      if (saved) this.#model.setCounty(saved);
    } catch { /* 無痕模式等情況讀不到，就用預設 */ }
    this.#createViews();
  }

  /** 先畫政策與試算，托育資料讀完再補 */
  async start() {
    this.#health.renderNational(NATIONAL_HEALTH, HEALTH_SOURCE);
    this.#policy.renderCentral(CENTRAL);
    this.#facilities.renderLinks(CHILDCARE_LINKS);
    this.#renderCounty();

    try {
      await this.#model.loadFacilities(ResourceController.FACILITY_URL);
    } catch (err) {
      console.warn(err);
    }
    this.#renderCounty();
    window.addEventListener('resize', () => this.#map.resize());
    return this;
  }

  // ---------- 使用者操作 ----------
  changeCounty(id) {
    this.#model.setCounty(id);
    try { localStorage.setItem(ResourceController.STORE_KEY, id); } catch { /* 存不了不影響使用 */ }
    this.#renderCounty();
  }

  pickFacility(id) {
    const model = this.#model;
    model.selectFacility(id);
    this.#facilities.render(model.visibleFacilities(), id, model.county.name);
    this.#facilities.scrollTo(id);
    this.#map.highlight(id);
  }

  #report(ctx) {
    this.#feedback.open({ page: 'RESOURCE', ...ctx });
  }

  // ---------- 建立 View，接上操作 ----------
  #createViews() {
    const model = this.#model;
    const onCounty = (id) => this.changeCounty(id);
    const onPick = (id) => this.pickFacility(id);

    this.#policy = new PolicyView(
      { central: $('#central'), select: $('#county'), county: $('#countyCard') },
      { onCounty, onReport: (t) => this.#report(t) },
    );

    this.#health = new HealthView(
      { national: $('#healthNational'), local: $('#healthLocal'), all: $('#healthAll') },
      { onCounty },
    );

    this.#calc = new CalcView({ form: $('#calcForm'), result: $('#calcResult') }, { onChange: () => this.#renderCalc() });

    this.#map = new MapView($('#map'), { onPick, onCounty });

    this.#facilities = new FacilityListView(
      { list: $('#facilityList'), search: $('#facilitySearch'), meta: $('#facilityMeta'), links: $('#childcareLinks') },
      {
        onSearch: (q) => {
          model.setQuery(q);
          model.selectFacility(null);
          this.#renderFacilities();
        },
        onPick,
        onReport: (f) => this.#report({ code: model.countyId, name: `托育據點：${f.name}` }),
      },
    );
  }

  // ---------- 畫面更新 ----------
  #renderCalc() {
    const v = this.#calc.values();
    this.#calc.render(this.#model.county.name, this.#model.estimateFor(v), v.care);
  }

  #renderFacilities() {
    const model = this.#model;
    const items = model.visibleFacilities();
    this.#map.renderCounties(model.counties, model.countByCounty(), model.countyId);
    const mapped = this.#map.render(model.county, items, model.selectedFacility);
    this.#facilities.render(items, model.selectedFacility, model.county.name);
    this.#facilities.renderMeta(model.facilityMeta, mapped, model.countyFacilities.length);
  }

  #renderCounty() {
    const model = this.#model;
    const county = model.county;
    this.#policy.renderSelect(model.counties, model.countyId, model.countByCounty());
    this.#policy.renderCounty(county, COUNTY_BONUS_SOURCE);
    this.#health.renderLocal(county, COUNTY_HEALTH[model.countyId], LOCAL_SEARCH_TOPICS, HEALTH_SOURCE);
    this.#health.renderAll(model.counties, COUNTY_HEALTH, model.countyId);
    this.#health.renderNanny($('#nannyCard'), county, NANNY, CENTRAL.childcare.quasi.base);
    this.#renderCalc();
    this.#renderFacilities();
  }
}
