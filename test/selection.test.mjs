import test from 'node:test';
import assert from 'node:assert/strict';
import {selectionPayload} from '../extension/selection.mjs';
test('Recognize exact provider domains without saving page identifiers',()=>{
  const data=selectionPayload('  夜航\n回来  ','https://claude.ai/chat/private?x=test');
  assert.equal(data.text,'夜航\n回来');
  assert.equal(data.provider,'claude');
  assert.ok(!JSON.stringify(data).includes('private'));
  for (const origin of ['https://claude.ai.example.org','https://someone.test','about:blank',undefined]) {
    assert.equal(selectionPayload('one',origin).provider,'custom');
  }
});
test('Keep Unicode boundaries and explicitly flag shortened captures',()=>{
  const data=selectionPayload('😀'.repeat(4001),'https://chatgpt.com/');
  assert.equal(data.text,'😀'.repeat(4000));assert.equal(data.truncated,true);
});
