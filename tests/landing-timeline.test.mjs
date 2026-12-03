import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceScene, sequenceTime, counterAt } from '../src/components/landingTimeline.ts';

test('a scene uses one clock, preserving pin and badge ordering', () => {
  const time = sequenceTime(.25, 2310);
  assert.ok(time > 450); // all four pins have started at 0, 150, 300, 450ms
  assert.ok(time < 950); // badges have not started
  assert.equal(counterAt(time, 3, 1.07, .5), 0);
  assert.equal(counterAt(2310, 3, 1.07, .5), 3);
});

test('chat shares its original time grid on desktop and mobile', () => {
  const time = sequenceTime(.5, 9350);
  assert.ok(time > 3400); // third bubble
  assert.ok(time < 4800); // fourth bubble still waiting
  assert.ok(time < 6200); // link waits too
  assert.ok(time < 7500); // result rows cannot jump ahead
  assert.equal(sequenceTime(1, 9350), 9350);
});

test('scrolling backward does not hide or replay completed sequences', () => {
  assert.equal(advanceScene(.7, .2), .7);
  assert.equal(advanceScene(.7, .9), .9);
  assert.equal(advanceScene(1, 0), 1);
  assert.equal(advanceScene(0, -1), 0);
  assert.equal(advanceScene(0, 2), 1);
});
