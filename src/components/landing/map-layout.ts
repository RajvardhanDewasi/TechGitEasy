import type { Id } from "./snapshot";

// Fixed design coordinates keep labels clear without a graph layout library.
// Each tuple gives center x/y and width in the matching SVG viewBox.
type Placement = Record<Id, [number, number, number]>;
type Paths = Record<string, string>;
export const wide: Placement = {
  inspect: [114, 57, 196],
  review: [354, 39, 178],
  job: [354, 135, 174],
  model: [587, 65, 126],
  modelTest: [600, 160, 172],
  trace: [131, 177, 149],
  build: [88, 290, 142],
  network: [387, 271, 284],
  impactTest: [151, 395, 193],
  graphTest: [511, 397, 212],
};
export const widePaths: Paths = {
  "inspect-review": "M212 57 C236 57 238 39 265 39",
  "review-job": "M354 61 V113",
  "job-trace": "M267 135 C238 135 237 177 205 177",
  "job-model": "M441 135 C481 135 478 65 524 65",
  "modelTest-model": "M600 138 C600 114 587 111 587 87",
  "trace-build": "M102 199 C102 232 88 234 88 268",
  "trace-network": "M162 199 C162 270 217 271 245 271",
  "impactTest-trace": "M151 373 C151 345 185 345 185 289 C185 259 131 241 131 199",
  "graphTest-network": "M511 375 C511 325 412 343 412 297",
};
export const narrow: Placement = {
  inspect: [106, 401, 164],
  review: [106, 325, 146],
  job: [106, 250, 148],
  model: [275, 250, 108],
  modelTest: [275, 325, 146],
  trace: [271, 102, 130],
  build: [72, 178, 120],
  network: [180, 27, 228],
  impactTest: [271, 178, 158],
  graphTest: [94, 102, 166],
};
export const narrowPaths: Paths = {
  "inspect-review": "M106 382 V344",
  "review-job": "M106 306 V269",
  "job-trace": "M145 231 C145 190 167 150 259 121",
  "job-model": "M180 250 H221",
  "modelTest-model": "M275 306 V269",
  "trace-build": "M220 121 C220 139 72 124 72 159",
  "trace-network": "M271 83 C271 62 222 72 222 49",
  "impactTest-trace": "M297 159 V121",
  "graphTest-network": "M94 83 C94 62 135 72 135 49",
};
