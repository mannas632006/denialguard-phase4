import asyncio
from playwright.async_api import async_playwright
BASE=(__import__('pathlib').Path(__file__).resolve().parent.parent/'dist/index.html').as_uri()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME_PATH') or None)
    for part in ['colors','type','components']:
      pg=await b.new_page(viewport={'width':1440,'height':900}, device_scale_factor=1.5)
      await pg.goto(f'{BASE}?auth=saira#/styleguide/{part}'); await pg.wait_for_timeout(500)
      el=await pg.query_selector('.page section'); await el.screenshot(path=f'shots/DS_{part}.png')
    await b.close()
asyncio.run(main())
