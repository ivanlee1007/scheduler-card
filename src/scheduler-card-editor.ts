import { css, html, LitElement, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators';
import { DialogSelectEntitiesParams } from './dialogs/dialog-select-entities';
import { HomeAssistant } from './lib/types';
import { localize } from './localize/localize';
import { CardConfig, EditorMode } from './types';
import { fireEvent } from './lib/fire_event';
import { NumberSelector, SelectSelector } from './lib/selector';
import { fetchTags } from './data/store/fetch_tags';
import { sortByName } from './lib/sort';
import { mdiArrowRight } from '@mdi/js';
import {
  DEFAULT_PRIMARY_INFO_DISPLAY,
  DEFAULT_SECONDARY_INFO_DISPLAY,
  DEFAULT_SORT_BY,
  DEFAULT_TIME_STEP,
} from './const';
import { loadConfigFromEntityRegistry } from './data/load_config_from_entity_registry';
import { hassLocalize } from './localize/hassLocalize';

import './dialogs/dialog-select-entities';
import './components/scheduler-entity-picker';
import './components/scheduler-collapsible-section';
import './components/scheduler-combo-selector';

@customElement('scheduler-card-editor')
export class SchedulerCardEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;

  @property()
  private _config: CardConfig = {};

  setConfig(config: CardConfig) {
    this._config = { ...config };
  }

  @property()
  title: string = '';

  @property()
  tagOptions: string[] = [];

  @state() customTagValue: string = '';

  @state()
  private _activeTab: 'main' | 'advanced' = 'main';

  async firstUpdated() {
    this.title = typeof this._config.title == 'string' ? this._config.title : '';

    const tagOptions = (await fetchTags(this.hass!)).map((e) => e.name);
    tagOptions.sort(sortByName);
    this.tagOptions = tagOptions;
  }

  private _setTab(tab: 'main' | 'advanced') {
    this._activeTab = tab;
  }

  render(): TemplateResult {
    const timeStepSelector = <NumberSelector>{
      number: {
        min: 0,
        max: 30,
        step: 1,
        unit_of_measurement: localize('ui.panel.card_editor.fields.time_step.unit_minutes', this.hass),
      },
    };

    const tagSelector = <SelectSelector>{
      select: {
        options: this.tagOptions,
        multiple: true,
        custom_value: true,
      },
    };

    return html`
      <div class="card-config">
        <div class="subtabs">
          <button
            type="button"
            class="subtab-btn ${this._activeTab == 'main' ? 'active' : ''}"
            @click=${() => this._setTab('main')}
          >
            ${localize('ui.panel.card_editor.tabs.primary', this.hass)}
          </button>
          <button
            type="button"
            class="subtab-btn ${this._activeTab == 'advanced' ? 'active' : ''}"
            @click=${() => this._setTab('advanced')}
          >
            ${localize('ui.panel.card_editor.tabs.advanced', this.hass)}
          </button>
        </div>
        ${this._activeTab == 'main' ? this._renderMainTab(timeStepSelector, tagSelector) : this._renderAdvancedTab(timeStepSelector, tagSelector)}
      </div>
    `;
  }

  private _renderMainTab(_timeStepSelector: NumberSelector, _tagSelector: SelectSelector): TemplateResult {
    return html`
      <div class="tab-panel">
        <div class="srow">
          <ha-button class="full-width" @click=${this._showIncludedEntitiesDialog} outlined>
            ${localize('ui.panel.card_editor.fields.entities.button_label', this.hass)}
            <ha-svg-icon slot="trailingIcon" .path=${mdiArrowRight}></ha-svg-icon>
          </ha-button>
        </div>

        <div class="srow">
          <span class="srow-label">
            <span>${localize('ui.panel.card_editor.fields.discover_existing.heading', this.hass)}</span>
            <span class="srow-desc"
              >${localize('ui.panel.card_editor.fields.discover_existing.description', this.hass)}</span
            >
          </span>
          <span class="srow-ctl">
            <ha-switch
              ?checked=${this._config.discover_existing !== false}
              @change=${(ev: Event) => {
                this._updateConfig({ discover_existing: (ev.target as HTMLInputElement).checked });
              }}
            ></ha-switch>
          </span>
        </div>

        <div class="srow">
          <span class="srow-label">
            <span>${localize('ui.panel.card_editor.fields.title.heading', this.hass)}</span>
          </span>
          <span class="srow-ctl grow">
            <ha-checkbox ?checked=${this._config.title !== false} @change=${this._setEnableTitle}></ha-checkbox>
            <ha-input
              .value=${this.title}
              @input=${this._setTitle}
              .placeholder=${localize('ui.panel.common.title', this.hass)}
              ?disabled=${this._config.title === false}
            ></ha-input>
          </span>
        </div>

        <div class="srow">
          <span class="srow-label">
            <span>${localize('ui.panel.card_editor.fields.show_toggle_switches.heading', this.hass)}</span>
            <span class="srow-desc"
              >${localize('ui.panel.card_editor.fields.show_toggle_switches.description', this.hass)}</span
            >
          </span>
          <span class="srow-ctl">
            <ha-switch
              ?checked=${this._config.show_toggle_switches !== false}
              @change=${(ev: Event) => {
                this._updateConfig({ show_toggle_switches: (ev.target as HTMLInputElement).checked });
              }}
            ></ha-switch>
          </span>
        </div>

        <div class="optgroup">
          <div class="optgroup-title">${localize('ui.panel.card_editor.fields.default_editor.heading', this.hass)}</div>
          <div
            class="radio"
            @click=${() => {
              this._updateConfig({ default_editor: EditorMode.Single });
            }}
          >
            <ha-icon
              icon="${this._config.default_editor != EditorMode.Scheme ? 'mdi:radiobox-marked' : 'mdi:radiobox-blank'}"
              class="${this._config.default_editor != EditorMode.Scheme ? 'checked' : ''}"
            ></ha-icon>
            <span>${localize('ui.panel.card_editor.fields.default_editor.options.single', this.hass)}</span>
          </div>
          <div
            class="radio"
            @click=${() => {
              this._updateConfig({ default_editor: EditorMode.Scheme });
            }}
          >
            <ha-icon
              icon="${this._config.default_editor == EditorMode.Scheme ? 'mdi:radiobox-marked' : 'mdi:radiobox-blank'}"
              class="${this._config.default_editor == EditorMode.Scheme ? 'checked' : ''}"
            ></ha-icon>
            <span>${localize('ui.panel.card_editor.fields.default_editor.options.scheme', this.hass)}</span>
          </div>
        </div>
      </div>
    `;
  }

  private _renderAdvancedTab(timeStepSelector: NumberSelector, tagSelector: SelectSelector): TemplateResult {
    const sortBy = [this._config.sort_by || DEFAULT_SORT_BY].flat();
    return html`
      <div class="tab-panel">
        <div class="srow">
          <span class="srow-label">
            <span>${localize('ui.panel.card_editor.fields.show_header_toggle.heading', this.hass)}</span>
            <span class="srow-desc"
              >${localize('ui.panel.card_editor.fields.show_header_toggle.description', this.hass)}</span
            >
          </span>
          <span class="srow-ctl">
            <ha-switch
              ?checked=${this._config.show_header_toggle}
              @change=${(ev: Event) => {
                this._updateConfig({ show_header_toggle: (ev.target as HTMLInputElement).checked });
              }}
            ></ha-switch>
          </span>
        </div>

        <div class="srow">
          <span class="srow-label">
            <span>${localize('ui.panel.card_editor.fields.time_step.heading', this.hass)}</span>
            <span class="srow-desc">${localize('ui.panel.card_editor.fields.time_step.description', this.hass)}</span>
          </span>
          <span class="srow-ctl grow">
            <scheduler-combo-selector
              .hass=${this.hass}
              .config=${timeStepSelector}
              .value=${this._config.time_step || DEFAULT_TIME_STEP}
              @value-changed=${(ev: CustomEvent) => {
                this._updateConfig({ time_step: ev.detail.value });
              }}
            >
            </scheduler-combo-selector>
          </span>
        </div>

        <div class="optgroup">
          <div class="optgroup-title">${localize('ui.panel.card_editor.fields.sort_by.heading', this.hass)}</div>
          <div class="radio" @click=${() => this._setSortBy('relative-time')}>
            <ha-icon
              icon="${sortBy.includes('relative-time') ? 'mdi:radiobox-marked' : 'mdi:radiobox-blank'}"
              class="${sortBy.includes('relative-time') ? 'checked' : ''}"
            ></ha-icon>
            <span>${localize('ui.panel.card_editor.fields.sort_by.options.relative_time', this.hass)}</span>
          </div>
          <div class="radio" @click=${() => this._setSortBy('title')}>
            <ha-icon
              icon="${sortBy.includes('title') ? 'mdi:radiobox-marked' : 'mdi:radiobox-blank'}"
              class="${sortBy.includes('title') ? 'checked' : ''}"
            ></ha-icon>
            <span>${localize('ui.panel.card_editor.fields.sort_by.options.title', this.hass)}</span>
          </div>
          <div class="checkrow">
            <ha-checkbox
              value="state"
              ?checked=${sortBy.includes('state')}
              @change=${this._setSortByState}
            ></ha-checkbox>
            <span class="checkrow-label">
              <span>${localize('ui.panel.card_editor.fields.sort_by.options.state', this.hass)}</span>
              <span class="srow-desc">${localize('ui.panel.card_editor.fields.sort_by.description', this.hass)}</span>
            </span>
          </div>
        </div>

        <div class="optgroup">
          <div class="optgroup-title">
            ${localize('ui.panel.card_editor.fields.display_format_primary.heading', this.hass)}
          </div>
          <div class="radio" @click=${() => this._setDisplayOptionsPrimary('default')}>
            <ha-icon
              icon="${
                [this._config.display_options?.primary_info || DEFAULT_PRIMARY_INFO_DISPLAY].flat().includes('default')
                  ? 'mdi:radiobox-marked'
                  : 'mdi:radiobox-blank'
              }"
              class="${
                [this._config.display_options?.primary_info || DEFAULT_PRIMARY_INFO_DISPLAY].flat().includes('default')
                  ? 'checked'
                  : ''
              }"
            ></ha-icon>
            <span>${localize('ui.panel.card_editor.fields.display_format_primary.options.default', this.hass)}</span>
          </div>
          <div class="radio" @click=${() => this._setDisplayOptionsPrimary('{entity}: {action}')}>
            <ha-icon
              icon="${
                [this._config.display_options?.primary_info || DEFAULT_PRIMARY_INFO_DISPLAY]
                  .flat()
                  .includes('{entity}: {action}')
                  ? 'mdi:radiobox-marked'
                  : 'mdi:radiobox-blank'
              }"
              class="${
                [this._config.display_options?.primary_info || DEFAULT_PRIMARY_INFO_DISPLAY]
                  .flat()
                  .includes('{entity}: {action}')
                  ? 'checked'
                  : ''
              }"
            ></ha-icon>
            <span
              >${localize('ui.panel.card_editor.fields.display_format_primary.options.entity_action', this.hass)}</span
            >
          </div>
        </div>

        <div class="optgroup">
          <div class="optgroup-title">
            ${localize('ui.panel.card_editor.fields.display_format_secondary.heading', this.hass)}
          </div>
          <div class="grid2">
            <div class="checkrow">
              <ha-checkbox
                value="relative-time"
                @change=${this._setDisplayOptionsSecondary}
                ?checked=${[this._config.display_options?.secondary_info || DEFAULT_SECONDARY_INFO_DISPLAY].flat().includes('relative-time')}
              >
              </ha-checkbox>
              <span class="checkrow-label"
                >${localize('ui.panel.card_editor.fields.display_format_secondary.options.relative_time', this.hass)}</span
              >
            </div>
            <div class="checkrow">
              <ha-checkbox
                value="days"
                @change=${this._setDisplayOptionsSecondary}
                ?checked=${[this._config.display_options?.secondary_info || DEFAULT_SECONDARY_INFO_DISPLAY].flat().includes('days')}
              >
              </ha-checkbox>
              <span class="checkrow-label"
                >${localize('ui.panel.card_editor.fields.display_format_secondary.options.days', this.hass)}</span
              >
            </div>
            <div class="checkrow">
              <ha-checkbox
                value="time"
                @change=${this._setDisplayOptionsSecondary}
                ?checked=${[this._config.display_options?.secondary_info || DEFAULT_SECONDARY_INFO_DISPLAY].flat().includes('time')}
              >
              </ha-checkbox>
              <span class="checkrow-label"
                >${localize('ui.panel.card_editor.fields.display_format_secondary.options.time', this.hass)}</span
              >
            </div>
            <div class="checkrow">
              <ha-checkbox
                value="additional-tasks"
                @change=${this._setDisplayOptionsSecondary}
                ?checked=${[this._config.display_options?.secondary_info || DEFAULT_SECONDARY_INFO_DISPLAY].flat().includes('additional-tasks')}
              >
              </ha-checkbox>
              <span class="checkrow-label"
                >${localize('ui.panel.card_editor.fields.display_format_secondary.options.additional_tasks', this.hass)}</span
              >
            </div>
          </div>
        </div>

        <div class="srow column-row">
          <span class="srow-label">
            <span>${localize('ui.panel.card_editor.fields.tags.heading', this.hass)}</span>
            <span class="srow-desc">${localize('ui.panel.card_editor.fields.tags.description', this.hass)}</span>
          </span>
          <div class="srow-ctl grow">
            <scheduler-combo-selector
              .hass=${this.hass}
              .config=${tagSelector}
              .value=${[this._config.tags || []].flat()}
              @value-changed=${(ev: CustomEvent) => {
                this._updateConfig({ tags: ev.detail.value });
              }}
            >
            </scheduler-combo-selector>

            <ha-dropdown
              @wa-after-hide=${(ev: Event) => {
                ev.stopPropagation();
                ((ev.target as HTMLElement).querySelector('ha-button') as HTMLInputElement).blur();
              }}
              @click=${(ev: Event) => {
                ev.preventDefault();
                ev.stopImmediatePropagation();
              }}
              @wa-after-show=${(ev: Event) => {
                ((ev.target as HTMLElement).querySelector('ha-input') as HTMLInputElement).focus();
              }}
              placement="bottom-start"
            >
              <ha-button appearance="plain" slot="trigger">
                <ha-icon slot="start" icon="mdi:plus"></ha-icon>
                ${hassLocalize('ui.panel.config.tag.add_tag', this.hass)}
              </ha-button>

              <div style="display: flex; align-items: center; padding: 0x 2px 0px 8px">
                <ha-input
                  .value=${this.customTagValue}
                  .label=${hassLocalize('ui.panel.config.tag.add_tag', this.hass)}
                  @input=${(ev: Event) => {
                    this.customTagValue = (ev.currentTarget as any).value;
                  }}
                  .placeholder=""
                ></ha-input>
                <ha-button appearance="plain" @click=${this._customTagConfirmClick}>
                  ${hassLocalize('ui.common.ok', this.hass)}
                </ha-button>
              </div>
            </ha-dropdown>
          </div>
        </div>
      </div>
    `;
  }

  private _setEnableTitle(ev: Event) {
    const checked = (ev.target as HTMLInputElement).checked;
    if (!checked) this._updateConfig({ title: false });
    else if (this.title.length) this._updateConfig({ title: this.title });
    else this._updateConfig({ title: true });
  }

  private _setTitle(ev: CustomEvent) {
    const value = (ev.target as HTMLInputElement).value;
    this.title = value;
    if (value !== localize('ui.panel.common.title', this.hass) && value.length) this._updateConfig({ title: value });
    else this._updateConfig({ title: true });
  }

  private _setSortBy(value: string) {
    let config = [this._config?.sort_by || DEFAULT_SORT_BY].flat();
    config = config.filter((e) => e == 'state');
    if (!config.includes(value)) config = [...config, value];
    this._updateConfig({ sort_by: config });
  }

  private _setSortByState(ev: Event) {
    const checked = (ev.target as HTMLInputElement).checked;
    let config = [this._config?.sort_by || DEFAULT_SORT_BY].flat();
    config = config.filter((e) => e !== 'state');
    if (!config.some((e) => e === 'relative-time' || e === 'title')) config = ['relative-time', ...config];
    if (checked) config = [...config, 'state'];
    this._updateConfig({ sort_by: config });
  }

  private _setDisplayOptionsPrimary(value: string) {
    const displayOptions = {
      ...this._config?.display_options,
      primary_info: value,
    };
    this._updateConfig({ display_options: displayOptions });
  }

  private _setDisplayOptionsSecondary(ev: Event) {
    const value = (ev.target as HTMLInputElement).value;
    const checked = (ev.target as HTMLInputElement).checked;
    let displayOptions = { ...this._config?.display_options };
    let secondaryInfo = [displayOptions.secondary_info || []].flat();
    secondaryInfo = checked ? Array.from(new Set([...secondaryInfo, value])) : secondaryInfo.filter((e) => e !== value);
    secondaryInfo.sort((a, b) => {
      const ranking = {
        'relative-time': 1,
        time: secondaryInfo.includes('relative-time') ? 3 : 2,
        days: secondaryInfo.includes('relative-time') ? 2 : 3,
        'additional-tasks': 4,
      };
      const rankA = Object.keys(ranking).includes(a) ? ranking[a] : 5;
      const rankB = Object.keys(ranking).includes(b) ? ranking[b] : 5;
      if (rankA > rankB) return 1;
      if (rankA < rankB) return -1;
      return 0;
    });
    displayOptions = { ...displayOptions, secondary_info: [...secondaryInfo] };
    this._updateConfig({ display_options: displayOptions });
  }

  async _showIncludedEntitiesDialog(ev: Event) {
    const domains = (this._config.include || []).filter((e) => !e.includes('.'));
    const entities = (this._config.include || []).filter((e) => e.includes('.'));

    const extraConfig = await loadConfigFromEntityRegistry(this.hass);
    const config: CardConfig = {
      ...this._config,
      customize: { ...extraConfig, ...(this._config.customize || {}) },
    };

    await new Promise<{ domains: string[]; entities: string[] } | null>((resolve) => {
      const params: DialogSelectEntitiesParams = {
        cancel: () => resolve(null),
        confirm: (out: { domains: string[]; entities: string[] }) => resolve(out),
        domains: domains,
        entities: entities,
        cardConfig: config,
      };

      fireEvent(ev.target as HTMLElement, 'show-dialog', {
        dialogTag: 'dialog-select-entities',
        dialogImport: () => import('./dialogs/dialog-select-entities'),
        dialogParams: params,
      });
    }).then((res: { domains: string[]; entities: string[] } | null) => {
      if (!res) return;
      this._updateConfig({ include: [...res.domains, ...res.entities] });
    });
  }

  _customTagConfirmClick(ev: Event) {
    let target = ev.target as HTMLElement;
    target = target.parentElement as HTMLElement;
    target = target.parentElement as HTMLElement;
    const triggerBtn = target.querySelector('ha-button');
    (triggerBtn as any).click();

    const value = String(this.customTagValue).trim();
    if (value.length) {
      let tags = [this._config.tags || []].flat();
      tags = [...new Set([...tags, value])];
      this._updateConfig({ tags: tags });
    }
    this.customTagValue = '';
  }

  private _updateConfig(changes: Partial<CardConfig>) {
    if (!this._config) return;
    this._config = { ...this._config, ...changes };
    fireEvent(this, 'config-changed', { config: this._config });
  }

  static styles = css`
    div.entities-list {
      max-height: 500px;
      overflow: auto;
    }
    div.row {
      display: flex;
      align-items: center;
      flex-direction: row;
      cursor: pointer;
      margin: 10px 0px;
    }
    div.row ha-icon {
      padding: 8px;
      color: var(--state-icon-color);
    }
    div.row ha-switch {
      padding: 13px 5px;
    }
    .info {
      margin-left: 16px;
      flex: 1 0 60px;
    }
    .info,
    .info > * {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    ha-input {
      width: 100%;
    }

    ha-dropdown {
      display: block;
    }

    /* ---- sub tabs (main / advanced) ---- */
    .subtabs {
      display: flex;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      position: sticky;
      top: 0;
      background: var(--card-background-color, #fff);
      z-index: 2;
      padding-top: 4px;
    }
    .subtab-btn {
      border: none;
      background: none;
      font: inherit;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--secondary-text-color, #6b7280);
      padding: 10px 14px 8px;
      cursor: pointer;
      border-bottom: 3px solid transparent;
      border-radius: 0;
    }
    .subtab-btn:hover {
      color: var(--primary-text-color, #1f2937);
    }
    .subtab-btn.active {
      color: var(--primary-color, #0097a7);
      border-bottom-color: var(--primary-color, #0097a7);
    }
    .tab-panel {
      padding: 4px 0 12px;
    }

    /* ---- settings rows: label left, control right ---- */
    .srow {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 2px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.06));
    }
    .srow:last-child {
      border-bottom: none;
    }
    .srow.column-row {
      flex-direction: column;
      align-items: stretch;
    }
    .srow-label {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .srow-desc {
      font-size: 0.75rem;
      color: var(--secondary-text-color, #9ca3af);
      line-height: 1.4;
    }
    .srow-ctl {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 8px;
      flex: none;
    }
    .srow-ctl.grow {
      flex: 1;
      min-width: 0;
    }
    ha-button.full-width {
      width: 100%;
      justify-content: space-between;
    }
    scheduler-combo-selector {
      min-width: 200px;
      flex: 1;
    }

    /* ---- option groups ---- */
    .optgroup {
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
      padding: 10px 14px;
      margin: 12px 0;
    }
    .optgroup-title {
      font-size: 0.875rem;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .grid2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2px 12px;
    }

    /* ---- radio / check rows ---- */
    div.radio {
      display: flex;
      flex-direction: row;
      align-items: center;
      font-size: 0.875rem;
      padding: 7px 0;
      gap: 8px;
    }
    div.radio > * {
      display: flex;
      cursor: pointer;
      user-select: none;
    }
    div.radio ha-icon {
      color: var(--ha-color-neutral-60);
      transition: color 0.1s ease-in-out;
      padding: 4px 0px;
    }
    div.radio ha-icon:hover {
      color: var(--ha-color-neutral-40);
    }
    div.radio ha-icon.checked {
      color: var(--ha-color-fill-primary-loud-resting);
    }
    div.radio ha-icon.checked:hover {
      color: var(--ha-color-fill-primary-loud-hover);
    }
    .checkrow {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 0.875rem;
      padding: 5px 0;
    }
    .checkrow-label {
      display: flex;
      flex-direction: column;
      gap: 2px;
      user-select: none;
      cursor: pointer;
    }
  `;
}
