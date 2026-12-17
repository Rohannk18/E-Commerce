const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { join } = require('node:path');

test('customer registration, checkout integrity and cancellation', async t => {
  process.env.NODE_ENV = 'test';
  const name = randomUUID()+'.db';
  const file = join(__dirname, '../prisma', name);
  fs.writeFileSync(file, '', {flag:'wx'});
  process.env.DATABASE_URL = 'file:./' + name;
  execFileSync(process.execPath, [require.resolve('prisma'), 'db', 'push', '--skip-generate']);
  const db = require('../apps/api/src/config/prisma').default;
  const server = require('../apps/api/src/server').default.listen(0,'127.0.0.1');
  t.after(async () => { server.close(); await db.$disconnect(); fs.unlinkSync(file); });
  await require('node:events').once(server, 'listening');
  let cookie = '';
  async function call(path, body, method='POST') {
    const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path, {
      method, headers: {cookie, 'Content-Type':'application/json'}, body:JSON.stringify(body)
    });
    const header = response.headers.get('set-cookie');
    if (header) {
      assert.match(header,/HttpOnly/i);
      cookie = header.split(';')[0];
    }
    const data = await response.json();
    return {status:response.status, data};
  }
  const reg = await call('auth/register',{name:'Test', email:'buyer@example.org',password:randomUUID(),role:'ADMIN'});
  assert.equal(reg.status,201);
  assert.equal(reg.data.user.role,'CUSTOMER');
  assert.equal(reg.data.token,undefined);
  const item = await db.product.create({data:{name:'Speaker',slug:'speaker',price:500,sku:'sp',description:'Test',stock_quantity:3,
    category:{create:{name:'Audio',slug:'audio'}}}});
  const hidden = await db.product.create({data:{name:'Draft',slug:'draft',price:100,sku:'draft',description:'Draft',stock_quantity:5,status:'INACTIVE',category_id:item.category_id}});
  assert.equal((await call('products/'+hidden.id,undefined,'GET')).status,404);
  assert.equal((await call('products?status=ALL',undefined,'GET')).data.products.length,1);
  assert.equal((await call('cart/items',{productId:item.id,quantity:1.5})).status,400);
  assert.ok((await call('cart/items',{productId:item.id,quantity:2})).data.success);
  const cart = (await call('cart',undefined,'GET')).data.cart;
  const order = {expected_items:[{id:cart.items[0].id,quantity:2,price:500}],shipping_name:'Test',shipping_phone:'9876543210',shipping_address:'Test Road',shipping_city:'Pune',
    shipping_state:'Maharashtra',shipping_postal:'411001',payment_method:'COD',expected_total:1000};
  const checkout = changes => call('orders/checkout',{...order,...changes});
  assert.equal((await checkout({payment_method:'UPI'})).status,400);
  assert.equal((await checkout({expected_total:1})).status,409);
  assert.equal((await checkout({shipping_name:' '})).status,400);
  assert.equal((await checkout({expected_items:[]})).status,409);
  const results = await Promise.all([checkout(),checkout()]);
  const placed = results.filter(r=>r.status===201);
  assert.equal(placed.length,1,JSON.stringify(results));
  const {id,payment_status} = placed[0].data.order;
  assert.equal(payment_status,'PENDING');
  assert.equal(await db.order.count(),1);
  const stock = async () => (await db.product.findUnique({where:{id:item.id}})).stock_quantity;
  assert.equal(await stock(),1);
  const buyer = cookie;
  await call('auth/register',{name:'Other',email:'other@example.org',password:randomUUID()});
  assert.notEqual(cookie,buyer);
  assert.equal((await call('orders/'+id,undefined,'GET')).status,403);
  assert.equal((await call('orders/'+id+'/cancel',{},'PUT')).status,403);
  cookie = buyer;
  const cancel = () => call('orders/'+id+'/cancel',{},'PUT');
  assert.equal((await Promise.all([cancel(),cancel()])).filter(r=>r.status===200).length,1);
  assert.equal(await stock(),3);
  assert.equal(await db.inventoryLog.count(),2);
  await db.user.update({where:{id:reg.data.user.id},data:{role:'ADMIN'}});
  const update = body => call('products/'+item.id, body, 'PUT');
  assert.equal((await update({price:-1})).status,400);
  assert.equal((await update({stock_quantity:0})).status,200);
  assert.equal(await stock(),0);
});
