import {test} from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";

test("contact validates requests, limits repeat submissions and confirms acceptance only",async t=>{
  const send=globalThis.fetch;
  const old=process.env.CONTACT_FORM_ID;
  let forwarded;
  globalThis.fetch=async(url,opts)=>{
    if(!String(url).startsWith("https://formspree.io/"))return new Response(null,{status:503});
    forwarded=JSON.parse(opts.body);
    return Response.json({ok:true});
  };
  const {default:app}=await import("../src/app.js");
  const server=app.listen(0,"127.0.0.1");
  t.after(()=>{server.close();globalThis.fetch=send;if(old)process.env.CONTACT_FORM_ID=old;else delete process.env.CONTACT_FORM_ID;});
  await once(server,"listening");
  const url="http://127.0.0.1:"+server.address().port+"/api/contact";
  const post=body=>send(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const tooLarge=await post({message:"x".repeat(25000)});
  assert.equal(tooLarge.status,413);
  const malformed=await send(url,{method:"POST",headers:{"content-type":"application/json"},body:'{"private":"test value"'});
  assert.equal(malformed.status,400);
  assert.ok(!(await malformed.text()).includes("test value"));
  delete process.env.CONTACT_FORM_ID;
  assert.equal((await post({})).status,503);
  process.env.CONTACT_FORM_ID="testonly";
  assert.equal((await post({email:"invalid"})).status,400);
  const message={name:"Ada",email:"a@example.com",message:"Hello world!",to:"fake@example.com"};
  assert.equal((await post({...message,website:"spam"})).status,400);
  assert.equal((await post(message)).status,202);
  assert.equal(forwarded.to,undefined);
  for(let i=0;i<5;i++)await post(message);
  const limited=await post(message);
  assert.equal(limited.status,429);
  assert.ok(Number(limited.headers.get("retry-after"))>0);
});
