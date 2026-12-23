// Controller：寶寶紀錄頁。接收 View 的操作 → 更新 LogModel → 叫 View 重畫。
import { LogModel } from '../models/logModel.js';
import { FEED, DIAPER, STOOL_COLORS, STOOL_WARNINGS, GROWTH_METRICS, ML, SUPPLEMENTS, MAX_AMOUNT_LENGTH } from '../data/logOptions.js';
import { dayKey, hhmm } from '../utils/date.js';
import { $ } from '../utils/dom.js';
import { ProfileView } from '../views/log/profileView.js';
import { RecordView } from '../views/log/recordView.js';
import { SupplementView } from '../views/log/supplementView.js';
import { TodayView } from '../views/log/todayView.js';
import { GrowthView } from '../views/log/growthView.js';
import { BackupView } from '../views/log/backupView.js';
import { BabyCardView } from '../views/log/babyCardView.js';
import { ReportView } from '../views/log/reportView.js';

const SYMPTOM_PAGE = './symptoms.html';

export class LogController {
  // 介面暫存狀態（不需要存檔的部分）
  #ml = ML.initial;
  #pendingDiaper = null;
  #metric = 'weight';

  #model;
  #backup;
  #profile;
  #babyCard;
  #record;
  #supplement;
  #today;
  #growth;
  #report = new ReportView();

