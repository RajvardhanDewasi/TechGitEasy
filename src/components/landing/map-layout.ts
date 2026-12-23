import type { Id } from "./sample";

// Fixed design coordinates keep labels clear without a graph layout library.
// Each tuple gives center x/y and width in the matching SVG viewBox.
type Placement = Record<Id, [number, number, number]>;
type Paths = Record<string, string>;
export const wide: Placement = {
  ui: [114, 57, 196],
  route: [354, 39, 178],
  controller: [354, 135, 174],
  auth: [587, 65, 126],
  loginTest: [600, 160, 172],
  summary: [131, 177, 149],
  model: [88, 290, 142],
  value: [387, 271, 284],
  summaryTest: [151, 395, 193],
  valueTest: [511, 397, 212],
};
export const widePaths: Paths = {
  "ui-route": "M212 57 C236 57 238 39 265 39",
  "route-controller": "M354 61 V113",
  "controller-summary": "M267 135 C238 135 237 177 205 177",
  "controller-auth": "M441 135 C481 135 478 65 524 65",
  "loginTest-auth": "M600 138 C600 114 587 111 587 87",
  "summary-model": "M102 199 C102 232 88 234 88 268",
  "summary-value": "M162 199 C162 270 217 271 245 271",
  "summaryTest-summary": "M151 373 C151 345 185 345 185 289 C185 259 131 241 131 199",
  "valueTest-value": "M511 375 C511 325 412 343 412 297",
};
export const narrow: Placement = {
  ui: [106, 401, 164],
  route: [106, 325, 146],
  controller: [106, 250, 148],
  auth: [275, 250, 108],
  loginTest: [275, 325, 146],
  summary: [271, 102, 130],
  model: [72, 178, 120],
  value: [180, 27, 228],
  summaryTest: [271, 178, 158],
  valueTest: [94, 102, 166],
};
export const narrowPaths: Paths = {
  "ui-route": "M106 382 V344",
  "route-controller": "M106 306 V269",
  "controller-summary": "M145 231 C145 190 167 150 259 121",
  "controller-auth": "M180 250 H221",
  "loginTest-auth": "M275 306 V269",
  "summary-model": "M220 121 C220 139 72 124 72 159",
  "summary-value": "M271 83 C271 62 222 72 222 49",
  "summaryTest-summary": "M297 159 V121",
  "valueTest-value": "M94 83 C94 62 135 72 135 49",
};
