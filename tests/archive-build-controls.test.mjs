import test from 'node:test';
import assert from 'node:assert/strict';
import { connectArchiveBuildControls } from '../js/archive-build-controls.mjs';

const id = 'b-' + 'a'.repeat(32);
function fixture() {
  const calls = [], notices = [], updates = [];
  let modal;
  let handler = async () => ({ ok: true });
  const doc = {
    body: { append(dialog) { modal = dialog; } },
    createElement(tag) {
      if (tag === 'dialog') {
        const fields = new Map();
        return {
          setAttribute(name, value) { this[name] = value; },
          querySelector(selector) {
            if (!fields.has(selector)) fields.set(selector, {});
            return fields.get(selector);
          },
          addEventListener(event, callback) { this[event] = callback; },
          showModal() { notices.push(this.querySelector('#archive-confirm-description').textContent + ' ' + this.querySelector('#archive-confirm-note').textContent); },
          remove() {},
        };
      }
      return {
        setAttribute(name, value) { this[name] = value; },
        addEventListener(event, callback) { this[event] = callback; },
        remove() { this.removed = true; },
      };
    },
  };
  const container = { ownerDocument: doc, isConnected: true, replaceChildren(...children) { this.children = children; } };
  const options = { request: async (...args) => { calls.push(args); return handler(); },
    onChanged: (...args) => updates.push(args) };
  return { container, options, calls, notices, updates,
    confirm(value) { modal.returnValue = value ? 'confirm' : 'cancel'; modal.close(); },
    openDialog() { return modal; }, handle(fn) { handler = fn; } };
}

test('archive controls never appear for active, unknown, named-snapshot or unowned inputs', () => {
  for (const [build, active] of [
    [{id, current: true}, true], [{id}, true],
    [{id: id.replace(/^b/, 's'), current: false}, true],
    [{id, current: false}, false], [{id: 'b-unsafe', current: false}, true],
  ]) {
    const {container, options} = fixture();
    connectArchiveBuildControls(container, build, {...options, active: () => active});
    assert.equal(container.children, undefined);
  }
});

test('making a build private warns about visibility and never mutates before confirmation', async () => {
  const t = fixture();
  connectArchiveBuildControls(t.container, {id, current:false}, t.options);
  const [toggle, remove, status] = t.container.children;
  assert.equal(toggle['aria-label'], 'Make private');
  assert.equal(remove['aria-label'], 'Delete build');
  assert.match(toggle.className, /\bbuild-action-icon\b/);
  assert.match(remove.className, /\bbuild-action-icon\b/);
  assert.match(toggle.innerHTML, /<svg[\s\S]*build-action-label">Make private/);
  assert.match(remove.innerHTML, /<svg[\s\S]*build-action-label">Delete build/);
  assert.equal(status.role, 'status');
  let pending = toggle.click();
  assert.equal(t.openDialog()['aria-labelledby'], 'archive-confirm-title');
  assert.match(t.openDialog().innerHTML, /value="cancel" autofocus/);
  t.confirm(false);
  await pending;
  assert.match(t.notices[0], /Only you.*public in-game Showcase.*public again/);
  assert.deepEqual(t.calls, []);
  pending = toggle.click();
  t.confirm(true);
  await pending;
  assert.deepEqual(t.calls, [['visibility', {build:id, private:true}]]);
  assert.equal(toggle['aria-label'], 'Make public');
  assert.match(status.textContent, /Only you/);
  pending = toggle.click();
  t.confirm(true);
  await pending;
  assert.deepEqual(t.calls[1], ['visibility', {build:id, private:false}]);
  assert.equal(t.updates.length, 2);
});

test('permanent delete requires confirmation and leaves no selected controls', async () => {
  const t = fixture();
  connectArchiveBuildControls(t.container, {id, current:false, archivePrivate:true}, t.options);
  const [toggle, remove, status] = t.container.children;
  let pending = remove.click();
  t.confirm(false);
  await pending;
  assert.match(t.notices[0], /Permanently delete.*cannot be undone/);
  assert.deepEqual(t.calls, []);
  pending = remove.click();
  t.confirm(true);
  await pending;
  assert.deepEqual(t.calls, [['delete', {build:id}]]);
  assert.deepEqual(t.updates, [['delete', {ok:true}]]);
  assert.equal(toggle.removed, true);
  assert.equal(remove.removed, true);
  assert.equal(status.textContent, 'Archived build deleted.');
});

test('concurrent changes are blocked and a denied operation leaves the controls usable', async () => {
  const t = fixture();
  let rejectRequest;
  t.handle(() => new Promise((_resolve, reject) => { rejectRequest = reject; }));
  connectArchiveBuildControls(t.container, {id,current:false}, t.options);
  const [toggle, remove, status] = t.container.children;
  const saving = toggle.click();
  await remove.click();
  assert.deepEqual(t.calls, []);
  t.confirm(true);
  await Promise.resolve();
  await remove.click();
  assert.equal(toggle.disabled, true);
  assert.equal(t.calls.length, 1);
  rejectRequest(Error('backend detail not for display'));
  await saving;
  assert.match(status.textContent, /Could not change visibility/);
  assert.doesNotMatch(status.textContent, /backend detail/);
  assert.equal(remove.disabled, false);
  assert.deepEqual(t.updates, []);
});
