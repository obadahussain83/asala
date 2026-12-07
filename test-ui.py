from playwright.sync_api import sync_playwright
from pathlib import Path
import sqlite3, time
password=next(x.split('=',1)[1] for x in Path('.env.local').read_text().splitlines() if x.startswith('ADMIN_PASSWORD='))
phone='998'+str(int(time.time()))[-7:]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True)
        page=browser.new_page(viewport={'width':390,'height':844})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3035/')
        page.locator('.loyalty').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Mobile overflow'
        page.goto('http://127.0.0.1:3035/?admin=1')
        page.locator('input[type=password]').fill(password)
        page.locator('form button').click()
        page.locator('.dashboard').wait_for()
        page.locator('input').nth(0).fill('UI Test Asala')
        page.locator('input[type=tel]').fill(phone)
        page.locator('button').filter(has_text='إنشاء بطاقة').click()
        page.locator('.actions').wait_for()
        link=page.locator('a').filter(has_text='عرض البطاقة').get_attribute('href')
        page.goto(link)
        page.locator('.member').wait_for()
        page.locator('.qrpanel img').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Member overflow'
        assert not errors, errors
        browser.close()
        print('PASS: mobile layout, admin login, customer creation, card page and generated QR')
finally:
    with sqlite3.connect('data/loyalty.sqlite') as db:
        db.execute('DELETE FROM transactions WHERE customer_id IN (SELECT id FROM customers WHERE phone=?)',(phone,))
        db.execute('DELETE FROM customers WHERE phone=?',(phone,))
