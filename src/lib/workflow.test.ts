import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { hasMaterialShortage } from "./workflow";

describe("production material availability", () => {
  it("blocks 25 metres required when only 18 are available", () => {
    assert.equal(hasMaterialShortage({ quantity_required: 25, quantity_consumed: 0, inventory_items: { quantity: 18 } }), true);
  });
  it("allows production when exactly 25 metres are available", () => {
    assert.equal(hasMaterialShortage({ quantity_required: 25, quantity_consumed: 0, inventory_items: { quantity: 25 } }), false);
  });
  it("does not block consumed materials when a job resumes", () => {
    assert.equal(hasMaterialShortage({ quantity_required: 25, quantity_consumed: 25, inventory_items: { quantity: 0 } }), false);
  });
  it("treats a missing inventory record as unavailable", () => {
    assert.equal(hasMaterialShortage({ quantity_required: 25, quantity_consumed: 0, inventory_items: null }), true);
  });
});