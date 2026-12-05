"""End-to-end checks of the three core tasks. Run: python3 test/e2e.py (needs dist/index.html)."""
import asyncio, pathlib
from playwright.async_api import async_playwright
BASE = (pathlib.Path(__file__).parent.parent / 'dist/index.html').resolve().as_uri()
ok = lambda c, m: print(('PASS ' if c else 'FAIL ') + m) or c
async def main():
  res = []
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME_PATH') or None)
    pg = await b.new_page(viewport={'width': 1440, 'height': 900})
    # Sign in with validation
    await pg.goto(BASE + '#/login'); await pg.click('button[type=submit]')
    res.append(ok(await pg.is_visible('text=Enter your work email.'), 'Sign in: empty email shows error'))
    await pg.fill('#email', 'saira@demo.denialguard.com'); await pg.fill('#pw', 'Billing2026'); await pg.click('button[type=submit]')
    await pg.wait_for_selector('text=Skip tour'); await pg.click('text=Skip tour')
    # T1: work the next unpaid claim — keyboard only after landing
    await pg.wait_for_selector('text=Start next claim'); await pg.click('text=Start next claim')
    await pg.wait_for_selector('button:has-text("Check status")')
    await pg.keyboard.press(']'); await pg.wait_for_timeout(100)
    res.append(ok(await pg.is_visible('text=Check the status or log a call before moving on'), 'T1: Done is blocked until work is recorded'))
    await pg.click('button:has-text("Check status")'); await pg.wait_for_selector('text=Today’s work recorded')
    await pg.keyboard.press(']'); await pg.wait_for_timeout(700)
    res.append(ok('CLM-10455' in pg.url, 'T1: next claim opens after Done (CLM-10455)'))
    # T3: fix a blocked claim
    await pg.goto(BASE + '#/claim/blocked/CLM-10416'); await pg.wait_for_selector('#fix-field')
    await pg.fill('#fix-field', 'W12'); await pg.click('text=Preview change')
    res.append(ok(await pg.is_visible('text=Use a letter followed by 8 to 11'), 'T3: invalid member ID rejected'))
    await pg.fill('#fix-field', 'W123456789'); await pg.click('text=Preview change'); await pg.click('text=Send to Blue Shield')
    await pg.wait_for_timeout(800)
    res.append(ok(await pg.is_visible('text=CLM-10416 sent to Blue Shield'), 'T3: send confirmed with toast'))
    res.append(ok('CLM-10402' in pg.url, 'T3: next blocked claim opens'))
    # T2: check codes
    await pg.goto(BASE + '#/chart/CH-2291'); await pg.wait_for_selector('#submit-codes')
    res.append(ok(await pg.is_disabled('#submit-codes'), 'T2: submit disabled before all codes decided'))
    for c in ['99214', 'E11.65', 'I10']: await pg.click(f'[aria-label="Accept {c}"]')
    await pg.click('[aria-label="Reject 93000"]'); await pg.click('text=Reject code')
    res.append(ok(await pg.is_visible('text=Give a short reason'), 'T2: reject needs a reason'))
    await pg.fill('#rs-c4', 'ECG not done today'); await pg.click('text=Reject code')
    res.append(ok(not await pg.is_disabled('#submit-codes'), 'T2: submit enabled once all decided'))
    await pg.click('#submit-codes'); await pg.click('text=Save and send'); await pg.wait_for_timeout(800)
    res.append(ok('CH-2304' in pg.url, 'T2: next chart opens'))
    await b.close()
  print(f'{sum(res)}/{len(res)} checks passed')
asyncio.run(main())
