import {
  articles,
  communityPosts,
  exchanges,
  expressionSteps,
  journalLayers,
  librarySections,
  locations,
  moodPosts,
  radioColumns,
  rewardArtwork,
  stories,
  tasks,
} from '../data';
import type { AppStore } from '../store';
import type {
  IslandLocationId,
  LibraryArticle,
  Role,
  SaveStateV1,
  StoryItem,
  TaskId,
} from '../types';
import { escapeHtml, formatDate, moonPhases, phaseSvg } from './helpers';

interface SceneController {
  travelTo(location: IslandLocationId): void;
  setTheme(): void;
}

type PlazaTab = 'radio' | 'wall' | 'mood';

export class AppUI {
  private store: AppStore;
  private scene: SceneController | null = null;
  private currentZone: IslandLocationId | null = null;
  private plazaTab: PlazaTab = 'radio';
  private selectedPiece: number | null = null;
  private pendingExchangeFocus = false;
  private modalCleanup: (() => void) | null = null;
  private journalEntries: Array<{ layer: string; privacy: string; text: string }> = [];
  private draftPosts = structuredClone(communityPosts);
  private draftMoods = structuredClone(moodPosts);

  private zonePanel = this.el<HTMLElement>('#zone-panel');
  private zoneContent = this.el<HTMLElement>('#zone-content');
  private zoneTitle = this.el<HTMLElement>('#zone-title');
  private zoneKicker = this.el<HTMLElement>('#zone-kicker');
  private zoneDescription = this.el<HTMLElement>('#zone-description');
  private zoneImage = this.el<HTMLImageElement>('#zone-image');
  private modalRoot = this.el<HTMLElement>('#modal-root');
  private toastEl = this.el<HTMLElement>('#toast');
  private statusText = this.el<HTMLElement>('#travel-status-text');
  private srStatus = this.el<HTMLElement>('#sr-status');
  private toastTimer = 0;

  constructor(store: AppStore) {
    this.store = store;
    this.bind();
    this.store.applyTheme();
    this.renderHud(this.store.snapshot);
    this.store.on('state:changed', (state) => {
      this.renderHud(state);
      if (this.currentZone) this.renderZone(this.currentZone, state);
    });
    this.store.on('travel:start', ({ location }) => {
      const target = locations.find((item) => item.id === location);
      this.statusText.textContent = `月亮宝宝正前往${target?.title ?? '目的地'}…`;
      document.body.classList.add('is-traveling');
    });
    this.store.on('travel:arrive', ({ location }) => {
      document.body.classList.remove('is-traveling');
      this.statusText.textContent = '抵达了。点开地点查看，或继续在岛上散步。';
      this.openZone(location);
    });
    this.store.on('zone:close', () => this.closeZone());
  }

  setScene(scene: SceneController): void {
    this.scene = scene;
  }

  showFirstRun(): void {
    if (this.store.snapshot.started) return;
    window.setTimeout(() => this.openGuide(true), 450);
  }

  private el<T extends Element>(selector: string): T {
    const node = document.querySelector<T>(selector);
    if (!node) throw new Error(`Missing element: ${selector}`);
    return node;
  }

