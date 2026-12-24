"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const zonkan = require("../zonkan/zonkan.js");

test("property types follow the transaction matrix", () => {
  assert.deepEqual(zonkan.getPropertyTypes("partnership"), ["زمین", "کلنگی"]);
  assert.equal(zonkan.getPropertyTypes("rent").includes("کلنگی"), false);
  assert.equal(zonkan.getPropertyTypes("sale").includes("کارگاه"), true);
  assert.deepEqual(zonkan.getPropertyTypes("unknown"), []);
});

test("skeleton estimate defaults to forty percent and permits a manual value", () => {
  assert.equal(zonkan.calculateSkeletonCost(1000000000, "auto"), 400000000);
  assert.equal(zonkan.calculateSkeletonCost(900, "auto"), 360);
  assert.equal(zonkan.calculateSkeletonCost(1000, "manual", 375), 375);
});

test("manual estimates cannot exceed total construction cost", () => {
  assert.throws(() => zonkan.calculateSkeletonCost(100, "manual", ""), RangeError);
  assert.throws(() => zonkan.calculateSkeletonCost(100, "manual", 101), RangeError);
  assert.throws(() => zonkan.calculateSkeletonCost(-1, "auto"), RangeError);
});