  constructor() {
    // 先建立 BackupView：LogModel 存檔失敗時要用它的 toast 通知
    this.#backup = new BackupView(
      {
        imageBtn: $('#imageBtn'), pdfBtn: $('#pdfBtn'), exportBtn: $('#exportBtn'),
        importFile: $('#importFile'), clearBtn: $('#clearBtn'), toast: $('#toast'),
      },
      {
        onImage: () => this.#saveReport('png'),
        onPdf: () => this.#saveReport('pdf'),
        onExport: () => this.#export(),
        onImport: (text) => this.#import(text),
        onClear: () => this.#clear(),
      },
    );
    this.#model = new LogModel((msg) => this.#toast(msg, true));
    this.#createViews();
  }

  /** 第一次畫面＋每分鐘更新「距上次餵食」 */
  start() {
    this.#renderAll();
    setInterval(() => this.#renderRecords(), 60000);
    return this;
  }

  /** 時間軸上每筆紀錄要顯示的文字 */
  static describe(e) {
    if (e.type === 'feed') return `${FEED[e.kind]}${e.ml ? ` ${e.ml} ml` : ''}`;
    if (e.type === 'supplement') {
      const label = SUPPLEMENTS.find((s) => s.id === e.kind)?.label ?? '其他';
      return `營養品：${label}${e.amount ? ` ${e.amount}` : ''}`;
    }
    const color = STOOL_COLORS.find((c) => c.id === e.color);
    return `尿布：${DIAPER[e.kind]}${color ? `（${color.label}）` : ''}`;
  }

  #toast(msg, isError = false) {
    this.#backup.toast(msg, isError);
  }

  /** 刪除後的提示，附「復原」按鈕 */
  #toastUndo(msg, restore) {
    this.#backup.toast(msg, false, () => {
      restore();
      this.#toast('已復原');
    });
  }

  // ---------- 建立 View，接上操作 ----------
  #createViews() {
    const model = this.#model;

    this.#profile = new ProfileView($('#profileCard'), {
      onEdit: () => this.#profile.edit(model.profile),
      onSave: (values) => {
        model.setProfile(values);
        this.#renderProfile();
        this.#renderGrowth();
        this.#renderCard();
        this.#toast('已儲存寶寶資料');
      },
    });

    this.#babyCard = new BabyCardView($('#babyCard'), {
      onSaveNote: (text) => {
        model.setCardNote(text);
        this.#renderCard();
        this.#toast('已儲存備註');
      },
      onPrint: () => {
        this.#renderCard(); // 更新「整理於」的時間
        document.body.classList.add('print-card');
        window.print();
      },
    });
    window.addEventListener('afterprint', () => document.body.classList.remove('print-card'));

    this.#record = new RecordView(
      {
        when: $('#when'), mlOut: $('#mlOut'), colorPick: $('#colorPick'), colorBtns: $('#colorBtns'),
        colorSkip: $('#colorSkip'), alert: $('#stoolAlert'),
        feedButtons: document.querySelectorAll('[data-feed]'),
        mlButtons: document.querySelectorAll('[data-ml]'),
        diaperButtons: document.querySelectorAll('[data-diaper]'),
      },
      {
        onFeed: (kind) => this.#feed(kind),
        onMlStep: (delta) => {
          this.#ml = Math.min(ML.max, Math.max(ML.min, this.#ml + delta));
          this.#record.setMl(this.#ml);
        },
        onDiaper: (kind) => this.#diaper(kind),
        onStoolColor: (color) => this.#stoolColor(color),
      },
      STOOL_COLORS,
    );

    this.#supplement = new SupplementView(
      { cards: $('#supplementCards'), week: $('#supplementWeek') },
      {
        onAdd: (id, amount) => this.#addSupplement(id, amount),
        onAmountChange: (id, amount) => model.setSupplementAmount(id, amount),
      },
      SUPPLEMENTS,
      MAX_AMOUNT_LENGTH,
    );

    this.#today = new TodayView(
      { stats: $('#todayStats'), since: $('#sinceFeed'), timeline: $('#timeline'), week: $('#week') },
      {
        onDelete: (id) => {
          const removed = model.deleteEvent(id);
          const render = () => {
            this.#renderRecords();
            this.#renderCard();
          };
          render();
          this.#toastUndo(`已刪除 ${hhmm(new Date(removed.t))} ${LogController.describe(removed)}`, () => {
            model.restoreEvent(removed);
            render();
          });
        },
      },
    );

    this.#growth = new GrowthView(
      { form: $('#growthForm'), tabs: $('#chartTabs'), chart: $('#growthChart'), table: $('#growthTable') },
      {
        onAdd: (values) => {
          if (!model.addGrowth(values)) return this.#toast('至少填一項數值', true);
          this.#growth.resetForm();
          this.#renderGrowth();
          this.#renderCard();
          this.#toast('已新增生長紀錄');
        },
        onMetricChange: (m) => {
          this.#metric = m;
          this.#renderGrowth();
        },
        onDelete: (id) => {
          const removed = model.deleteGrowth(id);
          const render = () => {
            this.#renderGrowth();
            this.#renderCard();
          };
          render();
          this.#toastUndo(`已刪除 ${removed.date} 的生長紀錄`, () => {
            model.restoreGrowth(removed);
            render();
          });
        },
      },
      GROWTH_METRICS,
    );
  }

  // ---------- 使用者操作 ----------
  #addEvent(ev) {
    this.#model.addEvent(this.#record.time, ev);
    this.#record.resetTime();
    this.#renderRecords();
    this.#renderCard();
  }

  #feed(kind) {
    const ml = this.#ml;
    this.#addEvent({ type: 'feed', kind, ...(kind === 'bottle' ? { ml } : {}) });
    this.#toast(`已記錄：${FEED[kind]}${kind === 'bottle' ? ` ${ml} ml` : ''}`);
  }

  #diaper(kind) {
    this.#record.showAlert(null);
    if (kind === 'wet') {
      this.#addEvent({ type: 'diaper', kind });
      this.#toast('已記錄：濕尿布');
      return;
    }
    this.#pendingDiaper = kind; // 有大便：先問顏色
    this.#record.showColorPicker(true);
  }

  #stoolColor(color) {
    const kind = this.#pendingDiaper;
    this.#addEvent({ type: 'diaper', kind, ...(color ? { color: color.id } : {}) });
    this.#toast(`已記錄：${DIAPER[kind]}${color ? `（${color.label}）` : ''}`);
    this.#record.showColorPicker(false);
    this.#pendingDiaper = null;
    if (color?.warn) this.#record.showAlert(STOOL_WARNINGS[color.warn], SYMPTOM_PAGE);
  }

  #addSupplement(id, text) {
    this.#model.setSupplementAmount(id, text); // 有些手機點按鈕時，輸入框不會先觸發 change
    const amount = this.#model.supplementAmounts[id];
    const time = this.#record.time;
    const ev = { type: 'supplement', kind: id, ...(amount ? { amount } : {}) };
    this.#addEvent(ev);
    const day = dayKey(time) === dayKey(new Date()) ? '' : `${dayKey(time)} `;
    this.#toast(`已記錄 ${day}${hhmm(time)} ${LogController.describe(ev)}`);
  }

  #export() {
    const blob = new Blob([this.#model.exportJson()], { type: 'application/json' });
    this.#backup.download(blob, `寶寶紀錄-${dayKey(new Date())}.json`);
  }

  /** @param {'png' | 'pdf'} type */
  async #saveReport(type) {
    const model = this.#model;
    if (!model.profile && !model.growth.length && !model.data.events.length) {
      return this.#toast('還沒有紀錄可以存', true);
    }
    try {
      const data = this.#reportData();
      const blob = type === 'pdf' ? await this.#report.toPdf(data) : await this.#report.toPng(data);
      this.#backup.download(blob, `寶寶紀錄-${dayKey(new Date())}.${type}`);
      this.#toast(type === 'pdf' ? '已產生 PDF' : '已產生圖片');
    } catch {
      this.#toast('產生失敗，請再試一次', true);
    }
  }

  /** 把 Model 的資料整理成報告要顯示的文字 */
  #reportData() {
    const model = this.#model;
    const p = model.profile;
    const now = new Date();
    const days = model.recentDays(7).reverse(); // 新的在前
    const supplements = model.supplementSummary(7);
    const unit = (v, u) => (v != null ? `${v} ${u}` : '—');
    return {
      title: `${p?.name || '寶寶'}的紀錄`,
      subtitle: model.ageText(),
      printedAt: `${dayKey(now)} ${hhmm(now)}`,
      note: model.cardNote,
      facts: [
        ['出生日期', p?.birthDate || '—'],
        ['性別', { M: '男', F: '女' }[p?.sex] ?? '—'],
        ['出生週數', p?.gaWeeks ? `${p.gaWeeks} 週` : '—'],
      ],
      tables: [
        {
          title: '最近 7 天',
          head: ['日期', '餵食', '瓶餵量', '濕尿布', '大便'],
          rows: days.map((d) => [dayKey(d.date), `${d.feeds} 次`, d.bottleMl ? `${d.bottleMl} ml` : '—', `${d.wet} 片`, `${d.dirty} 次`]),
          empty: '',
        },
        ...(supplements.length ? [{
          title: '最近 7 天的營養品',
          head: ['日期', ...supplements.map((s) => s.label)],
          rows: days.map((d) => [dayKey(d.date), ...supplements.map((s) => (d.supplements[s.id] ? `${d.supplements[s.id]} 次` : '—'))]),
          empty: '',
        }] : []),
        {
          title: '生長紀錄',
          head: ['日期', ...Object.values(GROWTH_METRICS).map((m) => m.label)],
          rows: [...model.growth].reverse().map((g) => [g.date, ...Object.entries(GROWTH_METRICS).map(([k, m]) => unit(g[k], m.unit))]),
          empty: '還沒有生長紀錄',
        },
      ],
      days: days
        .map((d) => ({
          label: dayKey(d.date),
          text: model.eventsOn(d.date).map((e) => `${hhmm(new Date(e.t))} ${LogController.describe(e)}`).join('、'),
        }))
        .filter((d) => d.text),
    };
  }

  #import(text) {
    let data;
    try {
      data = LogModel.parseBackup(text);
    } catch {
      return this.#toast('檔案格式不正確', true);
    }
    this.#backup.hideToast(); // 資料整批換掉後，先前的「復原」不能再按
    if (!this.#backup.confirm('匯入會取代目前這台裝置上的所有紀錄，確定嗎？')) return;
    this.#model.replaceAll(data);
    this.#renderAll();
    this.#toast('已匯入備份');
  }

  #clear() {
    this.#backup.hideToast();
    if (!this.#backup.confirm('確定要清除這台裝置上的所有紀錄嗎？建議先匯出備份。')) return;
    this.#model.clear();
    this.#renderAll();
  }

  // ---------- 畫面更新 ----------
  #renderProfile() {
    const model = this.#model;
    if (model.profile) this.#profile.show(model.profile, model.ageText());
    else this.#profile.edit(null);
  }

  #renderRecords() {
    const model = this.#model;
    const { events, summary } = model.today();
    this.#today.renderToday(
      summary,
      events.map((e) => ({ id: e.id, time: new Date(e.t), type: e.type, text: LogController.describe(e) })),
      model.minutesSinceLastFeed(),
    );
    const days = model.recentDays(7);
    this.#today.renderWeek(days);

    const times = {};
    for (const e of [...events].reverse()) {
      if (e.type === 'supplement') (times[e.kind] ??= []).push(hhmm(new Date(e.t)));
    }
    this.#supplement.renderToday(times);
    this.#supplement.renderWeek(days);
  }

  #renderGrowth() {
    const model = this.#model;
    const metric = this.#metric;
    this.#growth.renderChart(model.growthPoints(metric), {
      metric, hasBirthDate: Boolean(model.profile?.birthDate), corrected: model.isPreterm(),
    });
    this.#growth.renderTable([...model.growth].reverse());
  }

  #renderCard() {
    const model = this.#model;
    const stool = model.lastStool();
    const color = stool && STOOL_COLORS.find((c) => c.id === stool.color);
    const now = new Date();
    this.#babyCard.render({
      profile: model.profile,
      ageText: model.ageText(),
      growth: model.latestGrowth(),
      metrics: GROWTH_METRICS,
      average: model.dailyAverage(7),
      stool: color ? { label: color.label, date: dayKey(new Date(stool.t)) } : null,
      supplements: model.supplementSummary(7),
      note: model.cardNote,
      printedAt: `${dayKey(now)} ${hhmm(now)}`,
    });
  }

  #renderAll() {
    this.#renderProfile();
    this.#supplement.setAmounts(this.#model.supplementAmounts);
    this.#renderRecords();
    this.#renderGrowth();
    this.#renderCard();
  }
}
