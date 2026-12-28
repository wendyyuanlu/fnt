import {expect,test} from '@playwright/test';
import {createHash} from 'node:crypto';

test('Recovery history serves original evidence through the canonical logger',async({page,request})=>{
  const timeline=await (await request.get('/recovery-log.json')).json();
  const manifest=await (await request.get('/recovery-log-manifest.json')).json();
  expect(timeline.entries[0].id).toBe('full-page-recovery-e1347fce');
  expect(timeline.entries[0].changes.join('\n')).toContain('2026-11-29T12:53:48.459Z');
  for(const entry of timeline.entries){
    expect(entry.changes.length).toBeGreaterThan(0);
    expect(Date.parse(entry.occurredAt??entry.recordedAt)).toBeGreaterThan(Date.parse('2026-11-29T12:53:48.459Z'));
    for(const link of entry.links??[]){
      expect((await request.get(link.url)).ok(),link.label).toBe(true);
    }
    for(const proof of entry.visuals??[]){
      for(const image of proof.before||proof.after?[proof.before,proof.after].filter(Boolean):[proof]){
        const evidence=manifest.images.find((item:{file:string})=>item.file===image.file);
        expect(evidence).toBeDefined();expect(evidence.sha256).toMatch(/^[a-f0-9]{64}$/);
        const response=await request.get('/'+image.file);expect(response.ok()).toBe(true);
        const png=await response.body();
        expect(createHash('sha256').update(png).digest('hex')).toBe(evidence.sha256);
        expect(png.readUInt32BE(16)).toBe(evidence.width);expect(png.readUInt32BE(20)).toBe(evidence.height);
      }
    }
  }
  await page.goto('/recovery-log.html');
  await expect(page.getByRole('heading',{name:'Recovery implementation log',exact:true})).toBeVisible();
  await expect(page.locator('#entries > .entry')).toHaveCount(timeline.entries.length);
  await expect(page.getByRole('alert')).toHaveCount(0);
  const revision=await (await request.get('/review-revision.json?document=recovery-log')).json();
  expect(revision.revision).toMatch(/^[a-f0-9]{64}$/);expect(revision.dataRevision).toMatch(/^[a-f0-9]{64}$/);
  expect((await request.get('/review-revision.json?document=panel-change-log.html')).status()).toBe(404);
  expect((await request.post('/recovery-log.json',{data:{entries:[]}})).status()).toBe(405);
});

test('progress without an original time labels its known recording time honestly',async({page,request})=>{
  const timeline=await(await request.get('/recovery-log.json')).json(),progress=timeline.entries.find((entry:{occurredAt?:string;recordedAt?:string})=>!entry.occurredAt&&entry.recordedAt);
  expect(progress).toBeDefined();
  await page.goto('/recovery-log.html');
  const time=page.locator(`#${progress.id} .entry-time`);
  await expect(time).toContainText('Recorded');
  await expect(time).toHaveAttribute('datetime',progress.recordedAt);
  await expect(page.locator(`#index a[data-id="${progress.id}"] time`)).toContainText('Recorded');
  expect(progress.occurredAt).toBeUndefined();
});

test('historical Before and After open unchanged in the shared screenshot viewer',async({page})=>{
  await page.goto('/recovery-log.html');
  const first=page.locator('#entries img').first();
  await expect(first).toBeVisible();await first.click();
  const viewer=page.locator('.review-lightbox');
  await expect(viewer).toBeVisible();
  const before=await viewer.locator('img').getAttribute('src');
  await viewer.getByRole('button',{name:'After',exact:true}).click();
  await expect(viewer.locator('img')).not.toHaveAttribute('src',before!);
  await viewer.getByRole('button',{name:'Before',exact:true}).click();
  await expect(viewer.locator('img')).toHaveAttribute('src',before!);
  await page.keyboard.press('Escape');await expect(viewer).not.toBeVisible();
});
