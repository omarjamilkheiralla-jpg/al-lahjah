import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1600, "height": 1000})
        for k in ["bean", "paper", "poly", "clay", "ink"]:
            await pg.goto(f"file:///home/user/al-lahjah/video/reference/character_boards/svg/{k}.svg"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"/home/user/al-lahjah/video/reference/character_boards/{k}.png")
        await b.close()
asyncio.run(main())
