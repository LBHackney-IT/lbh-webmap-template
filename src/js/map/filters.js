import { FILTER_INPUT_CLASS } from "./consts.js";
import "../helpers/forEachPolyfill.js";
import "classlist-polyfill";

class Filters {
  constructor(map, layersData) {
    this.mapClass = map;
    this.checkboxStates = {};
    this.mapConfig = map.mapConfig;
    this.layersData = layersData;
    this.container = map.container;
    this.filters = null;
    this.clearButton = null;
    this.filtersSectionTitle = null;
    this.filtersSectionState = null;
  }

  init() {
    this.filters = this.mapConfig.filtersSection.filters;
    this.filtersSectionTitle = this.mapConfig.filtersSection.filtersSectionTitle || 'Filter';
    this.filtersSectionState = this.mapConfig.filtersSection.filtersSectionState || 'closed';
    this.filtersSectionLayout = this.mapConfig.filtersSection?.filtersSectionLayout ?? 'vertical';
    
    this.createMarkup();
    this.updateCheckboxStates();
    this.setFilterInputAction();
    this.bindClearButton();
    this.resetToDefaults()
  }

  bindClearButton() {
    this.clearButton.addEventListener("click", () => {
      this.clearFilters();
    });
  }

  createMarkup() {
  const isHorizontal = this.filtersSectionLayout === 'horizontal';
  const fieldsetLayoutClass = isHorizontal
    ? 'filters__fieldset--horizontal'
    : 'filters__fieldset--vertical';

  let html = `<details class="govuk-details lbh-details" data-module="govuk-details" ${this.filtersSectionState}>
    <summary class="govuk-details__summary">
      <span class="govuk-details__summary-text">${this.filtersSectionTitle}</span>
    </summary>
    <div class="govuk-details__text">
      <div class="govuk-form-group lbh-form-group filters__form-group">`;

  for (const [key, filter] of Object.entries(this.filters)) {
    let defaults =  filter?.defaults
    html += `
        <fieldset class="govuk-fieldset filters__fieldset ${fieldsetLayoutClass}">
          ${filter.heading != '' ? `<legend class="govuk-fieldset__legend">
            ${filter.heading}
          </legend>` :''}
          <div class="govuk-checkboxes govuk-checkboxes--small lbh-checkboxes">`;

    for (let i = 0; i < filter.options.length; i++) {
      const inputId = i === 0 ? key : `${key}-${i}`;
      html += `
            <div class="govuk-checkboxes__item">
              ${!defaults?`<input class="govuk-checkboxes__input ${FILTER_INPUT_CLASS}" id="${inputId}" name="${key}" type="checkbox" checked value="${filter.options[i]}">`:
              `<input class="govuk-checkboxes__input ${FILTER_INPUT_CLASS}" id="${inputId}" name="${key}" type="checkbox" ${defaults.includes(filter.options[i])?"checked":""} value="${filter.options[i]}">`
            }
              <label class="govuk-label govuk-checkboxes__label" for="${inputId}">
                ${filter.options[i]}
              </label>
            </div>`;
    }

    html += `
          </div>
        </fieldset>`;
  }

  html += `
      </div>
    </div>
  </details>
  <button id="filters-clear" class="govuk-button lbh-button filters__clear">Clear filters</button></section>`;
    this.mapClass.addMarkupJustAboveMap(html, "filters", "filters");
    this.clearButton = document.getElementById("filters-clear");
  }

  //utility to empty and reload layers, using the cached data (not calling wfs again)
  reload() {
    this.updateCheckboxStates();
    for (const layerData of this.layersData) {
      if (! layerData.configLayer.excludeFromFilter){
        layerData.layer.options.filter = feature => {
          let isShown = true;
          for (let [key, values] of Object.entries(this.checkboxStates)) {
            if (values.length > 0) {
              if ((key in feature.properties) &&
                (!feature.properties[key] ||
                  !feature.properties[key].split(",").some(i => values.includes(i))
                )
              ) {
                isShown = false;
              }
            }
          }
          return isShown;
        };
        layerData.layer.clearLayers();
        layerData.layer.addData(layerData.data);
        if (layerData.clusterLayer) {
          layerData.clusterLayer.clearLayers();
          layerData.clusterLayer.addLayer(layerData.layer);
        }
        const layerName = layerData.layer.getLayerId(layerData.layer);
      
   
        //New block to catch where a filter doesn't apply to a layer e.g. wards layer.
        const legendLayerCount = document.getElementById(`map-layer-count-${layerName}`)
        
        if(legendLayerCount){
          legendLayerCount.innerText = `${
            layerData.layer.getLayers().length
            } ${layerData.configLayer.countLabel??"items"} shown`;
          }
      }
    }
    
  }

  setFilterInputAction() {
    for (const input of document.querySelectorAll(`.${FILTER_INPUT_CLASS}`)) {
      input.onchange = () => this.reload();
    }
  }

  updateCheckboxStates() {
    let isFiltered = false;
    const filterNames = Object.keys(this.filters);
    for (const filter of filterNames) {
      this.checkboxStates[filter] = [];
    }
    for (let input of document.querySelectorAll(`.${FILTER_INPUT_CLASS}`)) {
      if (input.checked) {
        this.checkboxStates[input.name].push(input.value);
        isFiltered = true;
      }
    }

    //change text of control-count in the legend and of clear filter button
    if (isFiltered) {
      this.clearButton.classList.remove(
        "govuk-button--disabled",
        "lbh-button--disabled"
      );
    } else {
      //   $(".control-count").text("All items shown");
      this.clearButton.classList.add(
        "govuk-button--disabled",
        "lbh-button--disabled"
      );
    }

    return isFiltered;
  }
  resetToDefaults() {
    for (const input of document.querySelectorAll(`.${FILTER_INPUT_CLASS}`)) {
      const defaults = this.filters[input.name]?.defaults;
      input.checked = !defaults ? true : defaults.includes(input.value);
    }
    this.reload();
  }

  checkAllBoxes(){
    document
      .querySelectorAll(`.${FILTER_INPUT_CLASS}:checked`)
      .forEach(input => (input.checked = true));
  }
  clearFilters() {
    document
      .querySelectorAll(`.${FILTER_INPUT_CLASS}:checked`)
      .forEach(input => (input.checked = false));
    this.reload();
    // $(".control-count").text("All items shown");
  }
}

export default Filters;
