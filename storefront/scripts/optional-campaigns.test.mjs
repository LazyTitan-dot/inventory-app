import { test } from 'node:test';
import assert from 'node:assert/strict';
import { optionalCampaigns } from '../src/data/commercial/optional-campaigns.ts';

const content = {banners:[], promos:[]};

test('campaign failure and recovery are independent of product loading', async () => {
  let down = true;
  const received = [];
  const campaigns = optionalCampaigns(async () => {
    if (down) throw Error('campaigns unavailable');
    return content;
  }, item => received.push(item));
  await campaigns.refresh();
  down = false;
  await campaigns.refresh();
  down = true;
  await campaigns.refresh();
  assert.deepEqual(received,[null,content,null]);
});

test('stale campaign replies, including errors and late unmounts, never replace newer content', async () => {
  const pending = [];
  const received = [];
  const campaigns = optionalCampaigns(
    () => new Promise((resolve,reject) => pending.push({resolve,reject})),
    value => received.push(value),
  );
  const slow = campaigns.refresh();
  const fast = campaigns.refresh();
  pending[1].resolve(content);
  await fast;
  pending[0].reject(Error('timeout'));
  await slow;
  assert.deepEqual(received,[content]);
  const cancelled = campaigns.refresh();
  campaigns.cancel();
  pending[2].resolve({banners:[],promos:[]});
  await cancelled;
  assert.deepEqual(received,[content]);
});