  private bind(): void {
    document.querySelectorAll<HTMLElement>('[data-go-location]').forEach((button) => {
      button.addEventListener('click', () => {
        this.goTo(button.dataset.goLocation as IslandLocationId);
      });
    });

    this.el<HTMLButtonElement>('#zone-close').addEventListener('click', () => this.closeZone());
    this.el<HTMLButtonElement>('#settings-button').addEventListener('click', () => this.openSettings());
    this.el<HTMLButtonElement>('#search-button').addEventListener('click', () => this.openSearch());
    this.el<HTMLButtonElement>('#open-guide').addEventListener('click', () => this.openGuide(false));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (this.modalRoot.classList.contains('is-open')) {
          this.closeModal();
          return;
        }
        if (this.currentZone) this.closeZone();
      }
      if (
        !this.modalRoot.classList.contains('is-open') &&
        !this.currentZone &&
        !event.ctrlKey &&
        !event.metaKey &&
        /^[1-5]$/.test(event.key)
      ) {
        const location = locations[Number(event.key) - 1];
        if (location) this.goTo(location.id);
      }
    });

  }

  private goTo(locationId: IslandLocationId): void {
    if (this.currentZone) this.closeZone();
    if (!this.scene) return;
    document.querySelectorAll('.place-dock__item').forEach((item) => {
      item.classList.toggle('is-target', (item as HTMLElement).dataset.goLocation === locationId);
    });
    this.scene.travelTo(locationId);
  }

  private openZone(locationId: IslandLocationId): void {
    const location = locations.find((item) => item.id === locationId);
    if (!location) return;
    this.currentZone = locationId;
    this.zoneTitle.textContent = location.title;
    this.zoneKicker.textContent = `${location.number} / ${location.subtitle}`;
    this.zoneDescription.textContent = location.description;
    this.zoneImage.src = location.image;
    this.zoneImage.alt = `${location.title}场景`;
    this.zonePanel.style.setProperty('--zone-accent', location.accent);
    this.renderZone(locationId, this.store.snapshot);
    this.zonePanel.classList.add('is-open');
    this.zonePanel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('zone-open');
    window.setTimeout(() => this.el<HTMLButtonElement>('#zone-close').focus(), 180);
    this.srStatus.textContent = `已经抵达${location.title}`;
    if (this.pendingExchangeFocus && locationId === 'journal-workshop') {
      this.pendingExchangeFocus = false;
      window.setTimeout(() => {
        document.querySelector<HTMLElement>('#exchange-section')?.scrollIntoView({
          behavior: this.store.snapshot.preferences.motion === 'reduced' ? 'auto' : 'smooth',
          block: 'start',
        });
      }, 420);
    }
  }

  private closeZone(): void {
    this.zonePanel.classList.remove('is-open');
    this.zonePanel.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('zone-open');
    this.currentZone = null;
    window.setTimeout(() => this.el<HTMLButtonElement>('#open-guide').focus(), 120);
  }

  private renderZone(locationId: IslandLocationId, state: Readonly<SaveStateV1>): void {
    if (locationId === 'moon-house') this.zoneContent.innerHTML = this.moonHouseTemplate(state);
    if (locationId === 'star-plaza') this.zoneContent.innerHTML = this.plazaTemplate(state);
    if (locationId === 'story-theater') this.zoneContent.innerHTML = this.theaterTemplate();
    if (locationId === 'moon-academy') this.zoneContent.innerHTML = this.academyTemplate();
    if (locationId === 'journal-workshop') this.zoneContent.innerHTML = this.workshopTemplate(state);
    this.bindZoneActions();
  }

  private bindZoneActions(): void {
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-task-id]').forEach((button) => {
      button.addEventListener('click', () => this.completeTask(button.dataset.taskId as TaskId, button));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-focus-id]').forEach((button) => {
      button.addEventListener('click', () => this.completeFocus(button));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-mood-checkin]').forEach((button) => {
      button.addEventListener('click', () => this.completeMood(button));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-open-shop]').forEach((button) => {
      button.addEventListener('click', () => this.goToExchange());
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-plaza-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        this.plazaTab = button.dataset.plazaTab as PlazaTab;
        this.renderZone('star-plaza', this.store.snapshot);
      });
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-article-id]').forEach((button) => {
      button.addEventListener('click', () => {
        const article = articles.find((item) => item.id === button.dataset.articleId);
        if (article) this.openArticle(article);
      });
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('button[data-story-id]').forEach((button) => {
      button.addEventListener('click', () => {
        const story = stories.find((item) => item.id === button.dataset.storyId);
        if (story) this.openStory(story);
      });
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-send-star]').forEach((button) => {
      button.addEventListener('click', () => {
        if (button.classList.contains('is-sent')) return;
        button.classList.add('is-sent');
        button.textContent = '✦ 已经送到';
        this.toast('一颗星已经送到。它不评价，只表示“我看见你了”。');
      });
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-open-compose]').forEach((button) => {
      button.addEventListener('click', () => this.openCompose(button.dataset.openCompose ?? 'post'));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-mood-id]').forEach((button) => {
      button.addEventListener('click', () => this.openMood(button.dataset.moodId ?? ''));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-journal-layer]').forEach((button) => {
      button.addEventListener('click', () => this.openJournal(button.dataset.journalLayer ?? 'diary'));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-open-puzzle]').forEach((button) => {
      button.addEventListener('click', () => this.openPuzzle());
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-exchange-id]').forEach((button) => {
      button.addEventListener('click', () => this.exchange(button.dataset.exchangeId ?? ''));
    });
    this.zoneContent.querySelectorAll<HTMLButtonElement>('[data-read-text]').forEach((button) => {
      button.addEventListener('click', () => this.speak(button.dataset.readText ?? ''));
    });
  }

  private moonHouseTemplate(state: Readonly<SaveStateV1>): string {
    const completed = state.daily.completed.length;
    const streakStep = state.streak.count === 0
      ? 0
      : ((state.streak.count - 1) % 7) + 1;
    const roleNote = state.role === 'visitor'
      ? '你正以岛外人的身份参观：不必先完成所有事，可以先理解每个动作为什么重要。'
      : state.profileMode === 'child'
        ? '儿童版只保留三件清楚的小事。家长视图看见完成状态，看不到私密正文。'
        : '做不到全部也没关系。至少完成两件，今天就算被好好照顾过一次。';

    return `
      <div class="zone-intro">
        <span class="zone-intro__mark">${phaseSvg(3, 32)}</span>
        <p>${roleNote}</p>
      </div>
      <div class="split-layout">
        <div class="zone-main">
          <div class="section-heading">
            <div><span class="eyebrow">DAILY CARE / 今日照护</span><h3>今天的三件小事</h3></div>
            <span class="counter-pill">${completed} / 3</span>
          </div>
          <div class="focus-card ${state.daily.focusDone ? 'is-done' : ''}">
            <div class="focus-card__mark">${phaseSvg(4, 42)}</div>
            <div class="focus-card__copy">
              <span class="eyebrow">FOCUS CARD · 主任务</span>
              <b>出门前，为自己做好今天的防护</b>
              <small>完成最重要的这一步，月光值直接增加 5 点。</small>
            </div>
            <button type="button" class="focus-card__action" data-focus-id>
              ${state.daily.focusDone ? '✓ 今天做好了' : '我做好了'} <em>+5</em>
            </button>
          </div>
          <div class="task-list">
            ${tasks.map((task) => {
              const done = state.daily.completed.includes(task.id);
              return `
                <button type="button" class="task-card ${done ? 'is-done' : ''}" data-task-id="${task.id}">
                  <span class="task-card__icon">${task.icon}</span>
                  <span class="task-card__copy"><b>${task.title}</b><small>${task.description}</small></span>
                  <span class="task-card__action">${done ? '✓ 已完成 +2' : `${task.action} · +2`}</span>
                </button>`;
            }).join('')}
          </div>
          <div class="day-progress">
            <div class="day-progress__track"><i style="width:${(completed / 3) * 100}%"></i></div>
            <p>${completed >= 2
              ? state.daily.fragmentAwarded
                ? '今天已经成立。月相碎片只在第一次达到目标时发放。'
                : '已经完成两件小事，一块月相正在回到天空。'
              : '完成任意两件，即算今天成立，并得到一块月相碎片。'}</p>
          </div>
        </div>
        <aside class="zone-aside">
          <div class="mini-card mini-card--moon">
            <span class="eyebrow">TONIGHT’S MOON</span>
            <div class="moon-hero">${phaseSvg(3, 76)}</div>
            <h3>盈凸月</h3>
            <p>“快要满了，还想再撑一下。”</p>
            <button type="button" data-mood-checkin class="${state.daily.moodDone ? 'is-done' : ''}">
              ${state.daily.moodDone ? '✓ 月相已记下 +1' : '记下今晚的月亮 · +1'}
            </button>
          </div>
          <button type="button" class="streak-card" data-open-shop>
            <span class="line-icon streak-card__jar" style="--icon-image:url('${rewardArtwork.jar}')" aria-hidden="true"></span>
            <span class="streak-card__copy">
              <small>连续守护</small>
              <b>第 ${streakStep} / 7 天</b>
              <i><span style="width:${(streakStep / 7) * 100}%"></span></i>
            </span>
            <span class="line-icon streak-card__chest" style="--icon-image:url('${rewardArtwork.chest}')" aria-hidden="true"></span>
            <em>→</em>
          </button>
        </aside>
      </div>
    `;
  }

  private plazaTemplate(state: Readonly<SaveStateV1>): string {
    const content = this.plazaTab === 'radio'
      ? `
        <div class="radio-grid">
          ${radioColumns.map((column) => `
            <button type="button" class="radio-card tile-${column.tone}" data-read-text="${column.title}。${column.description}">
              <span class="radio-card__icon">${column.icon}</span>
              <span><b>${column.title}</b><small>${column.description}</small></span>
              <span class="radio-card__play">▶</span>
            </button>
          `).join('')}
        </div>`
      : this.plazaTab === 'wall'
        ? `
          <div class="section-heading compact">
            <div><span class="eyebrow">CHEER WALL</span><h3>打气墙</h3></div>
            <button type="button" class="text-button" data-open-compose="post">＋ 写下一点</button>
          </div>
          <div class="post-grid">
            ${this.draftPosts.map((post) => `
              <article class="post-card">
                <div class="post-card__head"><span class="avatar">${post.avatar}</span><div><b>${post.author}</b><small>${post.time}</small></div></div>
                <p>${post.text}</p>
                <div class="post-card__foot"><span>✦ ${post.stars}</span><span>${post.replies} 句回应</span><button type="button" data-send-star>送一颗星</button></div>
              </article>
            `).join('')}
          </div>`
        : `
          <div class="section-heading compact">
            <div><span class="eyebrow">MOOD SKY</span><h3>心情广场</h3></div>
            <button type="button" class="text-button" data-open-compose="mood">☾ 匿名说一句</button>
          </div>
          <div class="mood-grid">
            ${this.draftMoods.map((mood) => `
              <button type="button" class="mood-card" data-mood-id="${mood.id}">
                ${phaseSvg(mood.phase, 34)}
                <span>${mood.text}</span>
                <small>${mood.time} · ${mood.replies} 句回应 · 仅岛内人可见</small>
              </button>
            `).join('')}
          </div>`;

    return `
      <div class="zone-intro">
        <span class="zone-intro__mark">◐</span>
        <p>先旁听，再决定是否开口。每一次表达都由你选择身份、可见范围和停下来的位置。</p>
      </div>
      <div class="plaza-tabs" role="tablist" aria-label="星光广场栏目">
        <button type="button" role="tab" aria-selected="${this.plazaTab === 'radio'}" class="${this.plazaTab === 'radio' ? 'is-active' : ''}" data-plaza-tab="radio">月光电台 <small>6 个栏目</small></button>
        <button type="button" role="tab" aria-selected="${this.plazaTab === 'wall'}" class="${this.plazaTab === 'wall' ? 'is-active' : ''}" data-plaza-tab="wall">打气墙 <small>同伴回应</small></button>
        <button type="button" role="tab" aria-selected="${this.plazaTab === 'mood'}" class="${this.plazaTab === 'mood' ? 'is-active' : ''}" data-plaza-tab="mood">心情广场 <small>匿名月相</small></button>
        <span class="privacy-badge">隐私分级 · ${state.preferences.contrast === 'high' ? '高对比' : '默认'}</span>
      </div>
      <div class="split-layout">
        <div class="zone-main">${content}</div>
        <aside class="zone-aside">
          <div class="ladder-card">
            <span class="eyebrow">FIVE STEPS TO SPEAK</span>
            <h3>五级表达阶梯</h3>
            <div class="ladder">
              ${expressionSteps.map((step) => `
                <div class="ladder__step">
                  <span>${step.level}</span>
                  <div><b>${step.title}</b><small>${step.detail}</small></div>
                  <em>${step.privacy}</em>
                </div>
              `).join('')}
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  private theaterTemplate(): string {
    return `
      <div class="zone-intro">
        <span class="zone-intro__mark">◒</span>
        <p>不把真实生活剪成励志口号。这里保留具体场景、犹豫，以及每个人自己找到的办法。</p>
      </div>
      <div class="feature-story">
        <img src="${stories[1].image}" alt="" />
        <div>
          <span class="eyebrow">TONIGHT’S FEATURE · ${stories[1].duration}</span>
          <h3>${stories[1].title}</h3>
          <p>“${stories[1].quote}”</p>
          <button type="button" data-story-id="${stories[1].id}">▶ 听这段故事</button>
        </div>
      </div>
      <div class="section-heading compact">
        <div><span class="eyebrow">STORIES FROM THE ISLAND</span><h3>今晚收到的来信</h3></div>
      </div>
      <div class="story-grid">
        ${stories.map((story, index) => `
          <button type="button" class="story-card" data-story-id="${story.id}">
            <img src="${story.image}" alt="" loading="lazy" />
            <span class="story-card__no">0${index + 1}</span>
            <span class="story-card__copy"><small>${story.speaker} · ${story.duration}</small><b>${story.title}</b><em>${story.summary}</em></span>
            <span class="story-card__play">▶</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  private academyTemplate(): string {
    return `
      <div class="zone-intro">
        <span class="zone-intro__mark">▤</span>
        <p>内容按主题、年龄和阅读时长分级。你可以只读此刻真正需要的一页，也可以随时停下。</p>
      </div>
      <div class="library-sections">
        ${librarySections.map((section) => `
          <article class="library-section library-section--${section.color}">
            <span class="eyebrow">${section.id.toUpperCase()}</span>
            <h3>${section.title}</h3>
            <p>${section.caption}</p>
            <strong>${articles.filter((article) => article.section === section.id).length} 篇内容</strong>
          </article>
        `).join('')}
      </div>
      <div class="section-heading compact">
        <div><span class="eyebrow">READ AT YOUR OWN PACE</span><h3>从此刻最需要的一页开始</h3></div>
        <span class="counter-pill">支持朗读</span>
      </div>
      <div class="article-grid">
        ${articles.map((article) => `
          <button type="button" class="article-card" data-article-id="${article.id}">
            <img src="${article.image}" alt="" loading="lazy" />
            <span class="article-card__body">
              <small>${librarySections.find((section) => section.id === article.section)?.title} · ${article.readingTime}</small>
              <b>${article.title}</b>
              <span>${article.subtitle}</span>
              <em>${article.tags.join(' · ')}</em>
            </span>
          </button>
        `).join('')}
      </div>
    `;
  }

  private workshopTemplate(state: Readonly<SaveStateV1>): string {
    const latestEntry = this.journalEntries.at(-1);
    const fragments = Array.from({ length: 7 }, (_, index) => `
      <span class="${index < state.moonFragments ? 'is-earned' : ''}">${phaseSvg(index + 1, 34)}</span>
    `).join('');

    return `
      <div class="zone-intro">
        <span class="zone-intro__mark">✎</span>
        <p>书写不是一次交出全部。先选可见范围，再决定写多少、写给谁，以及何时打开。</p>
      </div>
      <div class="privacy-strip">
        <b>进入书写前先确认</b>
        <span>◉ 仅自己可见</span><span>◌ 好友可见</span><span>○ 公开可见</span>
        <small>默认仅自己可见｜家长看不到私密正文</small>
      </div>
      <div class="journal-grid">
        ${journalLayers.map((layer) => `
          <button type="button" class="journal-card journal-card--${layer.id}" data-journal-layer="${layer.id}">
            <span class="journal-card__level">0${layer.level}</span>
            <span><small>第 ${layer.level} 层</small><b>${layer.title}</b><em>${layer.subtitle}</em></span>
            <i>→</i>
          </button>
        `).join('')}
      </div>
      <div class="split-layout workshop-lower">
        <div class="zone-main">
          <div class="puzzle-card">
            <div>
              <span class="eyebrow">SEVEN-NIGHT SKY</span>
              <h3>我的七日夜空</h3>
              <p>收集日不必连续。漏掉一天不会清空已有碎片，也没有倒计时。</p>
            </div>
            <div class="fragment-strip">${fragments}</div>
            <button type="button" data-open-puzzle>${state.puzzle.completed ? '回看这张周卡' : state.moonFragments >= 7 ? '开始拼成夜空' : `还差 ${7 - state.moonFragments} 块 · 先去月屋`}</button>
          </div>
          <div class="section-heading compact exchange-section-heading" id="exchange-section">
            <span class="line-icon exchange-heading__gift" style="--icon-image:url('${rewardArtwork.gift}')" aria-hidden="true"></span>
            <div><span class="eyebrow">MOONLIGHT EXCHANGE</span><h3>星光兑换铺</h3><p>即时奖励回到真实生活，而不是只让数字变大。</p></div>
            <span class="counter-pill">✦ ${state.stars}</span>
          </div>
          <div class="exchange-grid">
            ${exchanges.map((item) => `
              <article class="exchange-card">
                <span class="line-icon exchange-card__icon" style="--icon-image:url('${item.icon}')" aria-hidden="true"></span>
                <b>${item.title}</b>
                <p>${item.description}</p>
                <button type="button" data-exchange-id="${item.id}">✦ ${item.cost} 兑换</button>
              </article>
            `).join('')}
          </div>
        </div>
        <aside class="zone-aside">
          <div class="profile-card">
            <span class="profile-card__avatar">月</span>
            <div><small>${state.role === 'insider' ? '岛内人' : '岛外人'} · ${state.profileMode === 'child' ? '儿童版' : '成长版'}</small><b>${state.role === 'insider' ? '今晚也在照顾自己' : '正在了解这座岛'}</b></div>
          </div>
          <div class="soft-note">
            <b>你写过 ${this.journalEntries.length} 次</b>
            <p>${latestEntry ? escapeHtml(latestEntry.text.slice(0, 48)) : '还没有今天的记录。先写半句也可以。'}</p>
          </div>
          <div class="soft-note">
            <b>${state.moonPrints} 枚月相印</b>
            <p>月相印只累计、不消耗，用来解锁真实世界里的兑换资格。</p>
          </div>
        </aside>
      </div>
    `;
  }

  private completeTask(taskId: TaskId, source?: HTMLElement): void {
    const sourceRect = source?.getBoundingClientRect();
    const result = this.store.toggleTask(taskId);
    if (result.completed) {
      this.showStarReward(sourceRect, result.starsEarned);
    } else {
      this.toast('已撤回这次勾选，月光值也同步退回。');
    }
    if (result.fragmentEarned) {
      window.setTimeout(() => this.toast('✦ 一月相回到天空：本周已集齐七块，可以拼成七日夜空了。'), 800);
    }
    this.showChestReward(result.chestEarned);
  }

  private completeFocus(source: HTMLElement): void {
    const sourceRect = source.getBoundingClientRect();
    const result = this.store.toggleFocus();
    if (result.completed) this.showStarReward(sourceRect, result.starsEarned);
    else this.toast('已撤回主任务，月光值同步退回。');
    this.showChestReward(result.chestEarned);
  }

  private completeMood(source?: HTMLElement): void {
    if (this.store.snapshot.daily.moodDone) {
      this.toast('今晚的月亮已经记下了。');
      return;
    }
    const sourceRect = source?.getBoundingClientRect();
    const result = this.store.toggleMoodCheckIn();
    this.showStarReward(sourceRect, result.starsEarned);
    this.showChestReward(result.chestEarned);
  }

  private goToExchange(): void {
    if (this.currentZone === 'journal-workshop') {
      document.querySelector<HTMLElement>('#exchange-section')?.scrollIntoView({
        behavior: this.store.snapshot.preferences.motion === 'reduced' ? 'auto' : 'smooth',
        block: 'start',
      });
      return;
    }
    this.pendingExchangeFocus = true;
    this.goTo('journal-workshop');
  }

  private showStarReward(sourceRect: DOMRect | undefined, amount: number): void {
    if (amount <= 0) return;
    this.toast(`月光值 +${amount}，已经飞进星星罐`);
    const starCounter = this.el<HTMLElement>('#hud-stars');
    starCounter.classList.add('is-gaining');
    window.setTimeout(() => starCounter.classList.remove('is-gaining'), 700);

    if (this.store.snapshot.preferences.motion === 'reduced' || !sourceRect) return;
    const rect = sourceRect;
    const burst = document.createElement('div');
    burst.className = 'star-reward-burst';
    burst.innerHTML = `
      <span class="line-icon star-reward-burst__jar" style="--icon-image:url('${rewardArtwork.jar}')" aria-hidden="true"></span>
      <b>+${amount}</b>
    `;
    for (let index = 0; index < 7; index += 1) {
      const star = document.createElement('i');
      star.textContent = '✦';
      star.style.setProperty('--start-x', `${rect.left + rect.width / 2}px`);
      star.style.setProperty('--start-y', `${rect.top + rect.height / 2}px`);
      star.style.setProperty('--drift-x', `${(index - 3) * 22 + Math.random() * 20}px`);
      star.style.setProperty('--delay', `${index * 35}ms`);
      burst.appendChild(star);
    }
    burst.style.setProperty('--burst-x', `${rect.left + rect.width / 2}px`);
    burst.style.setProperty('--burst-y', `${rect.top + rect.height / 2}px`);
    document.body.appendChild(burst);
    window.setTimeout(() => burst.remove(), 1500);
  }

  private showChestReward(earned: boolean): void {
    if (!earned) return;
    window.setTimeout(() => {
      this.showModal(`
        <div class="chest-reward-modal">
          <span class="line-icon chest-reward-modal__icon" style="--icon-image:url('${rewardArtwork.chest}')" aria-hidden="true"></span>
          <span class="eyebrow">SEVEN-DAY GUARDIAN CHEST</span>
          <h2>连续守护宝箱</h2>
          <p>这一组照护已经连续完成七天。宝箱额外送来 10 点月光值，也替这一周留下一个清楚的纪念。</p>
          <div class="chest-reward-modal__prize">✦ <b>月光值 +10</b></div>
          <div class="reader-actions"><button type="button" class="primary-button" data-close-modal>收下这束光</button></div>
        </div>`);
    }, 320);
  }

  private renderHud(state: Readonly<SaveStateV1>): void {
    const count = state.daily.completed.length;
    this.el<HTMLElement>('#hud-task-count').textContent = `${count} / 3`;
    this.el<HTMLElement>('#hud-stars').textContent = String(state.stars);
    this.el<HTMLElement>('#hud-fragments').textContent = `${state.moonFragments}/7`;
    const questText = state.puzzle.completed
      ? '七日夜空已完成，今天也为自己留下一块光'
      : state.moonFragments >= 7
        ? '七块月相已集齐，去手札工坊拼成夜空'
        : count >= 2
          ? '今天已经成立。再回来一次，不必靠连续签到'
          : '完成两件小事，让一块月相回到天空';
    this.el<HTMLElement>('#hud-quest-text').textContent = questText;
    this.store.applyTheme();
  }

  private toast(message: string): void {
    window.clearTimeout(this.toastTimer);
    this.toastEl.textContent = message;
    this.toastEl.classList.add('is-show');
    this.srStatus.textContent = message;
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('is-show'), 3200);
  }

  private showModal(content: string, className = ''): void {
    this.closeModal();
    this.modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <section class="modal-card ${className}" role="dialog" aria-modal="true">
          <button type="button" class="round-button modal-card__close" data-close-modal aria-label="关闭">×</button>
          ${content}
        </section>
      </div>`;
    this.modalRoot.classList.add('is-open');
    document.body.classList.add('modal-open');
    this.modalRoot.querySelectorAll<HTMLElement>('[data-close-modal]').forEach((button) => {
      button.addEventListener('click', () => this.closeModal());
    });
    this.modalRoot.querySelector<HTMLElement>('.modal-backdrop')?.addEventListener('click', (event) => {
      if (event.target === event.currentTarget) this.closeModal();
    });
    const focusTarget = this.modalRoot.querySelector<HTMLElement>('[data-autofocus], button, input, textarea');
    window.setTimeout(() => focusTarget?.focus(), 80);
  }

  private closeModal(): void {
    this.modalCleanup?.();
    this.modalCleanup = null;
    this.modalRoot.classList.remove('is-open');
    this.modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
    this.selectedPiece = null;
  }

  private openGuide(firstRun: boolean): void {
    this.showModal(`
      <div class="guide-modal">
        <span class="eyebrow">HOW TO PLAY · 3 MINUTES</span>
        <h2>${firstRun ? '欢迎来到月光岛' : '今晚可以从这里开始'}</h2>
        <p class="modal-lead">这不是一串必须完成的页面。点击地点，走到那里，再用真实生活中的动作换来一点星光。</p>
        <div class="guide-steps">
          <article><span>01</span><b>在岛上走一走</b><p>点击建筑或底部地名，月亮宝宝会沿月光小径走过去。</p></article>
          <article><span>02</span><b>完成照护</b><p>每天三件小事，完成任意两件就成立；月光值每日最多三点。</p></article>
          <article><span>03</span><b>拼成七日夜空</b><p>每次成立留下一块月相，七天可拼成一张自己的夜空周卡。</p></article>
        </div>
        ${firstRun ? `
          <div class="role-choice">
            <button type="button" data-start-role="insider"><span>◐</span><b>我是岛内人</b><small>我或我的孩子有白化病</small></button>
            <button type="button" data-start-role="visitor"><span>✦</span><b>我是来了解的</b><small>同学、老师、朋友，或刚好路过</small></button>
          </div>
        ` : '<button type="button" class="primary-button" data-close-modal>知道了，去岛上看看</button>'}
        <p class="modal-footnote">本原型不提供医学诊断，也不按停留时长奖励。所有内容先保存在这台设备中。</p>
      </div>`);

    this.modalRoot.querySelectorAll<HTMLButtonElement>('[data-start-role]').forEach((button) => {
      button.addEventListener('click', () => {
        this.store.start(button.dataset.startRole as Role);
        this.closeModal();
        this.goTo('moon-house');
        this.toast(button.dataset.startRole === 'visitor' ? '欢迎来岛上参观：先了解，再靠近。' : '欢迎回来。今晚只做三件小事。');
      });
    });
  }

  private openSettings(): void {
    const state = this.store.snapshot;
    this.showModal(`
      <div class="settings-modal">
        <span class="eyebrow">ISLAND SETTINGS</span>
        <h2>让这座岛适合你</h2>
        <p class="modal-lead">所有显示选项会保存到本机，下次打开仍然有效。</p>
        <div class="settings-grid">
          <button type="button" data-setting="theme"><span>主题</span><b>${state.theme === 'night' ? '☾ 夜间' : '☀ 白天'}</b></button>
          <button type="button" data-setting="role"><span>身份</span><b>${state.role === 'insider' ? '岛内人' : '岛外人'}</b></button>
          <button type="button" data-setting="mode"><span>视角</span><b>${state.profileMode === 'child' ? '儿童版' : '成长版'}</b></button>
          <button type="button" data-setting="font"><span>字号</span><b>${state.preferences.font === 'normal' ? '标准' : '大字号'}</b></button>
          <button type="button" data-setting="contrast"><span>对比度</span><b>${state.preferences.contrast === 'normal' ? '标准' : '增强'}</b></button>
          <button type="button" data-setting="motion"><span>动效</span><b>${state.preferences.motion === 'full' ? '完整' : '减少'}</b></button>
          <button type="button" data-setting="read"><span>点读</span><b>${state.preferences.readAloud ? '已开启' : '已关闭'}</b></button>
        </div>
        <div class="settings-notice">
          <b>隐私与照护边界</b>
          <p>私密日记默认仅自己可见；家长视图只看到任务完成状态。课程提供科普信息，不替代医生诊断。</p>
        </div>
        <div class="settings-actions">
          <button type="button" class="ghost-button" data-reset-demo>重置演示进度</button>
          <button type="button" class="primary-button" data-close-modal>保存并返回</button>
        </div>
      </div>`);

    this.modalRoot.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach((button) => {
      button.addEventListener('click', () => {
        const setting = button.dataset.setting;
        if (setting === 'theme') this.store.setTheme(this.store.snapshot.theme === 'night' ? 'day' : 'night');
        if (setting === 'role') this.store.setRole(this.store.snapshot.role === 'insider' ? 'visitor' : 'insider');
        if (setting === 'mode') this.store.setProfileMode(this.store.snapshot.profileMode === 'child' ? 'teen' : 'child');
        if (setting === 'font') this.store.togglePreference('font');
        if (setting === 'contrast') this.store.togglePreference('contrast');
        if (setting === 'motion') this.store.togglePreference('motion');
        if (setting === 'read') this.store.togglePreference('readAloud');
        this.scene?.setTheme();
        this.closeModal();
        this.openSettings();
      });
    });

    this.modalRoot.querySelector<HTMLButtonElement>('[data-reset-demo]')?.addEventListener('click', () => {
      localStorage.removeItem('moon-island-desktop.save.v1');
      window.location.reload();
    });
  }

  private openSearch(): void {
    const allDocuments = [
      ...articles.map((article) => ({ id: article.id, type: 'article' as const, title: article.title, text: article.subtitle })),
      ...stories.map((story) => ({ id: story.id, type: 'story' as const, title: story.title, text: story.summary })),
      ...radioColumns.map((column) => ({ id: column.id, type: 'radio' as const, title: column.title, text: column.description })),
    ];
    this.showModal(`
      <div class="search-modal">
        <span class="eyebrow">SEARCH THE ISLAND</span>
        <h2>想找什么？</h2>
        <label class="search-field"><span>⌕</span><input type="search" id="island-search" placeholder="搜索课程、故事或同伴频道" data-autofocus /><kbd>Esc</kbd></label>
        <div class="search-hot">
          <small>大家常找</small>
          ${['防晒', '滤光镜', '校园沟通', '表达', '七日夜空'].map((tag) => `<button type="button" data-search-tag="${tag}">${tag}</button>`).join('')}
        </div>
        <div class="search-results" id="search-results" aria-live="polite">
          ${this.searchResultTemplate(allDocuments)}
        </div>
      </div>`);

    const input = this.el<HTMLInputElement>('#island-search');
    const render = (): void => {
      const query = input.value.trim().toLowerCase();
      this.el<HTMLElement>('#search-results').innerHTML = this.searchResultTemplate(
        query
          ? allDocuments.filter((item) => `${item.title}${item.text}`.toLowerCase().includes(query))
          : allDocuments,
      );
      this.bindSearchResults();
    };
    input.addEventListener('input', render);
    this.modalRoot.querySelectorAll<HTMLButtonElement>('[data-search-tag]').forEach((tag) => {
      tag.addEventListener('click', () => {
        input.value = tag.dataset.searchTag ?? '';
        render();
      });
    });
    this.bindSearchResults();
  }

  private searchResultTemplate(items: Array<{ id: string; type: string; title: string; text: string }>): string {
    if (!items.length) return '<p class="empty-state">没有找到。换个更短的关键词试试。</p>';
    return items.map((item) => `
      <button type="button" data-search-type="${item.type}" data-search-result="${item.id}">
        <span>${item.type === 'article' ? '读' : item.type === 'story' ? '听' : '电台'}</span>
        <div><b>${item.title}</b><small>${item.text}</small></div><i>→</i>
      </button>
    `).join('');
  }

  private bindSearchResults(): void {
    this.modalRoot.querySelectorAll<HTMLButtonElement>('[data-search-result]').forEach((button) => {
      button.addEventListener('click', () => {
        if (button.dataset.searchType === 'article') {
          const article = articles.find((item) => item.id === button.dataset.searchResult);
          if (article) this.openArticle(article);
        }
        if (button.dataset.searchType === 'story') {
          const story = stories.find((item) => item.id === button.dataset.searchResult);
          if (story) this.openStory(story);
        }
        if (button.dataset.searchType === 'radio') {
          this.closeModal();
          this.goTo('star-plaza');
          this.plazaTab = 'radio';
          this.toast('已把月光电台带到你面前。');
        }
      });
    });
  }

  private openArticle(article: LibraryArticle): void {
    const section = librarySections.find((item) => item.id === article.section);
    this.showModal(`
      <article class="reader-modal">
        <div class="reader-modal__hero"><img src="${article.image}" alt="" /><span>${section?.title} · ${article.readingTime}</span></div>
        <div class="reader-modal__body">
          <span class="eyebrow">${article.tags.join(' / ')}</span>
          <h2>${article.title}</h2>
          <p class="reader-lead">${article.subtitle}</p>
          ${article.paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}
          <div class="reader-actions">
            <button type="button" data-read-article="${article.id}">◉ 朗读这一页</button>
            <button type="button" class="primary-button" data-close-modal>读完了</button>
          </div>
          <p class="modal-footnote">内容用于科普与日常支持，不构成医疗诊断。遇到持续或紧急症状，请联系专业医务人员。</p>
        </div>
      </article>`);

    this.modalRoot.querySelector<HTMLButtonElement>('[data-read-article]')?.addEventListener('click', () => {
      this.speak(`${article.title}。${article.subtitle}。${article.paragraphs.join(' ')}`);
    });
  }

  private openStory(story: StoryItem): void {
    this.showModal(`
      <article class="story-modal">
        <img src="${story.image}" alt="" />
        <span class="eyebrow">${story.speaker} · ${story.duration}</span>
        <h2>${story.title}</h2>
        <blockquote>“${story.quote}”</blockquote>
        <p>${story.summary}</p>
        <div class="fake-audio" aria-label="故事音频播放示意">
          <button type="button" data-play-story>▶</button>
          <span>${'▮'.repeat(34)}</span>
          <small>${story.duration}</small>
        </div>
        <div class="reader-actions">
          <button type="button" data-read-story>◉ 朗读文字</button>
          <button type="button" class="primary-button" data-close-modal>先收好这段声音</button>
        </div>
      </article>`);
    this.modalRoot.querySelector<HTMLButtonElement>('[data-read-story]')?.addEventListener('click', () => {
      this.speak(`${story.title}。${story.summary}。${story.quote}`);
    });
    this.modalRoot.querySelector<HTMLButtonElement>('[data-play-story]')?.addEventListener('click', (event) => {
      const button = event.currentTarget as HTMLButtonElement;
      button.textContent = button.textContent === '▶' ? 'Ⅱ' : '▶';
      this.toast(button.textContent === 'Ⅱ' ? '故事正在播放（原型示意）' : '已暂停');
    });
  }

  private openCompose(type: string): void {
    const isMood = type === 'mood';
    this.showModal(`
      <form class="compose-modal" data-compose-form="${isMood ? 'mood' : 'post'}">
        <span class="eyebrow">${isMood ? 'ANONYMOUS MOOD' : 'A NOTE TO THE ISLAND'}</span>
        <h2>${isMood ? '让今晚的月亮替你说' : '写一点给岛上的人'}</h2>
        <div class="privacy-choice">
          <span>可见范围</span>
          <label><input type="radio" name="privacy" value="private" checked /> 仅自己</label>
          <label><input type="radio" name="privacy" value="friends" /> 好友</label>
          <label><input type="radio" name="privacy" value="public" /> 公开</label>
        </div>
        ${isMood ? `
          <div class="mood-picker" role="radiogroup" aria-label="选择今晚的月相">
            ${moonPhases.slice(0, 7).map((phase, index) => `<label title="${phase.name}"><input type="radio" name="mood-phase" value="${index}" ${index === 4 ? 'checked' : ''} />${phaseSvg(index, 32)}</label>`).join('')}
          </div>` : ''}
        <label class="compose-field"><span>${isMood ? '一句话就够' : '此刻想留下什么？'}</span><textarea maxlength="${isMood ? 100 : 300}" required placeholder="${isMood ? '今天，我其实…' : '不用写得完整，真实就好。'}"></textarea><small><i>0</i> / ${isMood ? 100 : 300}</small></label>
        <div class="reader-actions">
          <button type="button" class="ghost-button" data-close-modal>先不写</button>
          <button type="submit" class="primary-button">${isMood ? '匿名放到心情广场' : '发布到打气墙'}</button>
        </div>
      </form>`);

    const form = this.modalRoot.querySelector<HTMLFormElement>('form');
    const textarea = form?.querySelector<HTMLTextAreaElement>('textarea');
    const count = form?.querySelector<HTMLElement>('.compose-field i');
    textarea?.addEventListener('input', () => {
      if (count) count.textContent = String(textarea.value.length);
    });
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!textarea?.value.trim()) return;
      if (isMood) {
        const phase = Number(new FormData(form).get('mood-phase') ?? 4);
        this.draftMoods.unshift({
          id: `mood-${Date.now()}`,
          phase,
          time: '刚刚',
          text: textarea.value.trim(),
          replies: 0,
        });
        this.plazaTab = 'mood';
      } else {
        this.draftPosts.unshift({
          id: `post-${Date.now()}`,
          author: '我',
          avatar: '☾',
          time: '刚刚',
          text: textarea.value.trim(),
          stars: 0,
          replies: 0,
        });
        this.plazaTab = 'wall';
      }
      const shouldAwardMood = isMood && !this.store.snapshot.daily.moodDone;
      this.closeModal();
      if (shouldAwardMood) this.completeMood();
      if (this.currentZone) this.renderZone('star-plaza', this.store.snapshot);
      if (!shouldAwardMood) this.toast(isMood ? '月亮已经收到这句话。' : '已经贴到打气墙。');
    });
  }

  private openMood(id: string): void {
    const mood = this.draftMoods.find((item) => item.id === id);
    if (!mood) return;
    this.showModal(`
      <article class="mood-detail-modal">
        <div class="mood-detail-modal__moon">${phaseSvg(mood.phase, 92)}</div>
        <span class="eyebrow">ANONYMOUS MOOD · ${mood.time}</span>
        <h2>${moonPhases[mood.phase]?.name ?? '今晚的月亮'}</h2>
        <blockquote>${mood.text}</blockquote>
        <p>匿名 · 仅岛内人可见 · ${mood.replies} 句回应</p>
        <div class="reply-composer">
          <input type="text" maxlength="80" placeholder="回一句不带评价的话" data-autofocus />
          <button type="button" data-send-mood-reply>送出</button>
        </div>
        <div class="safe-reply-note">先确认安全：不建议追问病史、暴露身份或给未经请求的医疗建议。</div>
      </article>`);
    this.modalRoot.querySelector<HTMLButtonElement>('[data-send-mood-reply]')?.addEventListener('click', () => {
      const input = this.modalRoot.querySelector<HTMLInputElement>('.reply-composer input');
      if (!input?.value.trim()) return;
      mood.replies += 1;
      this.closeModal();
      this.renderZone('star-plaza', this.store.snapshot);
      this.toast('回应已匿名送出。');
    });
  }

  private openJournal(layerId: string): void {
    const layer = journalLayers.find((item) => item.id === layerId) ?? journalLayers[0];
    this.showModal(`
      <form class="journal-modal" data-journal-form="${layer.id}">
        <span class="eyebrow">MOON JOURNAL · LAYER ${layer.level}</span>
        <h2>${layer.title}</h2>
        <p class="modal-lead">${layer.prompt}</p>
        <div class="privacy-choice privacy-choice--large">
          <span>谁可以看到？</span>
          <label><input type="radio" name="visibility" value="private" checked /> ◉ 仅自己</label>
          <label><input type="radio" name="visibility" value="friends" /> ◌ 好友</label>
          <label><input type="radio" name="visibility" value="public" /> ○ 公开</label>
        </div>
        <label class="compose-field"><textarea rows="7" maxlength="800" required data-autofocus placeholder="${layer.prompt}"></textarea></label>
        <div class="reader-actions">
          <button type="button" class="ghost-button" data-close-modal>留在心里</button>
          <button type="submit" class="primary-button">收进${layer.title}</button>
        </div>
      </form>`);
    const form = this.modalRoot.querySelector<HTMLFormElement>('form');
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const area = form.querySelector<HTMLTextAreaElement>('textarea');
      if (!area?.value.trim()) return;
      this.journalEntries.push({
        layer: layer.title,
        privacy: String(data.get('visibility') ?? 'private'),
        text: area.value.trim(),
      });
      this.closeModal();
      if (this.currentZone === 'moon-house') this.currentZone = 'journal-workshop';
      this.goTo('journal-workshop');
      this.toast(`已收进${layer.title}，可见范围：${String(data.get('visibility') ?? 'private')}。`);
    });
  }

  private openPuzzle(): void {
    const state = this.store.snapshot;
    if (state.puzzle.completed) {
      this.openWeekCard();
      return;
    }
    if (state.moonFragments < 7) {
      this.toast(`还差 ${7 - state.moonFragments} 块月相。先去月屋完成今天的照护。`);
      this.goTo('moon-house');
      return;
    }

    const placements = { ...state.puzzle.placements };
    this.selectedPiece = null;
    this.showModal(`
      <div class="puzzle-modal">
        <span class="eyebrow">SEVEN-NIGHT SKY · NO TIMER</span>
        <h2>把七块月相拼成夜空</h2>
        <p class="modal-lead">拖动月相碎片到对应轮廓；也可以先点碎片，再点空位。不会惩罚，也不会中断。</p>
        <div class="puzzle-workspace">
          <div class="puzzle-board-modal" data-error-count="${state.puzzle.errors}">
            <div class="puzzle-rabbit"><img src="assets/moon-rabbit.svg" alt="" /><span>兔兔说：慢慢来</span></div>
            ${Array.from({ length: 7 }, (_, index) => `
              <button type="button" class="puzzle-slot" data-slot="${index}" data-correct="${index}">
                <span>${placements[index] !== undefined ? phaseSvg(placements[index] + 1, 58) : ''}</span>
                <small>0${index + 1}</small>
              </button>
            `).join('')}
          </div>
          <div class="puzzle-tray">
            <span class="eyebrow">YOUR SEVEN PIECES</span>
            ${Array.from({ length: 7 }, (_, index) => {
              const placed = Object.values(placements).includes(index);
              return `
                <button type="button" draggable="${!placed}" class="puzzle-piece ${placed ? 'is-placed' : ''}" data-piece="${index}">
                  ${phaseSvg(index + 1, 58)}
                  <small>${moonPhases[(index + 1) % moonPhases.length].name}</small>
                </button>`;
            }).join('')}
            <p class="puzzle-hint" data-puzzle-hint>目标位置会直接显示轮廓。</p>
          </div>
        </div>
      </div>`);

    const board = this.modalRoot.querySelector<HTMLElement>('.puzzle-board-modal');
    const hint = this.modalRoot.querySelector<HTMLElement>('[data-puzzle-hint]');
    const attempt = (piece: number, slot: number): void => {
      if (placements[slot] !== undefined) return;
      if (piece === slot) {
        placements[slot] = piece;
        const slotEl = board?.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
        if (slotEl) {
          slotEl.classList.add('is-filled');
          slotEl.innerHTML = `<span>${phaseSvg(piece + 1, 58)}</span><small>0${slot + 1}</small>`;
        }
        this.modalRoot.querySelector<HTMLElement>(`[data-piece="${piece}"]`)?.classList.add('is-placed');
        this.store.savePuzzle(placements, Object.keys(placements).length === 7);
        if (Object.keys(placements).length === 7) {
          window.setTimeout(() => this.openWeekCard(true), 450);
        }
      } else {
        const nextErrorCount = state.puzzle.errors + 1;
        this.store.recordPuzzleError();
        if (hint) {
          hint.textContent = nextErrorCount >= 2
            ? '再亮一点点：试着看看轮廓缺口朝向哪一边。'
            : '没关系，再看看轮廓。';
        }
        if (nextErrorCount === 2) board?.classList.add('show-hints');
        this.toast('没有关系，这块会回到碎片盘里。');
      }
      this.selectedPiece = null;
    };

    this.modalRoot.querySelectorAll<HTMLButtonElement>('[data-piece]').forEach((pieceEl) => {
      pieceEl.addEventListener('dragstart', (event) => {
        event.dataTransfer?.setData('text/plain', pieceEl.dataset.piece ?? '');
      });
      pieceEl.addEventListener('click', () => {
        if (pieceEl.classList.contains('is-placed')) return;
        this.modalRoot.querySelectorAll('[data-piece]').forEach((el) => el.classList.remove('is-selected'));
        pieceEl.classList.add('is-selected');
        this.selectedPiece = Number(pieceEl.dataset.piece);
      });
    });
    this.modalRoot.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((slotEl) => {
      slotEl.addEventListener('dragover', (event) => event.preventDefault());
      slotEl.addEventListener('drop', (event) => {
        event.preventDefault();
        const piece = Number(event.dataTransfer?.getData('text/plain'));
        if (Number.isFinite(piece)) attempt(piece, Number(slotEl.dataset.slot));
      });
      slotEl.addEventListener('click', () => {
        if (this.selectedPiece === null) return;
        attempt(this.selectedPiece, Number(slotEl.dataset.slot));
      });
    });
  }

  private openWeekCard(isNew = false): void {
    const state = this.store.snapshot;
    const completedAt = state.puzzle.completedAt;
    this.showModal(`
      <article class="week-card-modal">
        <div class="week-card-starfield">
          <span class="eyebrow">MY SEVEN-NIGHT SKY</span>
          <h2>我的七日夜空</h2>
          <p>“这一周，亮过七次。”</p>
          <div class="week-phases">${Array.from({ length: 7 }, (_, index) => `<span>${phaseSvg(index + 1, 42)}</span>`).join('')}</div>
          <small>${formatDate(completedAt) || '刚刚完成'} · 个人周卡</small>
        </div>
        <p class="week-card-copy">${isNew ? '夜空已经拼好。三颗星和一枚月相印会留在你的成长记录里。' : '这张周卡会一直保留。你可以随时回来看看自己真的照顾过自己多少次。'}</p>
        <div class="reader-actions">
          <button type="button" data-close-modal>收好这张夜空</button>
          <button type="button" class="primary-button" data-close-modal>回到工坊</button>
        </div>
      </article>`);
  }

  private exchange(id: string): void {
    const item = exchanges.find((entry) => entry.id === id);
    if (!item) return;
    if (!this.store.spendStars(item.cost)) {
      this.toast(`还差 ${item.cost - this.store.snapshot.stars} 点月光值。它只来自真实照护，不按在线时长发放。`);
      return;
    }
    this.toast(`已兑换「${item.title}」演示凭证。剩余月光值 ${this.store.snapshot.stars} 点。`);
  }

  private speak(text: string): void {
    if (!('speechSynthesis' in window)) {
      this.toast('当前浏览器没有可用的语音朗读。');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
    this.toast('正在朗读。');
  }
}

