import {expect, test, type Page} from '@playwright/test';

test.skip(!process.env.FNT_SYNC_UPDATE_URL, 'Requires an isolated compiled-app and source-fixture host.');
test.use({viewport: {width: 1280, height: 770}, serviceWorkers: 'block'});

const config = {owner: 'invented', repo: 'private-update', branch: 'main', path: 'fnt-data.json'};
const originalSha = 'a'.repeat(40);

async function durable(page: Page) {
  return page.evaluate(async () => {
    const {Store} = await import(new URL('/src/storage.ts', location.href).href);
    const store = await Store.open();
    try {
      const state = await store.load();
      if (!state?.sync) throw Error('Synthetic update workbook or connection is absent.');
      return {
        book: state.book,
        pendingIds: state.pending.map((operation: {id: string}) => operation.id),
        sync: state.sync,
        remoteSha: state.remoteSha,
        paused: state.syncPaused,
        remembered: !!await store.syncToken(state.sync)
      };
    } finally {store.close();}
  });
}

for(const activeSync of [false,true])test(`actual Save and update keeps local pending edits ${activeSync?'while sync is active':'with sync paused'}`, async ({page, context}) => {
  const target = new URL(process.env.FNT_SYNC_UPDATE_URL!);
  expect(target.protocol).toBe('http:');
  expect(['127.0.0.1', 'localhost']).toContain(target.hostname);
  expect(Number(target.port)).toBeGreaterThan(1023);
  expect(['5173', '51737', '51738']).not.toContain(target.port);
  const origin = target.origin;
  const unexpected: string[] = [], apiRequests: string[] = [], pageErrors: string[] = [];
  let releaseRequest:()=>void=()=>{},held=false;
  page.on('pageerror', error => pageErrors.push(String(error)));
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === 'https://api.github.com') {
      apiRequests.push(request.method() + ' ' + url.pathname);
      if(activeSync&&!held){
        held=true;
        return new Promise<void>(resolve=>{releaseRequest=()=>{
          void route.fulfill({status:503,json:{message:'Invented unavailable update-test API'}}).then(()=>resolve());
        };});
      }
      return route.fulfill({status: 503, json: {message: 'Invented unavailable update-test API'}});
    }
    if (url.origin !== origin || url.pathname.startsWith('/testing-workbook')) {
      unexpected.push(request.method() + ' ' + url.origin + url.pathname);
      return route.abort();
    }
    if (url.pathname === '/__sync-update-fixture') {
      return route.fulfill({contentType: 'text/html', body: '<!doctype html><title>Synthetic update fixture</title>'});
    }
    return route.continue();
  });
  await page.goto(origin + '/__sync-update-fixture');
  await page.evaluate(async ({config, originalSha,activeSync}) => {
    const {syntheticConverterBook} = await import(new URL('/tests/converter-polish-fixture.ts', location.href).href);
    const {ensureTableSheetSpace} = await import(new URL('/src/sheet-space.ts', location.href).href);
    const {Store} = await import(new URL('/src/storage.ts', location.href).href);
    const book = syntheticConverterBook();
    ensureTableSheetSpace(book);
    book.title = 'Synthetic latest local before website update';
    const store = await Store.open();
    try {
      if (await store.load()) throw Error('Update fixture requires a fresh synthetic browser context.');
      const state = await store.save(book, 0, 'Synthetic latest local edits before update');
      await store.metadata(state.version, (saved: object) => ({
        ...saved, sync: config, remoteSha: originalSha, syncPaused: !activeSync
      }));
      await store.rememberSyncToken(config, 'invented-update-token');
    } finally {store.close();}
  }, {config, originalSha,activeSync});

  await page.goto(origin + '/');
  await expect(page.locator('script[type="module"][src]')).toHaveAttribute('src', /\/assets\/main-[\w-]+\.js$/);
  await expect(page.locator('td[data-r][data-c]').first()).toBeVisible();
  await expect(page.locator('#save-state')).not.toContainText(/Unsaved|Saving locally/);
  const before = await durable(page);
  expect(before.book.title).toBe('Synthetic latest local before website update');
  expect(before.pendingIds.length).toBeGreaterThan(0);
  expect(before.remembered).toBe(true);

  // Exercise the real compiled app's update listener and button, not a copied handler.
  // This controlled message does not exercise native service-worker installation/cache behavior.
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {
    data: {type: 'fnt-update-ready', files: ['./assets/invented-next-version.js']}
  })));
  const update = page.locator('#app-update').getByRole('button', {name: 'Save and update', exact: true});
  await expect(update).toBeVisible();
  const reloaded=page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
  await update.click();
  if(activeSync){
    await expect(page.locator('#app-update button')).toHaveText('Waiting for current sync…');
    await expect(page.locator('#app-update button')).toBeDisabled();
    releaseRequest();
  }
  await Promise.all([
    reloaded
  ]);
  await expect(page.locator('td[data-r][data-c]').first()).toBeVisible();
  await expect(page.locator('#save-state')).not.toContainText(/Unsaved|Saving locally/);
  const after = await durable(page);
  const beforeContent = structuredClone(before.book), afterContent = structuredClone(after.book);
  // Opening the grid increments device-local visit counters, not shared workbook content.
  delete beforeContent.tableActivity;
  delete afterContent.tableActivity;
  expect(afterContent).toEqual(beforeContent);
  expect(after.sync).toEqual(config);
  expect(after.remoteSha).toBe(originalSha);
  expect(after.paused).toBe(!activeSync);
  expect(after.remembered).toBe(true);
  for (const id of before.pendingIds) expect(after.pendingIds).toContain(id);
  await page.getByRole('button', {name: 'Recovery', exact: true}).click();
  await page.getByRole('button', {name: 'Private GitHub sync', exact: true}).click();
  await expect(page.getByRole('dialog', {name: 'Optional private GitHub sync', exact: true})
    .getByRole('checkbox', {name: /Remember/})).toBeChecked();
  if(activeSync)expect(apiRequests.every(request=>request.startsWith('GET '))).toBe(true);
  else expect(apiRequests).toEqual([]);
  expect(unexpected).toEqual([]);
  expect(pageErrors).toEqual([]);
});
