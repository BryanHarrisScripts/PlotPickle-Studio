"""Actual local Chromium file input test; not hosted MCP transport acceptance.
Run production-source.test.mjs --browser with PP347_SYNTHETIC_RUNTIME set.
Pass loopback port, synthetic runtime directory, and Chromium executable.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
url='http://127.0.0.1:'+sys.argv[1]
root=Path(sys.argv[2])
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[3],headless=True)
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url);page.wait_for_selector('[data-pp-production-pair]',timeout=12000)
    picker=page.locator('[data-pp-production-pair]'); before=page.request.get(url+'/counts').json()
    assert before['productionWrites']==0
    picker.get_by_label('Production PPF').set_input_files(str(root/'fixture.ppf'))
    picker.get_by_label('Matching FDX').set_input_files(str(root/'fixture.fdx'))
    picker.get_by_text('Review source pair',exact=True).click()
    picker.get_by_text('Review only. Confirm to save.',exact=True).wait_for(timeout=15000)
    assert page.request.get(url+'/counts').json()==before
    picker.locator('input[type=checkbox]').check()
    picker.get_by_label('Matching FDX').set_input_files([])
    assert picker.get_by_text('Accept production source',exact=True).is_disabled()
    assert page.request.get(url+'/counts').json()==before
    picker.get_by_label('Matching FDX').set_input_files(str(root/'fixture.fdx'))
    picker.get_by_text('Review source pair',exact=True).click()
    picker.get_by_text('Review only. Confirm to save.',exact=True).wait_for(timeout=15000)
    picker.locator('input[type=checkbox]').check()
    picker.get_by_text('Accept production source',exact=True).click()
    picker.get_by_text('24 fps ready; no clips/render.',exact=True).wait_for(timeout=15000)
    after=page.request.get(url+'/counts').json();assert after['productionWrites']==6
    picker.get_by_text('Reopen production source',exact=True).click();page.wait_for_timeout(700)
    assert page.request.get(url+'/counts').json()==after and not errors
    print('PASS local Chromium file controls/cancel/reselect/explicit acceptance/zero-write reopen',before,after)
    browser.close()
