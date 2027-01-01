// Check the dedicated pipe build using a network-free document.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';

if (!process.argv[2]) throw Error('Supply a local pipe executable');
const browser = await chromium.launch({executablePath: resolve(process.argv[2])});
try {
  const context = await browser.newContext();
  await context.route('**/*', route => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const cdp = await context.newCDPSession(page);
  await page.setContent('<button aria-label="Increment" onclick="this.textContent=Number(this.textContent)+1">0</button>');
  for (const method of [
    'Accessibility.getFullAXTree', 'Profiler.enable', 'Debugger.enable',
    'Tracing.start', 'Runtime.queryObjects', 'DOM.performSearch',
    'DOM.setAttributeValue', 'DOM.setNodeValue', 'DOM.markUndoableState',
  ]) {
    await assert.rejects(cdp.send(method), /wasn't found/);
  }
  const button = page.getByRole('button', {name: 'Increment', exact: true});
  assert.equal(await button.count(), 1);
  await button.click();
  assert.equal(await button.innerText(), '1');
  const {result} = await cdp.send('Runtime.evaluate', {expression: 'document.querySelector("button")'});
  const {node} = await cdp.send('DOM.describeNode', {objectId: result.objectId});
  assert.equal(node.nodeName, 'BUTTON');
  const {quads} = await cdp.send('DOM.getContentQuads', {objectId: result.objectId});
  assert.ok(quads.length && quads[0].length === 8);
  await context.close();
  console.log('Excluded commands rejected, role/DOM/click checks passed.');
} finally {
  await browser.close();
}
