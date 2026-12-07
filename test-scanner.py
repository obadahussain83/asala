from playwright.sync_api import sync_playwright
from pathlib import Path
import sqlite3,time
password=next(x.split('=',1)[1] for x in Path('.env.local').read_text().splitlines() if x.startswith('ADMIN_PASSWORD='))
phone='996'+str(int(time.time()))[-7:]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(channel='chrome',headless=True)
  page=browser.new_page(viewport={'width':390,'height':844})
  page.set_default_timeout(12000)
  page.goto('http://127.0.0.1:3035/?admin=1',wait_until='domcontentloaded')
  page.locator('input[type=password]').fill(password)
  page.locator('form button').click()
  page.locator('.dashboard').wait_for()
  page.locator('input').nth(0).fill('Scan test')
  page.locator('input[type=tel]').fill(phone)
  page.locator('button').filter(has_text='إنشاء بطاقة').click()
  page.locator('.actions').wait_for()
  link=page.locator('.actions').locator('a').first.get_attribute('href')
  link=page.locator('a').filter(has_text='عرض البطاقة').get_attribute('href')
  page.locator('button').filter(has_text='مسح QR').click()
  page.locator('.scanbox input').fill(link)
  page.locator('.scanbox form button').click()
  page.locator('.scanbox').wait_for(state='detached')
  assert 'Scan test' in page.locator('.message').inner_text()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  browser.close()
  print('PASS: scan dialog, manual QR lookup, mobile dashboard')
finally:
 with sqlite3.connect('data/loyalty.sqlite') as db:
  db.execute('DELETE FROM transactions WHERE customer_id IN (SELECT id FROM customers WHERE phone=?)',(phone,))
  db.execute('DELETE FROM customers WHERE phone=?',(phone,))
