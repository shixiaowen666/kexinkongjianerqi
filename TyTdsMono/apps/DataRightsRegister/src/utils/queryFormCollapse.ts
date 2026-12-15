/**
 * 标题：      queryFormCollapse.ts
 * 功能：      查询区全局展开/收起
 * 说明：      仅处理带 data-page-query-form 的 .query-card .query-form（PageQueryForm 勿加）
 *             操作区兼容 .page-actions / .query-actions
 * 当前版本：   1.7
 * 开发信息：   Created by yaolei 2026-08-11
 */

/** '1' 收起 / '0' 展开 */
const COLLAPSED_ATTR = 'data-query-collapsed';
const HOST_CLASS = 'query-collapse-toggle-host';
const BTN_CLASS = 'el-button el-button--primary is-link query-collapse-toggle query-collapse-toggle--auto';

/** 与 EP ArrowDown / ArrowUp 同源 */
const ICON_DOWN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M831.872 340.864 512 652.672 192.128 340.864a30.59 30.59 0 0 0-42.752 0 29.12 29.12 0 0 0 0 41.6L489.664 714.24a32 32 0 0 0 44.672 0l340.288-331.712a29.12 29.12 0 0 0 0-41.6 30.59 30.59 0 0 0-42.752 0z"></path></svg>';
const ICON_UP =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M831.872 683.136 512 371.328 192.128 683.136a30.59 30.59 0 0 1-42.752 0 29.12 29.12 0 0 1 0-41.6L489.664 309.76a32 32 0 0 1 44.672 0l340.288 331.712a29.12 29.12 0 0 1 0 41.6 30.59 30.59 0 0 1-42.752 0z"></path></svg>';

const findActions = (form: HTMLElement) =>
  (form.querySelector('.page-actions .el-form-item__content') as HTMLElement | null) ||
  (form.querySelector('.query-actions .el-form-item__content') as HTMLElement | null) ||
  (form.querySelector('.page-actions') as HTMLElement | null) ||
  (form.querySelector('.query-actions') as HTMLElement | null);

const isCollapsed = (form: HTMLElement) => form.getAttribute(COLLAPSED_ATTR) !== '0';

/** 同步展开/收起按钮文案与箭头 */
const syncToggle = (form: HTMLElement, host: HTMLElement) => {
  const collapsed = isCollapsed(form);
  let btn = host.querySelector('button.query-collapse-toggle--auto') as HTMLButtonElement | null;
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = BTN_CLASS;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      form.setAttribute(COLLAPSED_ATTR, isCollapsed(form) ? '0' : '1');
      syncToggle(form, host);
    });
    host.appendChild(btn);
  }
  btn.innerHTML = `${collapsed ? '展开' : '收起'}<span class="el-icon query-collapse-toggle__icon">${collapsed ? ICON_DOWN : ICON_UP}</span>`;
};

/** 增强单个已打标查询表单 */
const enhanceForm = (form: HTMLElement) => {
  if (form.closest('.no-query-form-collapse')) return;
  const actions = findActions(form);
  if (!actions) return;
  if (!form.hasAttribute(COLLAPSED_ATTR)) form.setAttribute(COLLAPSED_ATTR, '1');

  let host = actions.querySelector(`.${HOST_CLASS}`) as HTMLElement | null;
  if (!host) {
    host = document.createElement('span');
    host.className = HOST_CLASS;
    actions.appendChild(host);
  }
  syncToggle(form, host);
};

/** 启动全局增强（路由切换后自动补挂） */
export const setupQueryFormCollapse = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    document.querySelectorAll('.query-card .query-form[data-page-query-form]').forEach((n) => enhanceForm(n as HTMLElement));
  };
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(run, 80);
  };
  run();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
};
