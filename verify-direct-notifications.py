import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.connect_over_cdp('http://127.0.0.1:9335')
  ctx=await b.new_context()
  pg=await ctx.new_page()
  id='287feef2-4d1f-4a86-af10-4f9a29832d31'
  info={'configured':True,'members':1,'devices':2,'byMember':{id:2}}
  sent=[]
  async def api(route):
   if route.request.method=='POST':
    sent.append(route.request.post_data_json)
    await route.fulfill(json={'push':{'sent':2,'failed':0,'devices':2},'notifications':info})
   else:
    await route.fulfill(json={'customers':[{'id':id,'name':'Test Member','active':True,'visits':0,'phone':'0000000000','token':'a'*64}], 'offers':[],'user':{'name':'Owner','role':'owner'},'stats':{},'settings':{'visit_target':6},'notifications':info})
  await pg.route('**/api/loyalty',api)
  pg.on('dialog',lambda d:d.accept())
  try:
   await pg.goto('http://127.0.0.1:3035/admin')
   panel=pg.locator('#direct-notifications')
   await panel.wait_for(timeout=15000)
   await panel.locator('select').select_option(id)
   await panel.locator('input[maxlength="100"]').fill('Test title')
   await panel.locator('textarea').fill('Test message')
   await panel.locator('input[type="checkbox"]').check()
   await panel.locator('button[type="submit"],button:not([type])').last.click()
   await panel.get_by_role('status').wait_for()
   assert sent==[{'action':'notify','id':id,'title':'Test title','body':'Test message','image':True}],sent
   print('PASS: selected recipient, optional photo, confirmation and result display (mocked transport)')
  finally:await ctx.close()
asyncio.run(main())
