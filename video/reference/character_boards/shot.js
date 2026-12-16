const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  for (const k of ['bean', 'paper', 'poly', 'clay', 'ink']) { await pg.goto(`file:///home/user/al-lahjah/video/reference/character_boards/svg/${k}.svg`); await pg.waitForTimeout(300); await pg.screenshot({ path: `/home/user/al-lahjah/video/reference/character_boards/${k}.png` }); }
  await b.close();
})();
