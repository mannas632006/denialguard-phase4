import sys, asyncio
from playwright.async_api import async_playwright
BASE=(__import__('pathlib').Path(__file__).resolve().parent.parent/'dist/index.html').as_uri()
routes=['/home','/unpaid','/refused','/blocked','/coding','/claim/unpaid/CLM-10482','/claim/refused/CLM-10198','/claim/blocked/CLM-10416','/chart/CH-2291','/reports','/rules','/welcome']
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME_PATH') or None)
    pg=await b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
    for v in ['a','b']:
      for r in routes:
        await pg.goto(f'{BASE}?auth=saira&variant={v}#{r}'); await pg.wait_for_timeout(700)
        t=(await pg.inner_text('body'))[:90].replace('\n',' | ')
        print(v,r,'->',t)
    await pg.goto(f'{BASE}#/login'); await pg.wait_for_timeout(300)
    print('login', (await pg.inner_text('body'))[:80].replace('\n',' | '))
    print('ERRORS', errs)
    await b.close()
asyncio.run(main())
