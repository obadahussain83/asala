import asyncio,json
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.connect_over_cdp('http://127.0.0.1:9335')
  ctx=await b.new_context()
  page=await ctx.new_page()
  id='287feef2-4d1f-4a86-af10-4f9a29832d31';token='a'*64
  customer={'id':id,'name':'Test Member','phone':'0000000000','token':token,'active':True,'visits':0}
  keys=[]
  async def api(route):
   req=route.request
   if req.method=='POST':
    x=req.post_data_json
    assert x['action']=='visit' and x['id']==id
    if x['operationKey'] not in keys:keys.append(x['operationKey']);customer['visits']+=1
    data={'customers':[customer],'duplicate':False}
   else:data={'customers':[customer],'offers':[],'user':{'name':'Test','role':'staff'},'stats':{},'settings':{'visit_target':6}}
   await route.fulfill(json=data)
  await page.route('**/api/loyalty',api)
  try:
   await page.goto('http://127.0.0.1:3035/admin')
   for raw in ['enas-wallet:'+id,'https://asala-nails.vercel.app/?card='+token]:
    await page.get_by_role('button',name='مسح QR للختم').click(timeout=15000)
    await page.get_by_placeholder('رابط البطاقة أو رمزها').fill(raw)
    await page.get_by_role('button',name='بحث عن البطاقة').click()
    dialog=page.get_by_role('dialog',name='تأكيد زيارة')
    await dialog.wait_for(timeout=10000)
    assert 'Test Member' in await dialog.inner_text()
    await dialog.get_by_role('button',name='✓ تأكيد الختم').click()
    await dialog.wait_for(state='hidden')
    await page.get_by_text('تم تسجيل ختم الزيارة بنجاح',exact=True).wait_for()
   assert customer['visits']==2 and len(keys)==2
   print('PASS: both QR formats, confirmation dialog and updated visit count (mocked API)')
  finally:await ctx.close()
asyncio.run(main())
