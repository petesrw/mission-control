const fs = require('fs');
const http = require('http');
const batches = JSON.parse(fs.readFileSync('tasks/create-tasks-node-batches.json','utf8'));
const LOG = 'tasks/create-tasks-log.json';
const host = 'localhost';
const port = 3000;
(async function(){
  const results = [];
  for(let bi=0; bi<batches.length; bi++){
    const batch = batches[bi];
    for(let i=0;i<batch.length;i++){
      const t = batch[i];
      const payload = JSON.stringify({ title: 'Finish pixel-perfect: '+t, type:'implementation', priority:'medium', estimateHours:1, status:'todo' });
      const options = { hostname: host, port: port, path: '/api/tasks', method: 'POST', headers: { 'Content-Type':'application/json', 'Content-Length': Buffer.byteLength(payload) } };
      try{
        const resText = await new Promise((res,rej)=>{
          const req = http.request(options, r=>{
            let data=''; r.on('data',c=>data+=c); r.on('end',()=>res(data));
          });
          req.on('error', e=>rej(e));
          req.write(payload);
          req.end();
        });
        console.log('POST', bi+1, i+1, t);
        results.push({tool:t, status:'ok', body: resText});
      }catch(e){
        console.error('ERR', t, e.message);
        results.push({tool:t, status:'error', error:e.message});
      }
    }
    fs.writeFileSync(LOG, JSON.stringify(results,null,2));
    await new Promise(r=>setTimeout(r,200));
  }
  fs.writeFileSync(LOG, JSON.stringify(results,null,2));
  console.log('DONE', results.length);
})();
